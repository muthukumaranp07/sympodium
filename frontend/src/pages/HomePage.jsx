import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowDown, ArrowUpRight, AudioLines, Brain, Cpu, Wrench } from "lucide-react";
import CountdownTimer from "../components/events/CountdownTimer";
import { EventGrid } from "../components/events/EventCard";
import { categories } from "../components/events/FilterBar";
import { useEvents } from "../services/api";

const tracks = [
  [Cpu, "Circuits & code"], [Brain, "Pitches & puzzles"], [Wrench, "Hands-on studios"], [AudioLines, "Music & performance"]
];

const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" });
const yearFormat = new Intl.DateTimeFormat("en-IN", { year: "numeric", timeZone: "Asia/Kolkata" });

export default function HomePage() {
  const { events, loading, error, retry } = useEvents();
  const [referenceTime, setReferenceTime] = useState(Date.now);
  const now = Math.max(referenceTime, Date.now());
  const [loadingTarget] = useState(() => now + 14 * 86400000);
  const kickoff = events.reduce((earliest, event) => {
    const start = Date.parse(event.eventDate);
    return !event.isCancelled && start > now && (earliest === null || start < earliest) ? start : earliest;
  }, null);
  const stats = [
    ["Events", events.length], ["Tracks", new Set(events.map(e => e.category)).size],
    ["Available seats", events.reduce((sum, e) => sum + (e.isOpen && !e.isCancelled ? Math.max(0, e.maxSeats - e.registeredCount) : 0), 0)]
  ];
  return <main className="wrap">
    <section className="hero">
      <div className="hero-copy"><p className="label"><span className="accent-line"/>Student symposium</p>
        <h1>Sympodium<br/><em>{kickoff ? yearFormat.format(kickoff) : new Date().getFullYear()}.</em></h1>
        <p className="hero-intro">Explore circuits, studio sessions and live performances. Find your place on campus.</p>
        <div className="actions"><Link className="button" to="/events">Explore events <ArrowRight size={17}/></Link>
          <a className="quiet" href="#tracks">View tracks <ArrowDown size={15}/></a></div>
      </div>
      <div className="poster"><span className="poster-date">{kickoff ? dateFormat.format(kickoff) : "Student symposium"}</span>
        <CountdownTimer kickoff={loading ? loadingTarget : kickoff} onKickoff={setReferenceTime}/></div>
    </section>
    <dl className="stats">{stats.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{loading || error ? "—" : value}</dd></div>)}</dl>
    <section id="tracks" className="section"><h2>Explore the tracks</h2><div className="track-grid">
      {categories.map((category, i) => {
        const [Icon, subtitle] = tracks[i];
        return <Link className="track" to={"/events?category=" + encodeURIComponent(category)} key={category}>
          <Icon size={26}/><h3>{category}</h3><p>{subtitle}</p><ArrowUpRight size={16} className="corner"/>
        </Link>;
      })}
    </div></section>
    <section className="section"><div className="section-head"><h2>Featured events</h2><Link className="quiet" to="/events">All events <ArrowRight size={16}/></Link></div>
      {error ? <div className="notice" role="alert">Events could not be loaded. <button onClick={retry}>Try again</button></div> :
        !loading && !events.length ? <p className="notice">The programme will appear here as events are added.</p> :
        <EventGrid loading={loading} events={events.slice(0, 3)} />}
    </section>
  </main>;
}
