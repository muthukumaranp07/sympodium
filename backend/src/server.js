import "dotenv/config";
import helmet from "helmet";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import { ZodError } from "zod";
import { connectDB } from "./config/db.js";
import Event from "./models/Event.js";
import Registration from "./models/Registration.js";
import authRoutes from "./routes/authRoutes.js";
import eventRoutes from "./routes/eventRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import Waitlist from "./models/Waitlist.js";
import EmailOtp from "./models/EmailOtp.js";
import otpRoutes from "./routes/otpRoutes.js";
import registrationRoutes from "./routes/registrationRoutes.js";

const app = express();
const origins = (process.env.CLIENT_URL || "http://localhost:5173").split(",").map(origin => origin.trim());
app.use(helmet());
app.use(cors({ origin: origins }));
app.use(express.json());
app.get("/api/health", (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    status: connected ? "ok" : "unavailable", db: connected ? "connected" : "disconnected"
  });
});
app.use("/api/auth", authRoutes);
app.use("/api/otp", otpRoutes);
app.use("/api/registrations", registrationRoutes);
app.use("/api", eventRoutes);
app.use("/api/admin", adminRoutes);
app.use((req, res) => res.status(404).json({ message: "Route not found." }));
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err instanceof ZodError) return res.status(400).json({ message: "Invalid input.", issues: err.issues });
  if (err.name === "CastError") return res.status(400).json({ message: "Invalid identifier." });
  const status = err.status ?? 500;
  res.status(status).json({ message: status < 500 ? err.message : "Internal server error." });
});

try {
  if (!process.env.JWT_SECRET) throw new Error("Set JWT_SECRET before starting the API.");
  await connectDB();
  await Promise.all([Event.init(), Registration.init(), Waitlist.init(), EmailOtp.init()]);
  const port = process.env.PORT || 5000;
  app.listen(port, () => console.log("Sympodium API listening on port", port));
} catch (error) {
  console.error("Startup failed:", error.name);
  await mongoose.disconnect();
  process.exitCode = 1;
}
