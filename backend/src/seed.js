import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import Admin from "./models/Admin.js";
import Event from "./models/Event.js";
import Registration from "./models/Registration.js";

const istOffsetMs = 330 * 60000;
const todayIST = new Date(new Date().getTime() + istOffsetMs);

function daysFromNowAtIST(daysOffset, hour, minute) {
  return new Date(Date.UTC(todayIST.getUTCFullYear(), todayIST.getUTCMonth(),
    todayIST.getUTCDate() + daysOffset, hour, minute) - istOffsetMs);
}

const events = [
  {
    "slug": "circuit-sprint",
    "title": "Circuit Sprint",
    "category": "Technical",
    "department": "Electronics",
    "description": "Diagnose a faulty sensor circuit and demonstrate your repair to the judging panel.",
    "rules": [
      "Use the supplied components.",
      "Submit a labelled circuit diagram."
    ],
    "eventDate": daysFromNowAtIST(14, 9, 30),
    "venue": "Circuits Lab",
    "teamSizeMin": 2,
    "teamSizeMax": 4,
    "maxSeats": 32,
    "coordinatorName": "Ananya Rao",
    "coordinatorPhone": "9000000100",
    "bannerUrl": "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80"
  },
  {
    "slug": "algorithm-arena",
    "title": "Algorithm Arena",
    "category": "Technical",
    "department": "Computer Science",
    "description": "Solve a timed series of programming problems scored on correctness and runtime.",
    "rules": [
      "Work individually.",
      "Use only the offline language references."
    ],
    "eventDate": daysFromNowAtIST(14, 11, 0),
    "venue": "Computing Lab A",
    "teamSizeMin": 1,
    "teamSizeMax": 1,
    "maxSeats": 60,
    "coordinatorName": "Arjun Menon",
    "coordinatorPhone": "9000000101",
    "bannerUrl": "https://images.unsplash.com/photo-1515879218367-8466d910aaa4?auto=format&fit=crop&w=1200&q=80"
  },
  {
    "slug": "campus-quest",
    "title": "Campus Quest",
    "category": "Non-Technical",
    "department": "Student Affairs",
    "description": "Follow campus history clues to reach staffed checkpoints before time runs out.",
    "rules": [
      "Keep your team together.",
      "Walk between checkpoints."
    ],
    "eventDate": daysFromNowAtIST(14, 14, 0),
    "venue": "Library Courtyard",
    "teamSizeMin": 2,
    "teamSizeMax": 4,
    "maxSeats": 48,
    "coordinatorName": "Meera Krishnan",
    "coordinatorPhone": "9000000102",
    "bannerUrl": "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1200&q=80"
  },
  {
    "slug": "pitch-in-a-minute",
    "title": "Pitch in a Minute",
    "category": "Non-Technical",
    "department": "Management",
    "description": "Pitch a student enterprise idea in sixty seconds and field questions from alumni.",
    "rules": [
      "Bring one visual aid.",
      "Stay within the time limit."
    ],
    "eventDate": daysFromNowAtIST(15, 9, 30),
    "venue": "Seminar Hall B",
    "teamSizeMin": 1,
    "teamSizeMax": 2,
    "maxSeats": 36,
    "coordinatorName": "Dev Iyer",
    "coordinatorPhone": "9000000103",
    "bannerUrl": "https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=1200&q=80"
  },
  {
    "slug": "field-lens-studio",
    "title": "Field Lens Studio",
    "category": "Workshop",
    "department": "Visual Communication",
    "description": "Practice exposure and composition on a guided photo walk followed by a print critique.",
    "rules": [
      "Bring a camera or phone.",
      "Get permission before taking portraits."
    ],
    "eventDate": daysFromNowAtIST(14, 16, 0),
    "venue": "Design Studio",
    "teamSizeMin": 1,
    "teamSizeMax": 1,
    "maxSeats": 24,
    "coordinatorName": "Nila Thomas",
    "coordinatorPhone": "9000000104",
    "bannerUrl": "https://images.unsplash.com/photo-1452587925148-ce544e77e70d?auto=format&fit=crop&w=1200&q=80"
  },
  {
    "slug": "prototype-lab",
    "title": "Prototype Lab",
    "category": "Workshop",
    "department": "Mechanical Engineering",
    "description": "Build a cardboard linkage and measure how its geometry changes the motion of a model arm.",
    "rules": [
      "Use the provided kit.",
      "Record three measurements per design."
    ],
    "eventDate": daysFromNowAtIST(15, 11, 0),
    "venue": "Maker Space",
    "teamSizeMin": 2,
    "teamSizeMax": 4,
    "maxSeats": 40,
    "coordinatorName": "Vikram Shah",
    "coordinatorPhone": "9000000105",
    "bannerUrl": "https://images.unsplash.com/photo-1581092921461-eab62e97a780?auto=format&fit=crop&w=1200&q=80"
  },
  {
    "slug": "acoustic-circle",
    "title": "Acoustic Circle",
    "category": "Cultural",
    "department": "Music Club",
    "description": "Perform an unplugged set for a live audience in the courtyard.",
    "rules": [
      "Limit sets to six minutes.",
      "Bring your own acoustic instruments."
    ],
    "eventDate": daysFromNowAtIST(15, 14, 0),
    "venue": "Arts Courtyard",
    "teamSizeMin": 1,
    "teamSizeMax": 5,
    "maxSeats": 28,
    "coordinatorName": "Tara Joseph",
    "coordinatorPhone": "9000000106",
    "bannerUrl": "https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=1200&q=80"
  },
  {
    "slug": "rhythm-relay",
    "title": "Rhythm Relay",
    "category": "Cultural",
    "department": "Performing Arts",
    "description": "Choreograph a short group dance that moves between contrasting musical styles.",
    "rules": [
      "Submit your backing track in advance.",
      "Keep performances under five minutes."
    ],
    "eventDate": daysFromNowAtIST(15, 16, 0),
    "venue": "Main Auditorium",
    "teamSizeMin": 2,
    "teamSizeMax": 4,
    "maxSeats": 64,
    "coordinatorName": "Kavin Raj",
    "coordinatorPhone": "9000000107",
    "bannerUrl": "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?auto=format&fit=crop&w=1200&q=80"
  }
];

