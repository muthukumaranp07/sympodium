import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Admin from "../models/Admin.js";
import { loginSchema } from "../validators/eventValidators.js";

function profile(admin) {
  return { id: admin.id, name: admin.name, email: admin.email };
}

export async function login(req, res) {
  const { email, password } = loginSchema.parse(req.body);
  const admin = await Admin.findOne({ email }).select("+passwordHash");
  if (!admin || !await bcrypt.compare(password, admin.passwordHash)) {
    return res.status(401).json({ message: "Invalid email or password." });
  }
  const token = jwt.sign({}, process.env.JWT_SECRET, { subject: admin.id, expiresIn: "8h" });
  res.json({ token, admin: profile(admin) });
}

export function me(req, res) {
  res.json({ admin: profile(req.admin) });
}
