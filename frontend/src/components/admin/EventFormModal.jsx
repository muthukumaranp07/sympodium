import { useState } from "react";
import { toast } from "sonner";
import api from "../../services/api";
import SearchableCombobox from "../common/SearchableCombobox";
import { DEPARTMENT_OPTIONS } from "../../data/academicOptions";
import { Modal } from "./ConfirmModal";

const categories = ["Technical", "Non-Technical", "Workshop", "Cultural"];
const fields = [
  ["title", "Event title"], ["category", "Category", "select"], ["department", "Department"],
  ["venue", "Venue"], ["eventDate", "Event date and time", "datetime-local"],
  ["maxSeats", "Maximum seats", "number"], ["teamSizeMin", "Minimum team size", "number"],
  ["teamSizeMax", "Maximum team size", "number"], ["description", "Description", "textarea"],
  ["rules", "Rules (one per line)", "textarea"], ["bannerUrl", "Banner URL (optional)", "url"],
  ["coordinatorName", "Coordinator name"], ["coordinatorPhone", "Coordinator phone", "tel"]
];

function localTime(value) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export default function EventFormModal({ event, onCancel, onSaved }) {
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState({});
  const [form, setForm] = useState(() => ({
    ...Object.fromEntries(fields.map(([key]) => [key, event?.[key] ?? ""])),
    category: event?.category ?? categories[0], teamSizeMin: event?.teamSizeMin ?? 1,
    teamSizeMax: event?.teamSizeMax ?? 1, eventDate: localTime(event?.eventDate),
    rules: (event?.rules ?? []).join("\n"), isOpen: event?.isOpen ?? true
  }));

  async function submit(e) {
    e.preventDefault();
    const problems = {};
    for (const [key, label] of fields) {
      const input = e.currentTarget.elements.namedItem(key);
      if (!input.validity.valid) problems[key] = input.validationMessage;
      else if (input.required && !String(form[key]).trim()) problems[key] = label + " is required.";
    }
    if (Number(form.teamSizeMax) < Number(form.teamSizeMin))
      problems.teamSizeMax = "Maximum team size must be at least the minimum.";
    if (form.bannerUrl && !/^https?:\/\//i.test(form.bannerUrl.trim()))
      problems.bannerUrl = "Enter an http or https URL.";
    setErrors(problems);
    if (Object.keys(problems).length) {
      e.currentTarget.elements.namedItem(Object.keys(problems)[0]).focus();
      return;
    }
    const payload = { ...form, rules: form.rules.split(/\r?\n/).map(rule => rule.trim()).filter(Boolean),
      eventDate: event && form.eventDate === localTime(event.eventDate) ? event.eventDate : new Date(form.eventDate).toISOString(),
      maxSeats: Number(form.maxSeats), teamSizeMin: Number(form.teamSizeMin), teamSizeMax: Number(form.teamSizeMax) };
    setBusy(true);
    try {
      if (event) await api.put("/admin/events/" + event._id, payload);
      else await api.post("/admin/events", payload);
      toast.success(event ? "Event updated." : "Event created.");
      onSaved();
    } catch (error) {
      const message = error.response?.data?.message || "Could not save the event. Try again.";
      setErrors({ submit: message });
      toast.error(message);
      setBusy(false);
    }
  }

  return <Modal wide title={event ? "Edit event" : "Add new event"} busy={busy} onCancel={onCancel}>
    <form noValidate onSubmit={submit}><fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
      {fields.map(([key, label, type = "text"]) => {
        if (key === "department") return <SearchableCombobox key={key} label={label} name={key} required disabled={busy}
          value={form.department} onChange={department => setForm({ ...form, department })} options={DEPARTMENT_OPTIONS} error={errors[key]}/>;
        const props = { name: key, value: form[key], required: !["rules", "bannerUrl"].includes(key),
          onChange: e => setForm({ ...form, [key]: e.target.value }), "aria-invalid": !!errors[key],
          "aria-describedby": errors[key] ? key + "-error" : undefined,
          className: "mt-1 !ml-0 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-normal" };
        return <label key={key} className={"text-sm font-semibold " + (type === "textarea" ? "sm:col-span-2" : "")}>{label}
          {type === "select" ? <select {...props}>{categories.map(c => <option key={c}>{c}</option>)}</select> :
            type === "textarea" ? <textarea {...props} rows={3}/> :
            <input {...props} type={type} min={type === "number" ? (key === "maxSeats" ? Math.max(1, event?.registeredCount || 0) : 1) : undefined}/>}
          {errors[key] && <span id={key + "-error"} className="block text-red-700">{errors[key]}</span>}
        </label>;
      })}
      <label className="flex items-center gap-2"><input type="checkbox" checked={form.isOpen} disabled={event?.isCancelled}
        onChange={e => setForm({ ...form, isOpen: e.target.checked })}/>Open for registration</label>
      {errors.submit && <p role="alert" className="text-red-700 sm:col-span-2">{errors.submit}</p>}
      <div className="flex justify-end gap-4 border-t border-slate-200 pt-4 sm:col-span-2">
        <button type="button" onClick={onCancel}>Cancel</button><button className="button">{busy ? "Saving…" : "Save event"}</button>
      </div></fieldset></form></Modal>;
}
