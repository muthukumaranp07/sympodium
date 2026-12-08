import { randomInt } from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Event from "../models/Event.js";
import EmailOtp from "../models/EmailOtp.js";
import { sendOtpEmail } from "../services/emailService.js";
import { otpRequest, otpVerification } from "../validators/registrationValidators.js";

export async function sendOtp(req, res) {
  const { email, eventId } = otpRequest.parse(req.body);
  const event = await Event.findById(eventId);
  if (!event) return res.status(404).json({ message: "Event not found." });
  if (!event.isOpen || event.isCancelled) return res.status(400).json({ message: "Registration is closed." });
  const otp = String(randomInt(100000, 1000000));
  const otpHash = await bcrypt.hash(otp, 10);
  await EmailOtp.updateOne({ email, eventId }, { $set: {
    otpHash, attempts: 0, expiresAt: new Date(Date.now() + 600000), createdAt: new Date()
  } }, { upsert: true });
  await sendOtpEmail({ to: email, eventTitle: event.title, otp, expiresMinutes: 10 });
  const local = process.env.NODE_ENV !== "production" && !process.env.SMTP_USER;
  res.json({ message: "Verification code sent.", ...(local ? { mode: "console-fallback", devOtp: otp } : {}) });
}

export async function verifyOtp(req, res) {
  const { email, eventId, otp } = otpVerification.parse(req.body);
  const active = { email, eventId, attempts: { $lt: 5 }, expiresAt: { $gt: new Date() } };
  const record = await EmailOtp.findOne(active);
  const invalid = () => res.status(400).json({ message: "Invalid or expired verification code." });
  if (!record) return invalid();
  const matches = await bcrypt.compare(otp, record.otpHash);
  const current = { ...active, _id: record._id, otpHash: record.otpHash, expiresAt: { $gt: new Date() } };
  if (!matches) {
    await EmailOtp.updateOne(current, { $inc: { attempts: 1 } });
    return invalid();
  }
  if (!(await EmailOtp.deleteOne(current)).deletedCount) return invalid();
  const verificationToken = jwt.sign({ purpose: "email-verify", email, eventId }, process.env.JWT_SECRET, { expiresIn: "15m" });
  res.json({ verificationToken });
}
