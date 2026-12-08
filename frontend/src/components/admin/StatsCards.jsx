import { CalendarDays, Ticket, PieChart, Users, UserCheck } from "lucide-react";

export default function StatsCards({ stats }) {
  const metrics = [
    ["Total Events", stats.totalEvents, CalendarDays],
    ["Total Registrations", stats.totalRegistrations, Ticket],
    ["Overall Seat Fill", stats.fillRatePercent + "%", PieChart],
    ["Waitlist", stats.waitlistCount ?? 0, Users],
    ["Checked-In Count", stats.checkedInCount, UserCheck]
  ];
  return <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">{metrics.map(([label, value, Icon]) =>
    <div key={label} className="rounded-xl border border-slate-200 bg-white p-5">
      <dt className="flex items-center justify-between gap-2 text-sm font-medium text-slate-600">{label}<Icon size={18} className="text-indigo-500"/></dt>
      <dd className="mt-3 text-4xl font-semibold tracking-tight tabular-nums">{value}</dd>
    </div>)}</dl>;
}
