export default function ParticipantTable({ participants, onToggle, pending, onAction }) {
  if (!participants.length) return <p className="py-8 text-center text-slate-600">No participants match these filters.</p>;
  return <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
    <table className="w-full min-w-[54rem] text-left text-sm">
      <thead className="bg-slate-100 text-slate-600"><tr>{["Code", "Participant", "College / department", "Event", "Team", "Status", "Check-in", "Actions"].map(label =>
        <th scope="col" className="p-3" key={label}>{label}</th>)}</tr></thead>
      <tbody>{participants.map(p => <tr key={p._id} className="border-t border-slate-200 align-top">
        <td className="whitespace-nowrap p-3 font-mono">{p.registrationCode}</td>
        <td className="p-3"><strong>{p.participantName}</strong><p>{p.email}</p><p>{p.phone}</p></td>
        <td className="p-3">{p.college}<p className="text-slate-600">{p.department} · {p.yearOfStudy}</p></td>
        <td className="p-3"><span className="inline-block rounded-lg bg-indigo-50 px-2 py-1 text-indigo-800">{p.eventId?.title || "Unavailable"}</span></td>
        <td className="p-3">{p.teamName || (p.teamMembers?.length ? "Team" : "Solo")}
          {!!p.teamMembers?.length && <p className="text-slate-600">{p.teamMembers.map(m => m.name).join(", ")}</p>}</td>
        <td className="p-3">{p.status === "rejected" ? <><span className="rounded-full bg-rose-100 px-2 py-1 text-rose-800">Rejected</span>
          <p className="mt-1 text-xs text-rose-800">{p.rejectionReason}</p></> : <span className="rounded-full bg-emerald-100 px-2 py-1 text-emerald-800">Confirmed</span>}</td>
        <td className="p-3"><button disabled={pending !== null || p.status === "rejected" || p.eventId?.isCancelled} aria-pressed={p.checkedIn}
          aria-label={"Check in " + p.participantName} onClick={() => onToggle(p)}
          className="whitespace-nowrap rounded-lg border border-slate-300 px-3 py-2 aria-pressed:bg-indigo-100 disabled:opacity-50">
          {pending === p._id ? "Saving…" : p.checkedIn ? "Checked in" : "Check in"}</button></td>
        <td className="space-x-3 p-3"><button className="text-rose-700 disabled:opacity-50" disabled={pending !== null || p.status === "rejected"}
          onClick={() => onAction("reject", p)}>Reject</button>
          <button disabled={pending !== null} onClick={() => onAction("delete", p)}>Delete</button></td>
      </tr>)}</tbody></table></div>;
}
