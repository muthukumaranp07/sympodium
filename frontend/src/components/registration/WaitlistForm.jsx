import { useState } from "react";
import SearchableCombobox from "../common/SearchableCombobox";
import { COLLEGE_OPTIONS } from "../../data/academicOptions";
import api from "../../services/api";

export default function WaitlistForm({ event }) {
  const [college, setCollege] = useState("");
  const [busy, setBusy] = useState(false);
  const [joined, setJoined] = useState(false);
  const [error, setError] = useState("");

  async function join(e) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError("");
    try {
      await api.post("/registrations/waitlist", { ...values, eventId: event._id });
      setJoined(true);
    } catch (err) {
      setError(err.response?.data?.message || "Could not join the waitlist. Please try again.");
    } finally { setBusy(false); }
  }

  if (joined) return <section className="registration-panel" role="status"><h2>You’re on the waitlist</h2>
    <p>Watch your email for a seat opening at {event.title}.</p></section>;
  return <form className="registration-panel" onSubmit={join}><h2>Join the waitlist</h2>
    <p className="mb-4">This event is full. Leave your details to hear when a seat opens.</p>
    <fieldset disabled={busy} className="reg-grid">
      <label className="reg-field">Name<input required name="name" autoComplete="name"/></label>
      <label className="reg-field">Email<input required name="email" type="email" autoComplete="email"/></label>
      <label className="reg-field">Phone<input required name="phone" type="tel" pattern="[6-9][0-9]{9}"
        title="Enter a 10-digit Indian mobile number starting with 6 to 9." autoComplete="tel-national"/></label>
      <SearchableCombobox label="College" name="college" options={COLLEGE_OPTIONS} required disabled={busy} value={college} onChange={setCollege}/>
    </fieldset>
    {error && <p role="alert" className="reg-alert">{error}</p>}
    <button className="button reg-submit" disabled={busy}>{busy ? "Joining…" : "Join waitlist"}</button>
  </form>;
}
