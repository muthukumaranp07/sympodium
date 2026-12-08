import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, X } from "lucide-react";

export default function SearchableCombobox({ id, label, name, value = "", onChange, options, error, placeholder, required, disabled }) {
  const uid = useId();
  const inputId = id || uid;
  const listId = uid + "-list";
  const root = useRef(null);
  const input = useRef(null);
  const [mode, setMode] = useState(null);
  const [active, setActive] = useState(-1);
  const query = value.trim().toLocaleLowerCase();
  const rows = mode === "all" ? [...options] : options.filter(item => item.toLocaleLowerCase().includes(query));
  const custom = query && !options.some(item => item.toLocaleLowerCase() === query);
  if (custom) rows.push(value);
  const open = Boolean(mode) && !disabled;

  function show(next) {
    setMode(next);
    setActive(-1);
  }
  useEffect(() => {
    if (!open) return;
    function outside(event) {
      if (!root.current.contains(event.target)) show(null);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  useEffect(() => {
    if (open && active >= 0) document.getElementById(listId + "-" + active)?.scrollIntoView({ block: "nearest" });
  }, [open, active, listId]);

  function choose(item) {
    onChange(item);
    input.current.focus();
    show(null);
  }
  function keyDown(event) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) setMode("all");
      const count = open ? rows.length : options.length + Number(Boolean(custom));
      const down = event.key === "ArrowDown";
      setActive(count ? (active < 0 ? (down ? 0 : count - 1) : (active + (down ? 1 : -1) + count) % count) : -1);
    } else if (open && event.key === "Enter") {
      event.preventDefault();
      choose(rows[active] ?? value);
    } else if (open && event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      show(null);
    }
  }

  return <div className="combo" ref={root} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) show(null); }}>
    {label && <label htmlFor={inputId}>{label}</label>}
    <div className="combo-field" data-error={Boolean(error)}>
      <input ref={input} id={inputId} name={name} role="combobox" aria-label={label || name || placeholder}
        aria-autocomplete="list" aria-expanded={open} aria-controls={open ? listId : undefined}
        aria-activedescendant={open && active >= 0 ? listId + "-" + active : undefined}
        aria-invalid={Boolean(error)} aria-describedby={error ? uid + "-error" : undefined}
        autoComplete="off" value={value} placeholder={placeholder} required={required} disabled={disabled}
        onClick={() => show("filtered")} onChange={event => { onChange(event.target.value); show("filtered"); }} onKeyDown={keyDown}/>
      {value && <button type="button" disabled={disabled} aria-label="Clear value" onClick={() => { choose(""); show("all"); }}><X size={16}/></button>}
      <button type="button" disabled={disabled} aria-label={open ? "Close options" : "Show all options"} aria-expanded={open}
        onClick={() => { input.current.focus(); show(open ? null : "all"); }}><ChevronDown size={17}/></button>
    </div>
    {open && <ul role="listbox" id={listId} aria-label={label || "Options"} className="combo-list max-h-56 overflow-y-auto">
      {rows.map((item, index) => <li key={item} role="option" id={listId + "-" + index} aria-selected={index === active}
        onMouseDown={event => event.preventDefault()} onClick={() => choose(item)}>
        {custom && index === rows.length - 1 ? 'Use "' + item + '"' : item}</li>)}
    </ul>}
    {error && <p id={uid + "-error"} role="alert">{error}</p>}
  </div>;
}
