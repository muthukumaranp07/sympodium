import { Link, useLocation, useParams } from "react-router-dom";
import PassCard from "../components/registration/PassCard";
import usePublicRecord from "../services/usePublicRecord";
import "../components/registration/registration.css";

export default function ConfirmationPage() {
  const { code } = useParams();
  const { state } = useLocation();
  const { data: registration, error, missing, retry } = usePublicRecord("/registrations/" + encodeURIComponent(code));
  const status = state?.code === code && state.emailStatus;
  return <main className="wrap confirmation">
    {registration ? <>
      {status && <p className="confirm-heading">{status === "queued"
        ? "Digital pass email queued for " + registration.email + "."
        : "Email delivery is disabled. Save your pass for check-in."}</p>}
      <PassCard registration={registration}/>
    </> : <div className="notice"><h2>{missing ? "Pass not found" : error ? "Could not load your pass" : "Loading your pass…"}</h2>
      {error && !missing && <button onClick={retry}>Try again</button>}</div>}
    <Link to="/events" className="quiet">← Back to events</Link>
  </main>;
}