// Team members are additional to the participant who holds the pass.
const samples = [
  { slug: "circuit-sprint", participantName: "Divya Ravi", department: "Electronics", yearOfStudy: "3rd Year",
    teamName: "Signal Pair", teamMembers: [{ name: "Arun Das", email: "arun.das@example.org" }, { name: "Nina Paul", email: "nina.paul@example.org" }] },
  { slug: "algorithm-arena", participantName: "Naveen Shah", department: "Computer Science", yearOfStudy: "2nd Year" },
  { slug: "pitch-in-a-minute", participantName: "Riya Menon", teamName: "Minute Makers", department: "Management", yearOfStudy: "PG" },
  { slug: "field-lens-studio", participantName: "Sara Joseph", department: "Visual Communication", yearOfStudy: "1st Year" },
  { slug: "prototype-lab", participantName: "Kiran Iyer", department: "Mechanical Engineering", yearOfStudy: "4th Year",
    teamName: "Link Works", teamMembers: [{ name: "Maya Roy", email: "maya.roy@example.org" }, { name: "Jaya Lal", email: "jaya.lal@example.org" }] },
  { slug: "acoustic-circle", participantName: "Leela Raman", teamName: "Courtyard Notes", department: "Music", yearOfStudy: "3rd Year" }
];

try {
  mongoose.set("autoIndex", false);
  await connectDB();
  await Promise.all([Admin.createIndexes(), Event.createIndexes()]);
  const email = "admin@sympodium.edu";
  await Admin.updateOne({ email }, { $setOnInsert: {
    name: "Sympodium Admin", email, createdAt: new Date(), updatedAt: new Date(), passwordHash: await bcrypt.hash("Admin@123", 12)
  } }, { upsert: true, timestamps: false });
  for (const fields of events) {
    const now = new Date();
    const { eventDate, teamSizeMin, teamSizeMax, ...defaults } = fields;
    await Event.updateOne({ slug: fields.slug }, {
      $set: { eventDate, teamSizeMin, teamSizeMax },
      $setOnInsert: { ...defaults, createdAt: now, updatedAt: now }
    }, { upsert: true, timestamps: false });
  }
  // Legacy documents must enter the partial indexes before new registrations are accepted.
  await Registration.updateMany({ status: { $exists: false } }, { $set: { status: "confirmed" } });
  for await (const reg of Registration.find().select("teamName teamNameNormalized").cursor()) {
    const teamName = (reg.teamName || "").trim().replace(/\s+/g, " ");
    const normalized = teamName.toLowerCase() || undefined;
    if (reg.teamNameNormalized !== normalized || reg.teamName !== teamName) {
      const update = normalized ? { $set: { teamName, teamNameNormalized: normalized } }
        : { $set: { teamName }, $unset: { teamNameNormalized: 1 } };
      await Registration.updateOne({ _id: reg._id }, update);
    }
  }
  await Registration.syncIndexes();
  for (const [index, { slug, ...participant }] of samples.entries()) {
    const { _id: eventId } = await Event.findOne({ slug }).select("_id");
    const email = participant.participantName.toLowerCase().replaceAll(" ", ".") + "@example.org";
    const existing = await Registration.findOne({ eventId, email }).sort({ createdAt: 1 });
    const teamNameNormalized = participant.teamName?.toLowerCase();
    if (existing) {
      if (participant.teamName) {
        await Registration.updateOne({ _id: existing._id }, { $set: {
          teamName: participant.teamName, teamNameNormalized, teamMembers: participant.teamMembers || []
        } });
      }
    } else {
      try {
        await Registration.createWithCode({ ...participant, teamNameNormalized, eventId, email, phone: String(9000000200 + index),
          college: ["Marina College of Engineering", "Kaveri Institute of Technology"][index % 2] });
      } catch (error) {
        if (error.code !== 11000 || !error.keyPattern?.eventId || !error.keyPattern?.email) throw error;
      }
    }
  }
  for await (const event of Event.find().select("_id").cursor()) {
    const registeredCount = await Registration.countDocuments({ eventId: event._id, status: "confirmed" });
    await Event.updateOne({ _id: event._id, registeredCount: { $ne: registeredCount } }, { $set: { registeredCount } });
  }
  console.log("Seed complete: default admin, eight symposium events, six sample registrations, and synced event counts.");
} catch (error) {
  console.error("Seed failed:", error.name, error.code ?? "");
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
