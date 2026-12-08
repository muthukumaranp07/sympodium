import { Router } from "express";
import { sendOtp, verifyOtp } from "../controllers/otpController.js";
import { otpLimiter } from "../middleware/rateLimitMiddleware.js";

const router = Router();
router.use(otpLimiter);
router.post("/send", sendOtp);
router.post("/verify", verifyOtp);
export default router;
