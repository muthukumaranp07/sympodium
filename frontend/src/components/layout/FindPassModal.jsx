import { extractRegistrationCode } from "../../utils/registrationCode";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import api from "../../services/api";

export default function FindPassModal({ onClose }) {
  const dialog = useRef(null);
  const request = useRef(null);
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => {
      request.current?.abort();
      node.close();
    };
  }, []);

  async function lookup(event) {
    event.preventDefault();
    if (busy) return;
    const normalized = extractRegistrationCode(code);
    if (!/^SYMP-\d{4}-[A-Z0-9]+$/.test(normalized)) {
      setError("Enter a code in the format SYMP-YYYY-XXXX.");
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    setError("");
    setBusy(true);
    try {
      await api.get("/registrations/" + normalized, { signal: controller.signal });
      if (!controller.signal.aborted) {
        onClose();
        navigate("/confirmation/" + normalized);
      }
    } catch (err) {
      if (!controller.signal.aborted) {
        setError(err.response?.status === 404 ? "No pass found. Check your code and try again." : "Pass lookup is unavailable. Please try again.");
        setBusy(false);
      }
    }
  }

  return <dialog ref={dialog} className="pass-dialog" aria-labelledby="pass-title"
    onCancel={event => { event.preventDefault(); onClose(); }}
    onClick={event => { if (event.target === dialog.current) onClose(); }}>
    <form onSubmit={lookup} className="pass-panel">
      <div className="section-head"><h2 id="pass-title">Find your pass</h2>
        <button type="button" onClick={onClose} aria-label="Close pass lookup"><X size={20}/></button></div>
      <label htmlFor="pass-code">Registration code</label>
      <input id="pass-code" autoFocus autoCapitalize="characters" spellCheck={false} placeholder="SYMP-YYYY-XXXX"
        readOnly={busy} value={code} aria-invalid={Boolean(error)} aria-describedby={error ? "pass-error" : undefined}
        onChange={event => { setCode(event.target.value); setError(""); }}/>
      {error && <p id="pass-error" role="alert">{error}</p>}
      <button className="button" disabled={busy}>{busy ? "Checking…" : "Find pass"}</button>
    </form>
  </dialog>;
}
