import { Router } from "express";
import { requireAdmin } from "../middleware/authMiddleware.js";
import { listEvents, getEvent, createEvent, updateEvent, deleteEvent } from "../controllers/eventController.js";

const router = Router();
router.get("/events", listEvents);
router.get("/events/:slug", getEvent);
router.post("/admin/events", requireAdmin, createEvent);
router.put("/admin/events/:id", requireAdmin, updateEvent);
router.delete("/admin/events/:id", requireAdmin, deleteEvent);
export default router;
