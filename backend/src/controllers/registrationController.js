import jwt from "jsonwebtoken";
import Waitlist from "../models/Waitlist.js";
import Event from "../models/Event.js";
import Registration from "../models/Registration.js";
import { queueConfirmation, sendWaitlistJoinedEmail } from "../services/emailService.js";
import { registrationSchema, teamQuery, waitlistSchema } from "../validators/registrationValidators.js";

export async function createRegistration(req, res) {
  const { verificationToken, ...body } = req.body ?? {};
  let claims;
  try {
    claims = jwt.verify(verificationToken, process.env.JWT_SECRET, { algorithms: ["HS256"] });
  } catch {
    return res.status(403).json({ message: "Email verification required." });
  }
  const fields = registrationSchema.parse(body);
  if (claims.purpose !== "email-verify" || claims.email !== fields.email || claims.eventId !== fields.eventId) {
    return res.status(403).json({ message: "Email verification does not match this registration." });
  }
  const normalizedTeamName = fields.teamName;
  const teamSize = 1 + fields.teamMembers.length;
  const event = await Event.findOneAndUpdate({
    _id: fields.eventId, isOpen: true, isCancelled: { $ne: true },
    teamSizeMin: { $lte: teamSize }, teamSizeMax: normalizedTeamName ? { $gte: teamSize } : { $eq: 1, $gte: teamSize },
    $expr: { $lt: ["$registeredCount", "$maxSeats"] }
  }, { $inc: { registeredCount: 1 } }, { new: true });
  if (!event) {
    const current = await Event.findById(fields.eventId);
    if (!current) return res.status(404).json({ message: "Event not found." });
    if (current.isCancelled) return res.status(400).json({ message: "Event is cancelled." });
    if (!normalizedTeamName && (current.teamSizeMax > 1 || teamSize > 1)) {
      return res.status(400).json({ message: "A team name is required." });
    }
    if (!current.isOpen) return res.status(409).json({ message: "Registration is closed." });
    if (teamSize < current.teamSizeMin || teamSize > current.teamSizeMax) {
      return res.status(400).json({ message: "Team size is outside the event limits." });
    }
    if (await Registration.exists({ eventId: current._id, email: fields.email, status: "confirmed" })) {
      return res.status(409).json({ message: "This email is already registered for this event.", conflictField: "email" });
    }
    if (normalizedTeamName && await Registration.exists({
      eventId: current._id, teamNameNormalized: normalizedTeamName.toLowerCase(), status: "confirmed"
    })) {
      return res.status(409).json({ message: "Team name already taken.", conflictField: "teamName" });
    }
    return res.status(400).json({ message: "No seats available." });
  }

  if (event.teamSizeMax === 1) fields.teamName = "";
  fields.teamNameNormalized = fields.teamName ? fields.teamName.toLowerCase() : undefined;
  let registration;
  try {
    registration = await Registration.createWithCode({ ...fields, emailVerified: true });
  } catch (error) {
    await Event.updateOne({ _id: event._id }, { $inc: { registeredCount: -1 } });
    if (error.code === 11000 && error.keyPattern?.teamNameNormalized) {
      return res.status(409).json({ message: `Team name "${normalizedTeamName}" is already taken for this event. Please choose another name.`, conflictField: "teamName" });
    }
    if (error.code === 11000) return res.status(409).json({ message: "This email is already registered for this event.", conflictField: "email" });
    throw error;
  }
  // A deletion can close the event and sweep registrations during the insert.
  if (!await Event.exists({ _id: event._id, isOpen: true })) {
    await Registration.deleteOne({ _id: registration._id });
    await Event.updateOne({ _id: event._id }, { $inc: { registeredCount: -1 } });
    return res.status(409).json({ message: "Registration is closed." });
  }
  registration.eventId = event;
  res.status(201).json({ registration, emailStatus: queueConfirmation(registration) });
}

export function extractRegistrationCode(rawInput) {
  return String(rawInput).trim().match(/^(?:https?:\/\/[^\s?#]+\/confirmation\/)?(SYMP-\d{4}-[A-Z0-9]+)\/?(?:[?#].*)?$/i)?.[1].toUpperCase() || "";
}

export async function getRegistration(req, res) {
  const registration = await Registration.findOne({ registrationCode: extractRegistrationCode(req.params.code) })
    .select("registrationCode status rejectionReason checkedIn emailVerified participantName email phone college department yearOfStudy teamName teamMembers createdAt eventId")
    .populate("eventId", "title slug category department eventDate venue coordinatorName coordinatorPhone coordinatorContact isCancelled cancellationReason teamSizeMin teamSizeMax");
  if (!registration) return res.status(404).json({ message: "Registration not found." });
  const pass = registration.toObject();
  if (pass.eventId) pass.eventId.coordinatorContact ??= pass.eventId.coordinatorPhone;
  res.json(pass);
}

export async function checkTeam(req, res) {
  const { eventId, teamName } = teamQuery.parse(req.query);
  const available = !await Registration.exists({ eventId, teamNameNormalized: teamName.toLowerCase(), status: "confirmed" });
  res.json({ available, message: available ? "Team name available." : "Team name already taken." });
}

export async function joinWaitlist(req, res) {
  const fields = waitlistSchema.parse(req.body);
  const event = await Event.findById(fields.eventId);
  if (!event) return res.status(404).json({ message: "Event not found." });
  if (event.isCancelled || event.registeredCount < event.maxSeats) {
    return res.status(400).json({ message: "The waitlist is only available for full, non-cancelled events." });
  }
  if (await Registration.exists({ eventId: event._id, email: fields.email, status: "confirmed" })) {
    return res.status(409).json({ message: "This email is already registered for this event." });
  }
  try {
    await Waitlist.create(fields);
  } catch (error) {
    if (error.code !== 11000) throw error;
    return res.status(409).json({ message: "Already on the waitlist." });
  }
  let emailStatus;
  try {
    emailStatus = await sendWaitlistJoinedEmail({ to: fields.email, name: fields.name, event });
  } catch (error) {
    console.error("Waitlist confirmation failed:", error.code || error.name);
    emailStatus = "failed";
  }
  res.status(201).json({ message: "Joined the waitlist.", emailStatus });
}
