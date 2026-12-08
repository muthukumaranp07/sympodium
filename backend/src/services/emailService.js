import nodemailer from "nodemailer";
import QRCode from "qrcode";
import { z } from "zod";

const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escape = value => String(value).replace(/[&<>"']/g, char => entities[char]);
let transport;

export function getPublicClientUrl() {
  const origins = (process.env.CLIENT_URL || "").split(",").map(origin => origin.trim()).filter(Boolean);
  return (process.env.PUBLIC_CLIENT_URL?.trim() || origins.find(origin => /^https:\/\//i.test(origin))
    || origins[0] || "http://localhost:5173").replace(/\/+$/, "");
}

export function emailMode() {
  return process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim() ? "smtp" : "console-fallback";
}

const passLink = code => getPublicClientUrl() + "/confirmation/" + encodeURIComponent(code);
function eventDetails(event) {
  const time = new Date(event.eventDate).toLocaleString("en-IN", { dateStyle: "full", timeStyle: "short", timeZone: "Asia/Kolkata" });
  return [event.title, event.category, "Venue: " + event.venue, time + " IST"];
}

async function deliver({ to, teamMembers = [], subject, lines, url, button, qr, log = [] }) {
  const cc = [...new Set(teamMembers.map(member => member.email?.trim().toLowerCase())
    .filter(address => address !== to.trim().toLowerCase() && z.email().safeParse(address).success))];
  if (emailMode() === "console-fallback") {
    console.info("[mail]", subject, { to, cc, url, details: log });
    return "console-fallback";
  }
  const { SMTP_USER: user, SMTP_PASS: pass, SMTP_HOST: host } = process.env;
  const port = Number(process.env.SMTP_PORT || 587);
  transport ??= nodemailer.createTransport({ host, port, secure: port === 465, auth: { user, pass } });
  const action = url ? `<p><a style="background:#175647;color:white;padding:10px 16px;display:inline-block" href="${escape(url)}">${escape(button)}</a></p><a href="${escape(url)}">${escape(url)}</a>` : "";
  const html = `<div style="max-width:540px;margin:auto;border:1px solid #cddbd4;border-radius:12px;padding:24px;font:16px Arial;color:#15392c"><h2>${escape(subject)}</h2>
    ${lines.map(line => "<p>" + escape(line) + "</p>").join("")}
    ${qr ? '<img src="cid:sympodium-pass-qr" alt="Event Pass QR" />' : ""}${action}</div>`;
  await transport.sendMail({ from: user, to, cc, subject, html, text: [...lines, url].filter(Boolean).join("\n"),
    attachments: qr ? [{ filename: "pass-qr.png", cid: "sympodium-pass-qr", contentType: "image/png",
      contentDisposition: "inline", content: await QRCode.toBuffer(url, { width: 220, margin: 1 }) }] : [] });
  return "smtp";
}

export function sendOtpEmail({ to, eventTitle, otp, expiresMinutes = 10 }) {
  return deliver({ to, subject: "Sympodium verification code", lines: [eventTitle, otp, "Expires in " + expiresMinutes + " minutes."] });
}

export function sendConfirmationEmail({ registration, event }) {
  const { email, participantName, registrationCode, college, department, yearOfStudy, teamName, teamMembers } = registration;
  const roster = teamName || teamMembers.length ? ["Team: " + teamName, "1. " + participantName + " (lead) — " + email,
    ...teamMembers.map((member, i) => (i + 2) + ". " + member.name + " — " + member.email)] : [];
  const details = eventDetails(event);
  return deliver({ to: email, teamMembers, subject: "Registration confirmed · Sympodium digital pass",
    lines: ["Confirmed · " + registrationCode, ...details, "Lead participant: " + participantName, college, department, yearOfStudy, ...roster],
    url: passLink(registrationCode), button: "Open Digital Pass", qr: true, log: [...details, "Participants: " + (1 + teamMembers.length)] });
}

export function queueConfirmation(registration) {
  sendConfirmationEmail({ registration, event: registration.eventId })
    .catch(error => console.error("Confirmation email failed:", registration.registrationCode, error.code || error.name));
  return emailMode() === "smtp" ? "queued" : "console";
}

function lifecycle(data, subject, message, pass = false) {
  return deliver({ ...data, subject, lines: ["Hello " + data.participantName + ",", message, data.registrationCode, ...eventDetails(data.event)],
    url: pass ? passLink(data.registrationCode) : undefined, button: "Open Digital Pass" });
}

export const sendEventReminderEmail = data => lifecycle(data, "Sympodium event reminder", "Your event is coming up.", true);
export const sendEventCancelledEmail = data => lifecycle(data, "Sympodium event cancelled", "Cancellation reason: " + data.reason);
export const sendRegistrationRejectedEmail = data => lifecycle(data, "Sympodium registration rejected", "Rejection reason: " + data.reason);

export function sendWaitlistJoinedEmail({ to, name, event }) {
  return deliver({ to, subject: "Sympodium waitlist confirmation", lines: ["Hello " + name + ",", "You have joined the waitlist.", ...eventDetails(event)] });
}

export function sendWaitlistSpotOpenEmail({ to, name, event, seatsAvailable }) {
  return deliver({ to, subject: "Sympodium waitlist opening", lines: ["Hello " + name + ",", seatsAvailable + " seat(s) available.", ...eventDetails(event)],
    url: getPublicClientUrl() + "/events/" + encodeURIComponent(event.slug), button: "Register for event" });
}
