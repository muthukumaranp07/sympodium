import { useEffect, useRef } from "react";

export function Modal({ children, title, busy, onCancel, wide = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} aria-label={title} onCancel={e => { e.preventDefault(); if (!busy) onCancel(); }}
    className={`motion-safe:animate-[modal-panel-in_160ms_ease-out] backdrop:motion-safe:animate-[modal-backdrop-in_150ms_ease-out] m-auto max-h-[90dvh] w-[92vw] overflow-y-auto rounded-2xl bg-white p-6 text-slate-900 shadow-xl backdrop:bg-slate-950/55 ${wide ? "max-w-2xl" : "max-w-md"}`}>
    <h2 className="mb-4 !text-2xl">{title}</h2>{children}
  </dialog>;
}

export default function ConfirmModal({ title, children, action, busy, onCancel, onConfirm }) {
  return <Modal title={title} busy={busy} onCancel={onCancel}>
    <p>{children}</p>
    <div className="mt-6 flex justify-end gap-4">
      <button autoFocus disabled={busy} onClick={onCancel}>Cancel</button>
      <button disabled={busy} className="rounded-lg bg-red-700 px-4 py-2 text-white" onClick={onConfirm}>{busy ? "Working…" : action}</button>
    </div></Modal>;
}
