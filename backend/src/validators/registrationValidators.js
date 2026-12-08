import { z } from "zod";
import { yearsOfStudy } from "../models/Registration.js";

const text = z.string().trim().min(1);
const email = z.string().trim().toLowerCase().pipe(z.email());
const eventId = z.string().regex(/^[a-f\d]{24}$/i).toLowerCase();
const phone = z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid Indian mobile number.");
const teamName = z.string().trim().transform(value => value.replace(/\s+/g, " "));

export const otpRequest = z.strictObject({ email, eventId });
export const otpVerification = otpRequest.extend({ otp: z.string().regex(/^\d{6}$/) });
export const waitlistSchema = z.strictObject({ eventId, name: text, email, phone, college: text });
export const teamQuery = z.object({ eventId, teamName: teamName.pipe(text) });

const rows = z.array(z.strictObject({ name: z.string().trim().default(""), email: z.string().trim().default("") }))
  .transform(members => members.filter(member => member.name || member.email))
  .pipe(z.array(z.strictObject({ name: text, email })).max(10));

export const registrationSchema = z.strictObject({
  eventId, participantName: text, email, phone, college: text, department: text,
  yearOfStudy: z.enum(yearsOfStudy), teamName: teamName.default(""), teamMembers: rows.default([])
}).refine(fields => {
  const emails = [fields.email, ...fields.teamMembers.map(member => member.email)];
  return new Set(emails).size === emails.length;
}, { message: "Every team member must have a different email." });
