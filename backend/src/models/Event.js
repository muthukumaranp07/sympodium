import mongoose from "mongoose";

export const categories = ["Technical", "Non-Technical", "Workshop", "Cultural"];
const requiredText = { type: String, required: true, trim: true };
const teamSize = { type: Number, default: 1, min: 1 };

const schema = new mongoose.Schema({
  title: requiredText,
  slug: { ...requiredText, unique: true, lowercase: true },
  category: { type: String, enum: categories, required: true },
  department: requiredText,
  description: requiredText,
  rules: { type: [String], default: [] },
  eventDate: { type: Date, required: true },
  venue: requiredText,
  teamSizeMin: teamSize,
  teamSizeMax: teamSize,
  maxSeats: { type: Number, required: true, min: 1 },
  registeredCount: { type: Number, default: 0, min: 0 },
  isOpen: { type: Boolean, default: true },
  isCancelled: { type: Boolean, default: false },
  cancellationReason: { type: String, default: "", trim: true },
  lastReminderSentAt: { type: Date, default: null },
  bannerUrl: { type: String, default: "" },
  coordinatorName: requiredText,
  coordinatorPhone: requiredText
}, { timestamps: true });

export default mongoose.model("Event", schema);
