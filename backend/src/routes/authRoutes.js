import { Router } from "express";
import { login, me } from "../controllers/authController.js";
import { requireAdmin } from "../middleware/authMiddleware.js";

import { loginLimiter } from "../middleware/rateLimitMiddleware.js";

const router = Router();
router.post("/login", loginLimiter, login);
router.get("/me", requireAdmin, me);
export default router;
