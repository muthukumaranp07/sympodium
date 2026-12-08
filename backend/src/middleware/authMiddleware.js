import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import Admin from "../models/Admin.js";

export async function requireAdmin(req, res, next) {
  const token = /^Bearer (\S+)$/i.exec(req.get("authorization") ?? "")?.[1];
  let claims;
  try {
    claims = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
  } catch {
    return res.status(401).json({ message: "Valid admin token required." });
  }
  req.admin = mongoose.isObjectIdOrHexString(claims.sub) && await Admin.findById(claims.sub);
  if (!req.admin) return res.status(401).json({ message: "Unknown admin." });
  next();
}
