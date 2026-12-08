import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Asterisk, Menu, X } from "lucide-react";

import FindPassModal from "./FindPassModal";

export function Brand() {
  return <Link className="brand" to="/" aria-label="Sympodium home"><Asterisk aria-hidden="true" strokeWidth={3} />Sympodium</Link>;
}

export default function Navbar() {
  const location = useLocation();
  const [menuAt, setMenuAt] = useState(null);
  const [passOpen, setPassOpen] = useState(false);
  const open = menuAt === location.key;
  return <header className="top"><div className="wrap header-row">
    <Brand />
    <button type="button" className="find-pass" aria-haspopup="dialog" onClick={() => { setMenuAt(null); setPassOpen(true); }}>Find Pass</button>
    {passOpen && <FindPassModal onClose={() => setPassOpen(false)}/>}
    <button type="button" className="menu" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open}
      aria-controls="main-nav" onClick={() => setMenuAt(open ? null : location.key)}>{open ? <X /> : <Menu />}</button>
    <nav id="main-nav" className={open ? "expanded" : ""} aria-label="Main navigation" onClick={() => setMenuAt(null)}>
      <NavLink to="/" end>Home</NavLink><NavLink to="/events">Events</NavLink><NavLink to="/admin/login">Admin</NavLink>
    </nav>
  </div></header>;
}
