import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { SearchX } from "lucide-react";
import FilterBar, { categories } from "../components/events/FilterBar";
import { EventGrid } from "../components/events/EventCard";
import { useEvents } from "../services/api";

const dayFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "full", timeZone: "Asia/Kolkata" });
const timeFormat = new Intl.DateTimeFormat("en-IN", { timeStyle: "short", timeZone: "Asia/Kolkata" });

function Schedule({ events }) {
  const days = new Map();
  for (const event of [...events].sort((a, b) => Date.parse(a.eventDate) - Date.parse(b.eventDate))) {
    const day = dayFormat.format(new Date(event.eventDate));
    if (!days.has(day)) days.set(day, []);
    days.get(day).push(event);
  }
  return <div className="schedule">{Array.from(days, ([day, entries]) =>
    <section key={day}><h2>{day}</h2><ul>{entries.map(event =>
      <li key={event.slug}>
        <time dateTime={event.eventDate}>{timeFormat.format(new Date(event.eventDate))} IST</time>
        <div><h3>{event.title}</h3><p>{event.venue}</p></div>
        {event.isCancelled && <span className="status" data-status="Cancelled">Cancelled</span>}
        <Link className="quiet" to={"/events/" + encodeURIComponent(event.slug)}>
          {event.isCancelled ? "View event" : "View & Register"}</Link>
      </li>)}</ul></section>)}</div>;
}

export default function EventsPage() {
  const [params, setParams] = useSearchParams();
  const category = categories.includes(params.get("category")) ? params.get("category") : "";
  const [view, setView] = useState("Cards");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [resetCount, setResetCount] = useState(0);
  const { events, loading, error, retry } = useEvents({ search, category, status });
  function changeCategory(value) {
    setParams(value ? { category: value } : {}, { replace: true });
  }
  function reset() {
    changeCategory("");
    setSearch("");
    setStatus("");
    setResetCount(n => n + 1);
  }
  return <main className="wrap catalogue"><p className="label"><span className="accent-line"/>Sympodium</p><h1>Event catalogue</h1>
    <FilterBar key={resetCount} search={search} onSearch={setSearch} category={category} onCategory={changeCategory} status={status} onStatus={setStatus}/>
    <div className="view-switch" role="group" aria-label="Catalogue view">
      {["Cards", "Schedule"].map(option => <button key={option} aria-pressed={view === option}
        onClick={() => setView(option)}>{option}</button>)}
    </div>
    {error ? <div className="notice" role="alert">Events could not be loaded. <button onClick={retry}>Try again</button></div>
      : loading || events.length ? <><p className="result-count" role="status">{loading ? "Loading events…" : events.length + (events.length === 1 ? " event" : " events")}</p>{view === "Cards" ? <EventGrid events={events} loading={loading} count={6}/> : !loading && <Schedule events={events}/>}</>
      : <div className="empty"><SearchX/><h2>No events found</h2><button className="button" onClick={reset}>Reset filters</button></div>}
  </main>;
}
