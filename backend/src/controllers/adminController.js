import { extractRegistrationCode } from "./registrationController.js";
import { z } from "zod";
import Waitlist from "../models/Waitlist.js";
import { emailMode, sendEventReminderEmail, sendEventCancelledEmail, sendRegistrationRejectedEmail } from "../services/emailService.js";
import { notifyNextWaitlisted } from "../services/waitlistService.js";
import Event from "../models/Event.js";
import Registration from "../models/Registration.js";
import { registrationsToCsv } from "../services/csvService.js";

const filters = z.object({
  eventId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  search: z.string().trim().max(200).optional(),
  checkedIn: z.enum(["true", "false"]).optional(),
  status: z.enum(["confirmed", "rejected"]).optional(),
  format: z.enum(["json", "csv"]).optional()
});
const checkInBody = z.strictObject({ checkedIn: z.boolean().optional() });
const newestFirst = { createdAt: -1, _id: -1 };

export async function getStats(req, res) {
  const confirmed = { status: "confirmed" };
  const [events, totalRegistrations, checkedInCount, recentRegistrations, rejectedCount, waitlists] = await Promise.all([
    Event.find().select("title registeredCount maxSeats isOpen").sort({ eventDate: 1, slug: 1 }).lean(),
    Registration.countDocuments(confirmed),
    Registration.countDocuments({ ...confirmed, checkedIn: true }),
    Registration.find(confirmed).sort(newestFirst).limit(5).populate("eventId", "title").lean(),
    Registration.countDocuments({ status: "rejected" }),
    Waitlist.aggregate([{ $group: { _id: "$eventId", count: { $sum: 1 } } }])
  ]);
  const perEvent = new Map(waitlists.map(row => [String(row._id), row.count]));
  const totalCapacity = events.reduce((sum, event) => sum + event.maxSeats, 0);
  res.json({
    totalEvents: events.length,
    openEvents: events.filter(event => event.isOpen).length,
    totalRegistrations,
    totalCapacity, rejectedCount, waitlistCount: waitlists.reduce((sum, row) => sum + row.count, 0),
    fillRatePercent: totalCapacity ? Math.round(totalRegistrations * 100 / totalCapacity) : 0,
    checkedInCount,
    registrationsByEvent: events.map(({ _id, title, registeredCount, maxSeats }) => ({
      eventId: _id, title, registeredCount, maxSeats, waitlistCount: perEvent.get(String(_id)) || 0
    })),
    recentRegistrations
  });
}

export async function listParticipants(req, res) {
  const { eventId, search, checkedIn, status, format } = filters.parse(req.query);
  const query = {};
  if (status) query.status = status;
  if (eventId) query.eventId = eventId;
  if (checkedIn !== undefined) query.checkedIn = checkedIn === "true";
  if (search) {
    const literal = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    query.$or = ["participantName", "email", "college", "registrationCode"].map(field => ({
      [field]: { $regex: literal, $options: "i" }
    }));
  }
  const participants = await Registration.find(query).sort(newestFirst).populate("eventId", "title isCancelled").lean();
  if (format === "csv") {
    return res.set({
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="sympodium-participants.csv"'
    }).send(registrationsToCsv(participants));
  }
  res.json(participants);
}

const reasonBody = z.strictObject({ reason: z.string().trim().min(5) });
const codeBody = z.strictObject({ registrationCode: z.string().transform(extractRegistrationCode).pipe(z.string().min(1)) });

async function checkIn(filter, update, res, byCode) {
  const reg = await Registration.findOne(filter).populate("eventId", "title isCancelled");
  if (!reg) return res.status(404).json({ message: "Registration not found." });
  if (reg.status === "rejected" || !reg.eventId || reg.eventId.isCancelled) {
    return res.status(400).json({ message: "Cannot check in a rejected participant or a cancelled event." });
  }
  const previous = await Registration.findOneAndUpdate({ _id: reg._id, status: "confirmed" }, update);
  if (!previous) return res.status(400).json({ message: "Registration is no longer confirmed." });
  reg.checkedIn = Array.isArray(update) ? !previous.checkedIn : update.$set.checkedIn;
  if (!byCode) return res.json(reg);
  res.json({ alreadyCheckedIn: previous.checkedIn, message: previous.checkedIn ? "Already checked in." : "Checked in.", registration: reg });
}

