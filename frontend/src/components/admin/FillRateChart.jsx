import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

function SeatTooltip({ active, payload }) {
  const event = payload?.[0]?.payload;
  if (!active || !event) return null;
  return <div className="rounded-lg border border-slate-200 bg-white p-3 text-sm shadow-md"><strong>{event.title}</strong>
    <p>{event.registeredCount} registered · {event.maxSeats} seats</p></div>;
}

export default function FillRateChart({ events }) {
  return <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5">
    <h2 className="mb-5 !text-xl">Registrations by event</h2>
    {events.length ? <ResponsiveContainer width="100%" height={280}>
      <BarChart data={events} margin={{ left: -16, right: 12 }}>
        <CartesianGrid stroke="#e2e8f0" vertical={false}/><XAxis dataKey="title" tick={{ fontSize: 11 }} tickFormatter={t => t.length > 15 ? t.slice(0, 14) + "…" : t}/>
        <YAxis allowDecimals={false} tick={{ fontSize: 11 }}/><Tooltip content={<SeatTooltip/>}/><Legend/>
        <Bar dataKey="registeredCount" name="Registered" fill="#4f46e5" radius={[4,4,0,0]}/>
        <Bar dataKey="maxSeats" name="Seat capacity" fill="#94a3b8" radius={[4,4,0,0]}/>
      </BarChart></ResponsiveContainer> : <p>No events yet.</p>}
  </section>;
}
