import { Router } from "express";
import { createRegistration, getRegistration, checkTeam, joinWaitlist } from "../controllers/registrationController.js";

import { registrationLimiter } from "../middleware/rateLimitMiddleware.js";

const router = Router();
router.post("/", registrationLimiter, createRegistration);
router.get("/check-team", checkTeam);
router.post("/waitlist", joinWaitlist);
router.get("/:code", getRegistration);
export default router;
