import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

const base = process.env.E2E_API_URL || "http://localhost:5000/api";
let token;
async function request(method, path, status = 200, body, authenticated = false) {
  const headers = {};
  if (authenticated) headers.Authorization = "Bearer " + token;
  if (body) headers["Content-Type"] = "application/json";
  const response = await fetch(base + path, {
    method, headers, body: JSON.stringify(body), signal: AbortSignal.timeout(20000)
  });
  assert.equal(response.status, status, method + " " + path + " returned " + response.status);
  if (status === 204) return;
  if (path.endsWith("format=csv")) {
    assert.match(response.headers.get("content-type"), /^text\/csv\b/);
    assert.match(response.headers.get("content-disposition"), /^attachment;/);
    return response.text();
  }
  return response.json();
}
const get = path => request("GET", path);
const admin = (method, path, status, body) => request(method, path, status, body, true);
const ids = records => records.map(record => record._id).sort();

async function checkFilter(query, expected) {
  assert.deepEqual(ids(await get("/events?" + query)), ids(expected), query);
}
async function checkStatuses() {
  const events = await get("/events");
  for (const status of ["open", "filling-fast", "full", "cancelled"]) {
    await checkFilter("status=" + status, events.filter(e => {
      if (e.isCancelled) return status === "cancelled";
      if (!e.isOpen || e.registeredCount >= e.maxSeats) return status === "full";
      return status === (e.registeredCount >= 0.8 * e.maxSeats ? "filling-fast" : "open");
    }));
  }
}

assert.deepEqual(await get("/health"), { status: "ok", db: "connected" });
const baseline = await get("/events");
for (const slug of ["circuit-sprint", "algorithm-arena", "campus-quest", "pitch-in-a-minute",
  "field-lens-studio", "prototype-lab", "acoustic-circle", "rhythm-relay"]) {
  const seeded = baseline.find(e => e.slug === slug);
  assert.ok(seeded && Date.parse(seeded.eventDate) > Date.now(), "Expected upcoming seed " + slug);
}
for (const category of ["Technical", "Non-Technical", "Workshop", "Cultural"]) {
  await checkFilter("category=" + category, baseline.filter(e => e.category === category));
}
await checkFilter("search=cIrCuIt", baseline.filter(e =>
  [e.title, e.description, e.department].some(field => /circuit/i.test(field))));
await checkFilter("search=" + randomUUID(), []);

const email = "admin@sympodium.edu";
await request("POST", "/auth/login", 401, { email, password: "incorrect" });
const login = await request("POST", "/auth/login", 200, { email, password: "Admin@123" });
token = login.token;
assert.match(token, /^[\w-]+\.[\w-]+\.[\w-]+$/);
assert.equal(login.admin.email, email);
await request("GET", "/auth/me", 401);
assert.deepEqual((await admin("GET", "/auth/me")).admin, login.admin);
const baselineParticipants = await admin("GET", "/admin/participants?status=confirmed");
const baselineStats = await admin("GET", "/admin/stats");
const title = "Verification " + randomUUID();
const event = await admin("POST", "/admin/events", 201, {
  title, category: "Technical", department: "Testing", description: "Temporary verification event",
  venue: "Test hall", eventDate: new Date(Date.now() + 86400000).toISOString(), maxSeats: 1, teamSizeMin: 2, teamSizeMax: 4,
  coordinatorName: "Coordinator", coordinatorPhone: "9000000000"
});
const path = "/admin/events/" + event._id;
const publicPath = "/events/" + event.slug;
const student = { eventId: event._id, participantName: "=Student 1", email: "one@example.invalid",
  phone: "9000000001", college: 'College, "North"', department: "Testing", yearOfStudy: "1st Year",
  teamName: "Alpha Squad", teamMembers: [{ name: "Asha", email: "asha@example.invalid" }, { name: "Dev", email: "dev@example.invalid" }, { name: "Mira", email: "mira@example.invalid" }] };
