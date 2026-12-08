import { Router } from "express";
import { requireAdmin } from "../middleware/authMiddleware.js";
import { getStats, listParticipants, checkInParticipant, checkInByCode,
  rejectParticipant, deleteParticipant, remindEvent, cancelEvent } from "../controllers/adminController.js";

const router = Router();
router.use(requireAdmin);
router.get("/stats", getStats);
router.get("/participants", listParticipants);
router.patch("/participants/checkin-by-code", checkInByCode);
router.patch("/participants/:id/reject", rejectParticipant);
router.delete("/participants/:id", deleteParticipant);
router.post("/events/:id/remind", remindEvent);
router.patch("/events/:id/cancel", cancelEvent);
router.patch("/participants/:id/checkin", checkInParticipant);
export default router;
