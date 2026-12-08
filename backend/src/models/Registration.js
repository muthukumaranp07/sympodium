import { randomInt } from "node:crypto";
import mongoose from "mongoose";

export const yearsOfStudy = ["1st Year", "2nd Year", "3rd Year", "4th Year", "PG"];
const requiredText = { type: String, required: true, trim: true };
const email = { ...requiredText, lowercase: true };
const registrationSchema = new mongoose.Schema({
  registrationCode: { type: String, required: true, unique: true, match: /^SYMP-\d{4}-[A-Z0-9]{4}$/ },
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
  participantName: requiredText,
  email,
  phone: { ...requiredText, match: /^[6-9]\d{9}$/ },
  college: requiredText,
  department: requiredText,
  yearOfStudy: { ...requiredText, enum: yearsOfStudy },
  teamName: { type: String, trim: true, default: "" },
  teamNameNormalized: { type: String, trim: true, lowercase: true },
  status: { type: String, enum: ["confirmed", "rejected"], default: "confirmed" },
  rejectionReason: { type: String, default: "", trim: true },
  emailVerified: { type: Boolean, default: true },
  teamMembers: [new mongoose.Schema({ name: requiredText, email }, { _id: false })],
  checkedIn: { type: Boolean, default: false }
}, { timestamps: true });

registrationSchema.index({ eventId: 1, email: 1 }, { unique: true, partialFilterExpression: { status: "confirmed" } });
registrationSchema.index({ eventId: 1, teamNameNormalized: 1 }, {
  unique: true, partialFilterExpression: { status: "confirmed", teamNameNormalized: { $type: "string" } }
});
registrationSchema.statics.createWithCode = async function (fields) {
  for (let attempt = 0; attempt < 10; attempt++) {
    const suffix = randomInt(36 ** 4).toString(36).toUpperCase().padStart(4, "0");
    try {
      return await this.create({ ...fields, registrationCode: `SYMP-${new Date().getFullYear()}-${suffix}` });
    } catch (error) {
      if (error.code !== 11000 || !error.keyPattern?.registrationCode) throw error;
    }
  }
  throw new Error("Could not allocate a registration code.");
};

export default mongoose.model("Registration", registrationSchema);
