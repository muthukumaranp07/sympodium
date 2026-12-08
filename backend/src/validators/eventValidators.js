import { z } from "zod";
import { categories } from "../models/Event.js";

const text = z.string().trim().min(1);
const count = z.number().int().positive();
export const loginSchema = z.strictObject({
  email: z.email().trim().toLowerCase(), password: z.string().min(1)
});

const eventFields = z.strictObject({
  title: text, category: z.enum(categories), department: text, description: text,
  rules: z.array(text).optional(), eventDate: z.string().pipe(z.coerce.date()),
  venue: text, teamSizeMin: count.optional(), teamSizeMax: count.optional(),
  maxSeats: count, isOpen: z.boolean().optional(),
  bannerUrl: z.union([z.url({ protocol: /^https?$/ }), z.literal("")]).optional(),
  coordinatorName: text, coordinatorPhone: text
});

export const createEventSchema = eventFields.refine(
  event => (event.teamSizeMin ?? 1) <= (event.teamSizeMax ?? 1),
  { message: "Minimum team size exceeds maximum team size." }
);

export const updateEventSchema = eventFields.partial().refine(
  fields => Object.keys(fields).length > 0, { message: "Provide at least one event field." }
);
