import { Link, useParams } from "react-router-dom";
import { useState } from "react";
import { ArrowLeft, CalendarDays, MapPin, Phone, Users } from "lucide-react";
import WaitlistForm from "../components/registration/WaitlistForm";
import { downloadCalendar } from "../utils/calendar";
import RegistrationForm from "../components/registration/RegistrationForm";
import usePublicRecord from "../services/usePublicRecord";
import "../components/registration/registration.css";

export default function EventDetailsPage() {
  const { slug } = useParams();
  const { data: event, error, missing, retry } = usePublicRecord("/events/" + encodeURIComponent(slug), 30000);
  const [failedBanner, setFailedBanner] = useState(null);
  if (!event) return <main className="wrap empty">
    <h2>{missing ? "Event not found" : error ? "Could not load this event" : "Loading event…"}</h2>
    {error && !missing && <button className="button" onClick={retry}>Try again</button>}
    <Link className="quiet" to="/events">Back to events</Link>
  </main>;
  const full = event.registeredCount >= event.maxSeats;
  return <main className="wrap reg-page">
    <Link className="quiet" to="/events"><ArrowLeft size={16}/> All events</Link>
    {event.isCancelled && <section className="reg-invalid" role="status"><h2>Event Cancelled</h2><p>{event.cancellationReason}</p></section>}
    <div className="reg-layout">
      <article className="reg-story">
        <div className="card-image reg-banner">{event.bannerUrl && event.bannerUrl !== failedBanner &&
          <img src={event.bannerUrl} alt="" onError={() => setFailedBanner(event.bannerUrl)}/>}
          <span className="tag">{event.category}</span>
        </div>
        <p className="label">{event.department}</p>
        <h1>{event.title}</h1>
        <div className="reg-badges">
          <span className="team"><CalendarDays size={16}/>{new Date(event.eventDate).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" })} IST</span>
          <span className="team"><MapPin size={16}/>{event.venue}</span>
          <span className="team"><Users size={16}/>{event.teamSizeMax === 1 ? "Solo" : event.teamSizeMin === event.teamSizeMax ? "Team of " + event.teamSizeMax : event.teamSizeMin + "–" + event.teamSizeMax + " participants"}</span>
        </div>
        {!event.isCancelled && <button className="quiet calendar-action" onClick={() => downloadCalendar(event)}><CalendarDays size={16}/>Add to Calendar</button>}
        <p className="whitespace-pre-line">{event.description}</p>
        <section><h2>Rules &amp; Guidelines</h2>{event.rules?.length
          ? <ol className="list-decimal pl-6 space-y-2">{event.rules.map((rule, i) => <li key={i}>{rule}</li>)}</ol>
          : <p>No additional rules listed.</p>}</section>
        <section className="reg-box"><h3>Event coordinator</h3><p>{event.coordinatorName}</p>
          <a className="quiet" href={"tel:" + event.coordinatorPhone}><Phone size={16}/>{event.coordinatorPhone}</a>
        </section>
      </article>
      <aside className="reg-sidebar">
        <div className="reg-box"><h3>Seat availability</h3>
          <div className="seats"><strong>{Math.max(0, event.maxSeats - event.registeredCount)} seats left</strong>
            <span>{event.registeredCount} / {event.maxSeats} filled</span></div>
          <progress aria-label="Seats filled" value={event.registeredCount} max={event.maxSeats}/>
          {error && <p role="status">Seat availability could not be refreshed.</p>}
        </div>
        {event.isCancelled ? null : full ? <WaitlistForm key={event._id} event={event}/> : !event.isOpen ? <section className="registration-panel"><h2>Registration Closed</h2>
          <Link className="quiet" to="/events">Browse other events</Link></section>
          : <RegistrationForm key={[event._id, event.teamSizeMin, event.teamSizeMax].join("-")} event={event}/>}
      </aside>
    </div>
  </main>;
}
