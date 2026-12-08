import mongoose from "mongoose";

const text = { type: String, trim: true, required: true };
const schema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
  name: text,
  email: { ...text, lowercase: true },
  phone: text,
  college: text,
  notifiedAt: { type: Date, default: null }
}, { timestamps: true });
schema.index({ eventId: 1, email: 1 }, { unique: true });
export default mongoose.model("Waitlist", schema);
