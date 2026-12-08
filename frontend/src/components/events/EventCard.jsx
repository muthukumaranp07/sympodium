import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, CalendarDays, MapPin, Users } from "lucide-react";

const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

export default function EventCard({ event }) {
  const [failedUrl, setFailedUrl] = useState(null);
  const { category, bannerUrl, teamSizeMin, teamSizeMax, registeredCount, maxSeats } = event;
  const fill = Math.min(100, 100 * registeredCount / maxSeats);
  const status = event.isCancelled ? "Cancelled" : !event.isOpen || fill >= 100 ? "Full" : fill >= 80 ? "Filling Fast" : "Open";
  const team = teamSizeMax === 1 ? "Solo" : teamSizeMin === teamSizeMax ? "Team of " + teamSizeMax : teamSizeMin + "–" + teamSizeMax + " people";
  return <article className="card group hover:-translate-y-0.5 transition duration-200">
    <div className="card-image">
      {bannerUrl && failedUrl !== bannerUrl && <img className="group-hover:scale-[1.03] transition-transform duration-300" loading="lazy" src={bannerUrl} alt="" onError={() => setFailedUrl(bannerUrl)} />}
      <span className="tag">{category}</span>
    </div>
    <div className="card-body">
      <span className="team"><Users size={14}/>{team}</span>
      <h3><Link to={"/events/" + encodeURIComponent(event.slug)}>{event.title}<ArrowUpRight size={19}/></Link></h3>
      <p className="meta"><CalendarDays size={15}/>{dateFormat.format(new Date(event.eventDate))} IST<MapPin size={15}/>{event.venue}</p>
      <div className="seats"><span className="status" data-status={status}>{status}</span><span>{registeredCount} / {maxSeats} seats</span></div>
      <div className="capacity" role="progressbar" aria-label="Seats filled" aria-valuenow={registeredCount} aria-valuemin={0} aria-valuemax={maxSeats}>
        <div className="transition-[width] duration-500 ease-out" style={{ width: fill + "%" }}/>
      </div>
    </div>
  </article>;
}

export function EventGrid({ events, loading, count = 3 }) {
  return <div className="event-grid" aria-busy={loading} aria-label="Events">
    {loading ? Array.from({ length: count }, (_, i) => <div key={i} className="skeleton" aria-hidden="true"><i/><b/><b/></div>)
      : events.map(event => <EventCard key={event.slug} event={event} />)}
  </div>;
}
