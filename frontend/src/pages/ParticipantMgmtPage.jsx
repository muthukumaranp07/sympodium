import { extractRegistrationCode } from "../utils/registrationCode";
import { useEffect, useMemo, useState } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import api, { useEvents } from "../services/api";
import { AdminHeader } from "../components/admin/ProtectedRoute";
import ConfirmModal from "../components/admin/ConfirmModal";
import ReasonModal from "../components/admin/ReasonModal";
import ParticipantTable from "../components/admin/ParticipantTable";

export default function ParticipantMgmtPage() {
  const [search, setSearch] = useState("");
  const [eventId, setEventId] = useState("");
  const [checkedIn, setCheckedIn] = useState("");
  const [status, setStatus] = useState("");
  const [code, setCode] = useState("");
  const [modal, setModal] = useState(null);
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState({});
  const [pending, setPending] = useState(null);
  const [exporting, setExporting] = useState(false);
  const { events, loading: eventsLoading, error: eventsError, retry } = useEvents();
  const params = useMemo(() => ({ search: search.trim() || undefined, eventId: eventId || undefined,
    checkedIn: checkedIn || undefined, status: status || undefined }), [search, eventId, checkedIn, status]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      api.get("/admin/participants", { params, signal: controller.signal }).then(({ data }) => {
        if (!controller.signal.aborted) setResult({ params, version, participants: data });
      }).catch(() => { if (!controller.signal.aborted) setResult({ params, version, error: true }); });
    }, 180);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [params, version]);

  async function toggle(p) {
    setPending(p._id);
    try {
      await api.patch("/admin/participants/" + p._id + "/checkin", { checkedIn: !p.checkedIn });
      setVersion(n => n + 1);
      toast.success(p.checkedIn ? "Check-in removed." : "Participant checked in.");
    } catch (error) { toast.error(error.response?.data?.message || "Could not update check-in."); }
    finally { setPending(null); }
  }

  async function scan(e) {
    e.preventDefault();
    const registrationCode = extractRegistrationCode(code);
    if (!/^SYMP-\d{4}-[A-Z0-9]+$/.test(registrationCode)) {
      toast.error("Invalid code");
      return;
    }
    setPending("scan");
    try {
      const { data } = await api.patch("/admin/participants/checkin-by-code", { registrationCode });
      toast.success(data.alreadyCheckedIn ? "Already checked in" : "Checked in");
      setCode("");
      setVersion(n => n + 1);
    } catch (error) {
      toast.error(error.response?.status === 404 ? "Invalid code" : error.response?.data?.message || "Could not check in. Try again.");
    } finally { setPending(null); }
  }

  async function changeParticipant(reason) {
    const { participant, action } = modal;
    const path = "/admin/participants/" + participant._id;
    setPending(participant._id);
    try {
      if (action === "reject") {
        const { data } = await api.patch(path + "/reject", { reason });
        toast.success("Registration rejected. Seat released. Waitlist notified: " + data.waitlistNotified + ".");
      } else {
        await api.delete(path);
        toast.success(participant.status === "rejected" ? "Registration deleted." : "Registration deleted. Seat released.");
      }
      setModal(null);
      setVersion(n => n + 1);
    } catch (error) { toast.error(error.response?.data?.message || "Could not update the registration."); }
    finally { setPending(null); }
  }

  async function exportCsv() {
    setExporting(true);
    try {
      const { data } = await api.get("/admin/participants", { params: { ...params, format: "csv" }, responseType: "blob" });
      const url = URL.createObjectURL(data);
      const link = document.createElement("a");
      link.href = url;
      link.download = "sympodium-participants.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch { toast.error("Could not export participants. Try again."); }
    finally { setExporting(false); }
  }

  return <><AdminHeader/><main className="bg-slate-50 text-slate-900"><div className="wrap space-y-6 py-8">
    <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="!text-4xl">Participants</h1>
      <button className="button" onClick={exportCsv} disabled={exporting}><Download size={16}/>{exporting ? "Exporting…" : "Export CSV"}</button></div>
    <form className="flex flex-wrap items-end gap-3 rounded-xl border bg-white p-4" onSubmit={scan}>
      <label className="text-sm font-semibold">Quick Pass Check-In<input value={code} onChange={e => setCode(e.target.value)} readOnly={pending === "scan"}
        className="mt-1 block rounded-lg border p-2 font-mono" placeholder="SYMP-YYYY-XXXX" autoComplete="off"/></label>
      <button className="button" disabled={pending !== null}>{pending === "scan" ? "Checking…" : "Check in"}</button>
    </form>
    <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm md:grid-cols-[2fr_1fr_1fr_1fr]">
      <label>Search participants<input type="search" value={search} maxLength={200} onChange={e => setSearch(extractRegistrationCode(e.target.value) || e.target.value)}
        placeholder="Name, email, college or code" className="mt-1 block w-full rounded-lg border border-slate-300 p-2.5"/></label>
      <label className="min-w-0">Event<select className="mt-1 !ml-0 block w-full" value={eventId} disabled={eventsLoading || eventsError}
        onChange={e => setEventId(e.target.value)}>
        <option value="">{eventsLoading ? "Loading events…" : eventsError ? "Events unavailable" : "All events"}</option>
        {events.map(e => <option key={e._id} value={e._id}>{e.title}</option>)}</select></label>
      <label>Status<select className="mt-1 !ml-0 block w-full" value={status} onChange={e => setStatus(e.target.value)}>
        <option value="">All</option><option value="confirmed">Confirmed</option><option value="rejected">Rejected</option></select></label>
      <label>Check-in status<select className="mt-1 !ml-0 block w-full" value={checkedIn} onChange={e => setCheckedIn(e.target.value)}>
        <option value="">All statuses</option><option value="true">Checked in</option><option value="false">Pending</option></select></label>
    </div>{eventsError && <p role="alert">Event filters could not load. <button className="underline" onClick={retry}>Retry events</button></p>}
    {result.params !== params || result.version !== version ? <p role="status">Loading participants…</p> : result.error ?
      <p role="alert">Could not load participants. <button className="underline" onClick={() => setVersion(n => n + 1)}>Try again</button></p> :
      <ParticipantTable participants={result.participants} onToggle={toggle} pending={pending} onAction={(action, participant) => setModal({ action, participant })}/>}
  </div></main>
    {modal?.action === "reject" && <ReasonModal title={"Reject registration for " + modal.participant.participantName + "?"}
      action="Reject registration" busy={pending !== null} onCancel={() => setModal(null)} onConfirm={changeParticipant}/>}
    {modal?.action === "delete" && <ConfirmModal title="Delete registration?" action="Delete" busy={pending !== null}
      onCancel={() => setModal(null)} onConfirm={() => changeParticipant()}>
      Permanently delete the registration for {modal.participant.participantName} ({modal.participant.registrationCode})?</ConfirmModal>}
  </>;
}
