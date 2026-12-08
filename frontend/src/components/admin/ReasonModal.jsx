import { useState } from "react";
import { Modal } from "./ConfirmModal";

export default function ReasonModal({ title, action, busy, onConfirm, onCancel }) {
  const [reason, setReason] = useState("");
  const valid = reason.trim().length >= 5;
  return <Modal title={title} busy={busy} onCancel={onCancel}>
    <form onSubmit={e => { e.preventDefault(); if (valid && !busy) onConfirm(reason.trim()); }}>
      <label className="block text-sm font-semibold">Reason
        <textarea autoFocus required minLength={5} disabled={busy} rows={3} value={reason}
          onChange={e => setReason(e.target.value)} aria-describedby="reason-help"
          className="mt-2 block w-full rounded-lg border border-slate-300 p-3 font-normal"/>
      </label>
      <p id="reason-help" className="text-sm text-slate-600">Enter at least 5 characters. Participants will see this reason.</p>
      <div className="mt-5 flex justify-end gap-4"><button type="button" disabled={busy} onClick={onCancel}>Go back</button>
        <button disabled={busy || !valid} className="rounded-lg bg-rose-700 px-4 py-2 text-white disabled:opacity-50">{busy ? "Saving…" : action}</button></div>
    </form>
  </Modal>;
}
