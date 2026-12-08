import mongoose from "mongoose";

const schema = new mongoose.Schema({
  email: { type: String, lowercase: true, trim: true, required: true },
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
  otpHash: { type: String, required: true },
  attempts: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true, expires: 0 },
  createdAt: { type: Date, default: Date.now }
});
schema.index({ eventId: 1, email: 1 }, { unique: true });
export default mongoose.model("EmailOtp", schema);
