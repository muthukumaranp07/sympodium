import { rateLimit } from "express-rate-limit";

function limiter(limit, message) {
  return rateLimit({ windowMs: 15 * 60 * 1000, limit, standardHeaders: "draft-8", legacyHeaders: false, message: { message } });
}

export const loginLimiter = limiter(25, "Too many login requests. Try again in 15 minutes.");
export const registrationLimiter = limiter(40, "Too many registration requests. Try again in 15 minutes.");
export const otpLimiter = limiter(10, "Too many OTP requests. Try again in 15 minutes.");
