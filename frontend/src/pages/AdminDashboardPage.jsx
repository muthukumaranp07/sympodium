import { lazy, Suspense, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import api from "../services/api";
import { AdminHeader } from "../components/admin/ProtectedRoute";
import StatsCards from "../components/admin/StatsCards";
import EventFormModal from "../components/admin/EventFormModal";
import ReasonModal from "../components/admin/ReasonModal";
import ConfirmModal from "../components/admin/ConfirmModal";

const FillRateChart = lazy(() => import("../components/admin/FillRateChart"));

export default function AdminDashboardPage() {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState({});
  const [modal, setModal] = useState(null);
  const [busy, setBusy] = useState(false);
  const refresh = () => setVersion(n => n + 1);
  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    Promise.all([api.get("/admin/stats", options), api.get("/events", options)])
      .then(([stats, events]) => { if (!controller.signal.aborted) setResult({ version, stats: stats.data, events: events.data }); })
      .catch(() => { if (!controller.signal.aborted) setResult({ version, error: true }); });
    return () => controller.abort();
  }, [version]);

  async function changeEvent(event, action, reason) {
    setBusy(true);
    try {
      const path = "/admin/events/" + event._id;
      let message;
      switch (action) {
        case "delete":
          await api.delete(path);
          message = "Event deleted.";
          break;
        case "remind": {
          const { data } = await api.post(path + "/remind");
          message = "Reminder emails: " + data.sentCount + ".";
          break;
        }
        case "cancel": {
          const { data } = await api.patch(path + "/cancel", { reason });
          message = "Event cancelled. Participants notified: " + data.notifiedCount + ".";
          break;
        }
        default:
          await api.put(path, { isOpen: !event.isOpen });
          message = event.isOpen ? "Registration closed." : "Registration opened.";
      }
      toast.success(message);
      setModal(null);
      refresh();
    } catch (error) { toast.error(error.response?.data?.message || "Could not update the event. Try again."); }
    finally { setBusy(false); }
  }

  const { stats, events } = result;
  return <><AdminHeader><button className="button" disabled={busy} onClick={() => setModal({ type: "form" })}>
    <Plus size={16}/>Add New Event</button></AdminHeader>
    <main className="bg-slate-50 text-slate-900"><div className="wrap space-y-6 py-8">
      <h1 className="!text-4xl">Dashboard</h1>
      {result.version !== version ? <p role="status">Loading dashboard…</p> : result.error ?
        <p role="alert">Could not load the dashboard. <button className="underline" onClick={refresh}>Try again</button></p> :
        <><StatsCards stats={stats}/><div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
          <Suspense fallback={<p role="status">Loading chart…</p>}>
            <FillRateChart events={stats.registrationsByEvent}/>
          </Suspense>
          <section className="rounded-xl border border-slate-200 bg-white p-5"><h2 className="mb-3 !text-xl">Recent registrations</h2>
            <ul className="divide-y divide-slate-200">{stats.recentRegistrations.map(r => <li key={r._id} className="py-2 text-sm">
              <strong>{r.participantName}</strong><p className="text-slate-600">{r.eventId?.title} · {r.registrationCode}</p>
            </li>)}</ul>{!stats.recentRegistrations.length && <p>No registrations yet.</p>}</section></div>
          <section className="rounded-xl border border-slate-200 bg-white"><h2 className="p-5 !text-xl">Events management</h2>
            {events.length ? <div className="overflow-x-auto"><table className="w-full min-w-[38rem] text-left text-sm">
              <thead className="bg-slate-100 text-slate-600"><tr>{["Event", "Seats filled", "Registration", "Actions"].map(h =>
                <th key={h} className="p-3">{h}</th>)}</tr></thead><tbody>{events.map(event =>
                <tr key={event._id} className="border-t border-slate-200"><td className="p-3"><strong>{event.title}</strong><p>{event.category}</p>
                    {event.lastReminderSentAt && <small className="text-slate-500">Last reminded {new Date(event.lastReminderSentAt).toLocaleString()}</small>}</td>
                  <td className="p-3 tabular-nums">{event.registeredCount} / {event.maxSeats}</td><td className="p-3">
                    {event.isCancelled ? <span className="rounded-full bg-rose-100 px-3 py-1 text-rose-800">Cancelled</span> : <button disabled={busy} aria-label={`Registration open for ${event.title}`} aria-pressed={event.isOpen}
                      onClick={() => changeEvent(event, "toggle")} className="rounded-full bg-slate-100 px-3 py-1 aria-pressed:bg-emerald-100">
                      {event.isOpen ? "Open" : "Closed"}</button>}</td>
                  <td className="space-x-4 p-3"><button disabled={busy} className="text-indigo-700" onClick={() => setModal({ type: "form", event })}>Edit</button>
                    <button disabled={busy || event.isCancelled} onClick={() => setModal({ type: "remind", event })}>Remind</button>
                    <button disabled={busy || event.isCancelled} className="text-rose-700" onClick={() => setModal({ type: "cancel", event })}>Cancel Event</button>
                    <button disabled={busy} className="text-red-700" onClick={() => setModal({ type: "delete", event })}>Delete</button></td>
                </tr>)}</tbody></table></div> : <p className="px-5 pb-5">No events yet.</p>}</section></>}
    </div></main>
    {modal?.type === "form" && <EventFormModal event={modal.event} onCancel={() => setModal(null)} onSaved={() => { setModal(null); refresh(); }}/>}
    {modal?.type === "delete" && <ConfirmModal title="Delete event?" action="Delete event" busy={busy} onCancel={() => setModal(null)} onConfirm={() => changeEvent(modal.event, "delete")}>
      Deleting {modal.event.title} will permanently remove the event and all its registrations.</ConfirmModal>}
    {modal?.type === "remind" && <ConfirmModal title="Send event reminder?" action="Send reminder" busy={busy} onCancel={() => setModal(null)} onConfirm={() => changeEvent(modal.event, "remind")}>
      Email all confirmed participants for {modal.event.title}?</ConfirmModal>}
    {modal?.type === "cancel" && <ReasonModal title={"Cancel " + modal.event.title + "?"} action="Cancel event" busy={busy} onCancel={() => setModal(null)} onConfirm={reason => changeEvent(modal.event, "cancel", reason)}/>}
  </>;
}