export function checkInParticipant(req, res) {
  const { checkedIn } = checkInBody.parse(req.body ?? {});
  const update = checkedIn === undefined
    ? [{ $set: { checkedIn: { $not: ["$checkedIn"] } } }]
    : { $set: { checkedIn } };
  return checkIn({ _id: req.params.id }, update, res, false);
}

export function checkInByCode(req, res) {
  return checkIn(codeBody.parse(req.body), { $set: { checkedIn: true } }, res, true);
}

function freeSeat(eventId) {
  return Event.findOneAndUpdate({ _id: eventId, registeredCount: { $gt: 0 } }, { $inc: { registeredCount: -1 } }, { new: true });
}

function mailData(registration, event, reason) {
  return { to: registration.email, participantName: registration.participantName,
    registrationCode: registration.registrationCode, teamMembers: registration.teamMembers, event, reason };
}

export async function rejectParticipant(req, res) {
  const { reason } = reasonBody.parse(req.body);
  const registration = await Registration.findOneAndUpdate({ _id: req.params.id, status: "confirmed" },
    { status: "rejected", checkedIn: false, rejectionReason: reason }, { new: true });
  if (!registration) {
    if (!await Registration.exists({ _id: req.params.id })) return res.status(404).json({ message: "Registration not found." });
    return res.status(400).json({ message: "Registration already rejected." });
  }
  const event = await freeSeat(registration.eventId) || await Event.findById(registration.eventId);
  const [waitlist] = await Promise.all([
    notifyNextWaitlisted(registration.eventId, 1),
    event && sendRegistrationRejectedEmail(mailData(registration, event, reason))
  ]);
  res.json({ registration, waitlistNotified: waitlist.notifiedCount });
}

export async function deleteParticipant(req, res) {
  const registration = await Registration.findByIdAndDelete(req.params.id);
  if (!registration) return res.status(404).json({ message: "Registration not found." });
  if (registration.status === "confirmed") {
    await freeSeat(registration.eventId);
    await notifyNextWaitlisted(registration.eventId, 1);
  }
  res.sendStatus(204);
}

async function notifyParticipants(event, send, reason) {
  let count = 0;
  for await (const registration of Registration.find({ eventId: event._id, status: "confirmed" }).cursor()) {
    await send(mailData(registration, event, reason));
    count++;
  }
  return count;
}

export async function remindEvent(req, res) {
  const event = await Event.findById(req.params.id);
  if (!event) return res.status(404).json({ message: "Event not found." });
  if (event.isCancelled) return res.status(400).json({ message: "Event is cancelled." });
  const sentCount = await notifyParticipants(event, sendEventReminderEmail);
  const lastReminderSentAt = new Date();
  await Event.updateOne({ _id: event._id }, { lastReminderSentAt });
  res.json({ sentCount, mode: emailMode(), lastReminderSentAt });
}

export async function cancelEvent(req, res) {
  const { reason } = reasonBody.parse(req.body);
  const event = await Event.findOneAndUpdate({ _id: req.params.id, isCancelled: { $ne: true } },
    { isCancelled: true, isOpen: false, cancellationReason: reason }, { new: true });
  if (!event) {
    if (!await Event.exists({ _id: req.params.id })) return res.status(404).json({ message: "Event not found." });
    return res.status(400).json({ message: "Event already cancelled." });
  }
  const notifiedCount = await notifyParticipants(event, sendEventCancelledEmail, reason);
  res.json({ event, notifiedCount });
}
