import { z } from "zod";
import Event, { categories } from "../models/Event.js";
import EmailOtp from "../models/EmailOtp.js";
import Waitlist from "../models/Waitlist.js";
import { notifyNextWaitlisted } from "../services/waitlistService.js";
import Registration from "../models/Registration.js";
import { createEventSchema, updateEventSchema } from "../validators/eventValidators.js";

const filters = z.object({
  search: z.string().trim().max(200).optional(),
  category: z.enum(categories).optional(),
  status: z.enum(["open", "filling-fast", "full", "cancelled"]).optional()
});

export async function listEvents(req, res) {
  const { search, category, status } = filters.parse(req.query);
  const query = {};
  if (category) query.category = category;
  if (search) {
    const literal = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    query.$or = ["title", "department", "description"].map(field => ({
      [field]: { $regex: literal, $options: "i" }
    }));
  }
  if (status) query.isCancelled = status === "cancelled" ? true : { $ne: true };
  if (status === "full") {
    query.$and = [{ $or: [{ isOpen: false }, { $expr: { $gte: ["$registeredCount", "$maxSeats"] } }] }];
  } else if (status && status !== "cancelled") {
    const threshold = { $multiply: ["$maxSeats", 0.8] };
    query.isOpen = true;
    query.$expr = status === "open" ? { $lt: ["$registeredCount", threshold] } : {
      $and: [{ $gte: ["$registeredCount", threshold] }, { $lt: ["$registeredCount", "$maxSeats"] }]
    };
  }
  res.json(await Event.find(query).sort({ eventDate: 1, slug: 1 }));
}

export async function getEvent(req, res) {
  const event = await Event.findOne({ slug: req.params.slug });
  if (!event) return res.status(404).json({ message: "Event not found." });
  res.json(event);
}

export async function createEvent(req, res) {
  const fields = createEventSchema.parse(req.body);
  const base = fields.title.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "event";
  for (let suffix = 1; ; suffix++) {
    const slug = suffix === 1 ? base : base + "-" + suffix;
    try {
      return res.status(201).json(await Event.create({ ...fields, slug }));
    } catch (error) {
      if (error.code !== 11000 || !error.keyPattern?.slug) throw error;
    }
  }
}

export async function updateEvent(req, res) {
  const fields = updateEventSchema.parse(req.body);
  const query = { _id: req.params.id, $expr: { $lte: [
    fields.teamSizeMin ?? "$teamSizeMin", fields.teamSizeMax ?? "$teamSizeMax"
  ] } };
  if (fields.isOpen) query.isCancelled = { $ne: true };
  if (fields.maxSeats !== undefined) query.registeredCount = { $lte: fields.maxSeats };
  const previous = await Event.findOneAndUpdate(query, { $set: fields }, { new: false, runValidators: true });
  if (previous) {
    if (previous.isOpen && fields.isOpen !== false && !previous.isCancelled &&
        previous.registeredCount === previous.maxSeats && fields.maxSeats > previous.maxSeats) {
      await notifyNextWaitlisted(previous._id, fields.maxSeats - previous.maxSeats);
    }
    return res.json(await Event.findById(previous._id));
  }
  if (!await Event.exists({ _id: req.params.id })) return res.status(404).json({ message: "Event not found." });
  res.status(400).json({ message: "Check team size bounds and seats already registered." });
}

export async function deleteEvent(req, res) {
  const event = await Event.findByIdAndUpdate(req.params.id, { isOpen: false });
  if (!event) return res.status(404).json({ message: "Event not found." });
  await EmailOtp.deleteMany({ eventId: event._id });
  await Waitlist.deleteMany({ eventId: event._id });
  await Registration.deleteMany({ eventId: event._id });
  await Event.deleteOne({ _id: event._id });
  res.sendStatus(204);
}
