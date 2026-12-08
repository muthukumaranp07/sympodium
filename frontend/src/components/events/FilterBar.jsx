import { useEffect, useState } from "react";
import { Search } from "lucide-react";

export const categories = ["Technical", "Non-Technical", "Workshop", "Cultural"];

export default function FilterBar({ search, onSearch, category, onCategory, status, onStatus }) {
  const [draft, setDraft] = useState(search);
  useEffect(() => {
    const timer = setTimeout(() => onSearch(draft.trim()), 300);
    return () => clearTimeout(timer);
  }, [draft, onSearch]);

  return <section className="filters" aria-label="Event filters">
    <div className="filter-row"><label className="search"><Search size={18}/><input type="search" aria-label="Search events"
      maxLength={200} placeholder="Search events or departments" value={draft} onChange={e => setDraft(e.target.value)} /></label>
      <label className="select">Availability <select value={status} onChange={e => onStatus(e.target.value)}>
        <option value="">All</option><option value="open">Open</option><option value="filling-fast">Filling Fast</option><option value="full">Full</option><option value="cancelled">Cancelled</option>
      </select></label>
    </div>
    <div className="pills">{["", ...categories].map(item => <button key={item} aria-pressed={category === item} onClick={() => onCategory(item)}>{item || "All"}</button>)}</div>
  </section>;
}