const student2 = { ...student, participantName: "Student 2", email: "two@example.invalid" };
async function verify({ email, eventId }) {
  const { devOtp, mode } = await request("POST", "/otp/send", 200, { email, eventId });
  assert.equal(mode, "console-fallback", "Run E2E with development email fallback");
  assert.match(devOtp, /^\d{6}$/);
  const { verificationToken } = await request("POST", "/otp/verify", 200, { email, eventId, otp: devOtp });
  assert.ok(verificationToken);
  return verificationToken;
}
const codes = [];
try {
  assert.equal(event.maxSeats, 1);
  assert.equal(event.registeredCount, 0);
  assert.equal((await admin("PUT", path, 200, { venue: "Hall B" })).venue, "Hall B");
  await checkStatuses();
  await request("POST", "/registrations", 403, student);
  student.verificationToken = await verify(student);
  student2.verificationToken = await verify(student2);
  const { registration } = await request("POST", "/registrations", 201, student);
  assert.equal(registration.emailVerified, true);
  const code = registration.registrationCode;
  codes.push(code);
  assert.match(code, /^SYMP-\d{4}-[A-Z0-9]{4}$/);
  for (const [teamName, available] of [["alpha squad", false], ["Beta Squad", true]]) {
    const query = new URLSearchParams({ eventId: event._id, teamName });
    assert.equal((await get("/registrations/check-team?" + query)).available, available);
  }
  assert.equal((await request("POST", "/registrations", 409, { ...student2, teamName: "ALPHA SQUAD" })).conflictField, "teamName");
  assert.equal((await get(publicPath)).registeredCount, 1);
  assert.equal((await request("POST", "/registrations", 409, student)).conflictField, "email");
  student2.teamName = "Beta Squad";
  assert.equal((await get(publicPath)).registeredCount, 1);
  assert.match((await request("POST", "/registrations", 400, student2)).message, /seat|full/i);
  assert.equal((await get(publicPath)).registeredCount, 1);
  await checkStatuses();
  const pass = await get("/registrations/" + code);
  assert.equal(pass._id, registration._id);
  assert.equal(pass.registrationCode, code);
  assert.equal(pass.checkedIn, false);
  assert.equal(pass.eventId.title, title);
  assert.equal(pass.eventId._id, event._id);
  assert.equal(pass.eventId.venue, "Hall B");
  for (const [key, value] of Object.entries(student)) {
    if (key !== "eventId" && key !== "verificationToken") assert.deepEqual(pass[key], value, key);
  }
  assert.equal(pass.eventId.eventDate, event.eventDate);
  assert.equal(pass.status, "confirmed");
  assert.equal(pass.emailVerified, true);
  const scanned = "https://sympodium.example/confirmation/" + code;
  assert.deepEqual(await get("/registrations/" + encodeURIComponent(scanned)), pass);
  const checked = await admin("PATCH", "/admin/participants/checkin-by-code", 200, { registrationCode: scanned });
  assert.equal(checked.registration.checkedIn, true);
  assert.equal(checked.alreadyCheckedIn, false);
  assert.equal((await admin("PATCH", "/admin/participants/checkin-by-code", 200, { registrationCode: scanned })).alreadyCheckedIn, true);
  assert.equal((await get("/registrations/" + code)).checkedIn, true);

  const joined = await request("POST", "/registrations/waitlist", 201, { name: student2.participantName,
    email: student2.email, eventId: event._id, college: student2.college, phone: student2.phone });
  assert.equal(joined.emailStatus, "console-fallback");
  const stats = await admin("GET", "/admin/stats");
  const events = [...baseline, { ...event, registeredCount: 1 }];
  const capacity = events.reduce((sum, e) => sum + e.maxSeats, 0);
  const total = baselineParticipants.length + 1;
  assert.equal(stats.waitlistCount, baselineStats.waitlistCount + 1);
  assert.equal(stats.totalEvents, events.length);
  assert.equal(stats.openEvents, events.filter(e => e.isOpen).length);
  assert.equal(stats.totalCapacity, capacity);
  assert.equal(stats.totalRegistrations, total);
  assert.equal(stats.checkedInCount, baselineParticipants.filter(p => p.checkedIn).length + 1);
  assert.equal(stats.fillRatePercent, Math.round(total * 100 / capacity));
  assert.deepEqual(stats.recentRegistrations.map(r => r._id),
    [pass, ...baselineParticipants].slice(0, 5).map(r => r._id));
  assert.deepEqual(stats.registrationsByEvent, events.sort((a, b) =>
    a.eventDate.localeCompare(b.eventDate) || a.slug.localeCompare(b.slug))
    .map(({ _id: eventId, title, registeredCount, maxSeats }) => ({ eventId, title, registeredCount, maxSeats,
      waitlistCount: eventId === event._id ? 1 : baselineStats.registrationsByEvent.find(row => row.eventId === eventId).waitlistCount })));

  const csv = await admin("GET", "/admin/participants?format=csv");
  const csvRow = cells => cells.map(cell => '"' + cell.replaceAll('"', '""') + '"').join(",");
  const rows = csv.split(/\r?\n/);
  assert.equal(rows[0], csvRow(["Registration Code", "Event", "Participant Name", "Email", "Phone",
    "College", "Department", "Year of Study", "Team Name", "Team Members", "Checked In", "Status", "Rejection Reason"]));
  assert.ok(rows.includes(csvRow([code, title, "'" + student.participantName, student.email, student.phone,
    student.college, student.department, student.yearOfStudy, student.teamName, "Asha <asha@example.invalid>; Dev <dev@example.invalid>; Mira <mira@example.invalid>", "true", "confirmed", ""])));

  const reason = "Verification lifecycle test";
  const rejection = await admin("PATCH", "/admin/participants/" + pass._id + "/reject", 200, { reason });
  assert.equal(rejection.registration.status, "rejected");
  assert.ok(rejection.waitlistNotified >= 1);
  assert.equal((await get(publicPath)).registeredCount, 0);
  // Exercise duplicate rollback with a free seat and the capacity guard with a schema-valid limit.
  await admin("PUT", path, 200, { maxSeats: 5 });
  const replacement = await request("POST", "/registrations", 201, student);
  codes.push(replacement.registration.registrationCode);
  await request("POST", "/registrations", 409, student);
  assert.equal((await get(publicPath)).registeredCount, 1);
  for (let i = 2; i <= 4; i++) {
    const participant = { ...student2, teamName: "Team " + i };
    if (i > 2) {
      participant.email = i + "@example.invalid";
      participant.verificationToken = await verify(participant);
    }
    const extra = await request("POST", "/registrations", 201, participant);
    codes.push(extra.registration.registrationCode);
  }
  await checkStatuses();
  await admin("PUT", path, 400, { maxSeats: 1 });
  const after = await get(publicPath);
  assert.equal(after.registeredCount, 4);
  assert.equal(after.maxSeats, 5);
  assert.equal((await admin("POST", path + "/remind", 200, {})).sentCount, 4);

  const rejected = await get("/registrations/" + code);
  assert.equal(rejected.status, "rejected");
  assert.equal(rejected.rejectionReason, reason);
  const cancelled = await admin("PATCH", path + "/cancel", 200, { reason });
  assert.equal(cancelled.notifiedCount, 4);
  await checkStatuses();
  const cancelledPass = await get("/registrations/" + codes[1]);
  assert.equal(cancelledPass.eventId.isCancelled, true);
  assert.equal(cancelledPass.eventId.cancellationReason, reason);
} finally {
  await admin("DELETE", path, 204);
  await request("GET", publicPath, 404);
  for (const code of codes) await request("GET", "/registrations/" + code, 404);
  assert.deepEqual(await admin("GET", "/admin/participants?eventId=" + event._id), []);
  assert.equal((await admin("GET", "/admin/stats")).waitlistCount, baselineStats.waitlistCount);
}
console.log("[PASS] OTP, live pass, scanned check-in, waitlist, reminders, rejection, cancellation, CSV and cascade cleanup verified.");
