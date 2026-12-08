import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import api from "../../services/api";
import SearchableCombobox from "../common/SearchableCombobox";
import { COLLEGE_OPTIONS, DEPARTMENT_OPTIONS } from "../../data/academicOptions";

const years = ["1st Year", "2nd Year", "3rd Year", "4th Year", "PG"];
const fields = [
  ["participantName", "Full Name", "text", "name"],
  ["email", "Email", "email", "email"],
  ["phone", "Phone", "tel", "tel-national"],
  ["college", "College", "text", "organization"],
  ["department", "Department"],
  ["yearOfStudy", "Year of Study"]
];

function fieldError(control) {
  if (!control.value.trim()) return "This field is required.";
  if (control.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(control.value.trim())) return "Enter a valid email address.";
  if (control.name === "phone" && !/^[6-9]\d{9}$/.test(control.value.trim())) return "Enter a 10-digit Indian mobile number starting with 6 to 9.";
  return "";
}

export default function RegistrationForm({ event }) {
  const navigate = useNavigate();
  const min = event.teamSizeMin - 1;
  const max = event.teamSizeMax - 1;
  const [rows, setRows] = useState(() => Array.from({ length: min }, (_, i) => i));
  const nextId = useRef(min);
  const [errors, setErrors] = useState({});
  const [banner, setBanner] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);

  const [academic, setAcademic] = useState({ college: "", department: "" });
  const [email, setEmail] = useState("");
  const emailRevision = useRef(0);
  const [otp, setOtp] = useState("");
  const [sent, setSent] = useState(false);
  const [verificationToken, setVerificationToken] = useState("");
  const [otpBusy, setOtpBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [teamName, setTeamName] = useState("");
  const [availability, setAvailability] = useState("");
  const taken = availability === "taken";

  useEffect(() => {
    if (!cooldown) return;
    const timer = setTimeout(() => setCooldown(n => n - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  useEffect(() => {
    if (!teamName.trim()) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get("/registrations/check-team", {
          params: { eventId: event._id, teamName }, signal: controller.signal
        });
        if (!controller.signal.aborted) setAvailability(data.available ? "available" : "taken");
      } catch {
        if (!controller.signal.aborted) setAvailability("unknown");
      }
    }, 350);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [event._id, teamName]);

  function changeEmail(value) {
    emailRevision.current++;
    setEmail(value);
    setOtp("");
    setSent(false);
    setVerificationToken("");
    setOtpBusy(false);
  }

  async function requestOtp(verify) {
    const revision = emailRevision.current;
    const body = { eventId: event._id, email: email.trim() };
    setOtpBusy(true);
    try {
      const { data } = verify ? await api.post("/otp/verify", { ...body, otp }) : await api.post("/otp/send", body);
      if (emailRevision.current !== revision) return;
      if (verify) setVerificationToken(data.verificationToken);
      else {
        setSent(true);
        setOtp("");
        setCooldown(30);
        toast.success(data.mode === "console-fallback" ? "Local verification code: " + data.devOtp : "Verification code sent");
      }
    } catch (err) {
      if (emailRevision.current === revision) toast.error(err.response?.data?.message || "Could not complete email verification.");
    } finally {
      if (emailRevision.current === revision) setOtpBusy(false);
    }
  }

  function field(name, label, type = "text", autoComplete) {
    const props = { id: name, name, required: true, autoComplete,
      "aria-invalid": Boolean(errors[name]), "aria-describedby": errors[name] ? name + "-error" : undefined };
    if (name in academic) return <SearchableCombobox key={name} id={name} name={name} label={label} required disabled={busy}
      options={name === "college" ? COLLEGE_OPTIONS : DEPARTMENT_OPTIONS} value={academic[name]} error={errors[name]}
      onChange={value => {
        setAcademic(prev => ({ ...prev, [name]: value }));
        setErrors(prev => ({ ...prev, [name]: "" }));
      }}/>;
    if (name === "teamName") {
      props.value = teamName;
      props["aria-invalid"] ||= taken;
      props.onChange = e => {
        setTeamName(e.target.value);
        setAvailability(e.target.value.trim() ? "checking" : "");
      };
    }
    if (name === "phone") props.onBlur = e => {
      const message = fieldError(e.target);
      setErrors(prev => ({ ...prev, phone: message }));
    };
    if (name === "email") {
      props.value = email;
      props.onChange = e => changeEmail(e.target.value);
    }
    return <div className="reg-field" key={name}>
      <label htmlFor={name}>{label}</label>
      {name === "yearOfStudy" ? <select {...props} defaultValue="">
        <option value="">Select year</option>{years.map(year => <option key={year}>{year}</option>)}
      </select> : <input {...props} type={type} inputMode={name === "phone" ? "numeric" : undefined} />}
      {name === "email" && (verificationToken ? <span className="reg-pill reg-good">Email Verified</span> : <>
        <button className="quiet" type="button" disabled={otpBusy || cooldown > 0 || !!fieldError({ type: "email", value: email })}
          onClick={() => requestOtp(false)}>{cooldown ? "Resend in " + cooldown + "s" : sent ? "Resend OTP" : "Send OTP"}</button>
        {sent && <div className="flex gap-2"><input aria-label="Six-digit verification code" inputMode="numeric" maxLength={6}
          autoComplete="one-time-code" placeholder="6-digit OTP" value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g, ""))}/>
          <button type="button" disabled={otpBusy || otp.length !== 6} onClick={() => requestOtp(true)}>Verify</button></div>}
      </>)}
      {errors[name] && <small id={name + "-error"}>{errors[name]}</small>}
    </div>;
  }

  async function submit(e) {
    e.preventDefault();
    if (pending.current || !verificationToken || taken || availability === "checking") return;
    const form = e.currentTarget;
    const invalid = {};
    for (const control of form.querySelectorAll("[required]")) {
      const message = fieldError(control);
      if (message) invalid[control.name] = message;
    }
    const emails = new Set([email.trim().toLowerCase()]);
    for (const id of rows) {
      const key = "email-" + id;
      const address = form.elements.namedItem(key).value.trim().toLowerCase();
      if (address && emails.has(address)) invalid[key] = "Every team member must have a different email.";
      emails.add(address);
    }
    setErrors(invalid);
    setBanner("");
    const first = Object.keys(invalid)[0];
    if (first) {
      form.elements.namedItem(first).focus();
      return;
    }
    const values = new FormData(form);
    const read = name => values.get(name).trim();
    const participant = Object.fromEntries(fields.map(([name]) => [name, read(name)]));
    const teamMembers = rows.map(id => ({ name: read("name-" + id), email: read("email-" + id) }));
    pending.current = true;
    setBusy(true);
    try {
      const { data } = await api.post("/registrations", { ...participant, eventId: event._id,
        verificationToken, teamName: max ? read("teamName") : "", teamMembers });
      navigate("/confirmation/" + encodeURIComponent(data.registration.registrationCode), {
        state: { emailStatus: data.emailStatus, code: data.registration.registrationCode }
      });
    } catch (error) {
      const status = error.response?.status;
      if (status === 409 && error.response?.data?.conflictField === "teamName") setAvailability("taken");
      if (status === 403) {
        setVerificationToken("");
        setSent(false);
      }
      const fallback = status === 409 ? "You are already registered for this event."
        : status === 400 ? "Registration could not be completed. Check seat availability and your details."
        : "Could not submit your registration. Please try again.";
      const message = error.response?.data?.message || fallback;
      setBanner(message);
      toast.error(message);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return <form className="registration-panel" noValidate onSubmit={submit} onChange={e => {
    const { name } = e.target;
    if (errors[name]) setErrors({ ...errors, [name]: fieldError(e.target) });
  }}>
    <h2>Register for this event</h2>
    {banner && <p role="alert" className="reg-alert">{banner}</p>}
    <fieldset disabled={busy} className="reg-grid">
      {fields.map(args => field(...args))}
      {max > 0 && <fieldset className="reg-team">
        <legend>Team details</legend>
        {field("teamName", "Team Name")}
        <div aria-live="polite">{availability === "available" && <span className="reg-pill reg-good">Team name available</span>}
          {taken && <span className="reg-pill reg-bad">Team name already taken for this event</span>}
          {availability === "unknown" && <small>Availability will be checked at registration.</small>}</div>
        <span className="reg-pill bg-slate-100 font-mono">{rows.length + 1} / {max + 1} Members</span>
        <p className="meta">Include {min === max ? min : min + "–" + max} teammates in addition to yourself.</p>
        {rows.map((id, index) => <fieldset key={id} className="reg-member">
          <legend>Teammate #{index + 2}</legend>
          {field("name-" + id, "Full Name")}{field("email-" + id, "Email", "email")}
          <button disabled={rows.length <= min} type="button" className="quiet" onClick={() => setRows(rows.filter(row => row !== id))}>Remove teammate {index + 2}</button>
        </fieldset>)}
        {rows.length < max && <button type="button" className="quiet" onClick={() => setRows([...rows, nextId.current++])}>+ Add Teammate</button>}
      </fieldset>}
    </fieldset>
    {!verificationToken && <p className="mt-3 text-sm">Verify email to complete registration</p>}
    <button className="button reg-submit" disabled={busy || !verificationToken || taken || availability === "checking"}>{busy && <LoaderCircle className="animate-spin" size={18}/>}
      {busy ? "Submitting…" : "Register for event"}
    </button>
  </form>;
}
