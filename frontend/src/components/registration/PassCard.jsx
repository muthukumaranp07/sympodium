import { QRCodeSVG } from "qrcode.react";
import { downloadCalendar } from "../../utils/calendar";
import { CalendarDays, Copy, Printer } from "lucide-react";
import { toast } from "sonner";

export default function PassCard({ registration }) {
  const { registrationCode, participantName, email, college, department, yearOfStudy, teamName, teamMembers = [], eventId: event } = registration;
  const passUrl = window.location.origin + "/confirmation/" + encodeURIComponent(registrationCode);
  const invalid = event.isCancelled || registration.status === "rejected";
  const status = event.isCancelled ? "Event Cancelled" : invalid ? "Registration Rejected"
    : registration.checkedIn ? "Checked In" : "Confirmed — Valid for Entry";
  const contact = event.coordinatorContact || event.coordinatorPhone;
  async function copy(value, label) {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(label + " copied.");
    } catch {
      toast.error("Could not copy " + label.toLowerCase() + ".");
    }
  }
  return <article className="reg-ticket">
    <header className="pass-heading"><p className="label">Sympodium · Event pass</p><h1>{event.title}</h1>
      <span className={"reg-pill " + (invalid ? "reg-bad" : "reg-good")}>{status}</span>
      {event.isCancelled && <p>{event.cancellationReason}</p>}
      {registration.status === "rejected" && <p>{registration.rejectionReason}</p>}
    </header>
    <div className="pass-body">
      <div><p className="label">Registration ID</p><strong className="pass-code">{registrationCode}</strong>
        <dl className="pass-details">
          <div><dt>Lead participant</dt><dd>{participantName} · {email}</dd></div>
          <div><dt>College</dt><dd>{college}</dd></div>
          <div><dt>Department and year</dt><dd>{department} · {yearOfStudy}</dd></div>
          {(teamName || teamMembers.length > 0) && <div><dt>Team roster</dt><dd>{teamName}
            <ol className="list-decimal pl-5"><li>{participantName} (lead) · {email}</li>
              {teamMembers.map((member, i) => <li key={i}>{member.name} · {member.email}</li>)}</ol></dd></div>}
          <div><dt>Category</dt><dd>{event.category}</dd></div>
          <div><dt>Date &amp; time</dt><dd>{new Date(event.eventDate).toLocaleString("en-IN", { dateStyle: "full", timeStyle: "short", timeZone: "Asia/Kolkata" })} IST</dd></div>
          <div><dt>Venue</dt><dd>{event.venue}</dd></div>
          <div><dt>Coordinator</dt><dd>{event.coordinatorName} · <a href={"tel:" + contact}>{contact}</a></dd></div>
        </dl>
      </div>
      <figure><QRCodeSVG value={passUrl} size={180} marginSize={4} level="M" title="Live event pass"/>
        <figcaption>Scan QR to open live pass details</figcaption></figure>
    </div>
    <div className="pass-actions">
      <button className="button" onClick={() => window.print()}><Printer size={16}/>Print / Save Pass</button>
      <button disabled={invalid} className="quiet" onClick={() => downloadCalendar(event, registrationCode)}><CalendarDays size={16}/>Add to Calendar (.ics)</button>
      <button className="quiet" onClick={() => copy(registrationCode, "Pass ID")}><Copy size={16}/>Copy Pass ID</button>
      <button className="quiet" onClick={() => copy(passUrl, "Pass link")}><Copy size={16}/>Copy Pass Link</button>
    </div>
  </article>;
}
