import Event from "../models/Event.js";
import Waitlist from "../models/Waitlist.js";
import { sendWaitlistSpotOpenEmail } from "./emailService.js";

export async function notifyNextWaitlisted(eventId, seatsFreed = 1) {
  const event = await Event.findById(eventId);
  let notifiedCount = 0;
  if (!event?.isOpen || event.isCancelled) return { notifiedCount };
  const seatsAvailable = event.maxSeats - event.registeredCount;
  while (notifiedCount < Math.min(seatsFreed, seatsAvailable)) {
    const notifiedAt = new Date();
    const entry = await Waitlist.findOneAndUpdate({ eventId, notifiedAt: null }, { notifiedAt },
      { sort: { createdAt: 1, _id: 1 }, new: true });
    if (!entry) break;
    try {
      await sendWaitlistSpotOpenEmail({ to: entry.email, name: entry.name, event, seatsAvailable });
    } catch (error) {
      await Waitlist.updateOne({ _id: entry._id, notifiedAt }, { notifiedAt: null });
      throw error;
    }
    notifiedCount++;
  }
  return { notifiedCount };
}
