import { useEffect, useState } from "react";

export default function CountdownTimer({ kickoff, onKickoff }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (kickoff == null) return;
    function tick() {
      const current = Date.now();
      setNow(current);
      if (current >= kickoff) onKickoff(current);
    }
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [kickoff, onKickoff]);
  if (kickoff == null) return <div className="countdown"><p>No upcoming kickoff scheduled.</p></div>;
  const seconds = Math.max(0, Math.floor((kickoff - now) / 1000));
  const values = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60];
  return <div className="countdown"><p className="label">{now >= kickoff ? "Kickoff reached" : "Countdown to kickoff"}</p>
    <div className="digits" role="timer">{["Days","Hrs","Min","Sec"].map((unit, i) =>
      <span key={unit}><b>{String(values[i]).padStart(2, "0")}</b><small>{unit}</small></span>)}</div>
  </div>;
}
