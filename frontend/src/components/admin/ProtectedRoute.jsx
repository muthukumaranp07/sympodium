import { Navigate, NavLink, Outlet } from "react-router-dom";
import { LoaderCircle, LogOut } from "lucide-react";
import { Brand } from "../layout/Navbar";
import { useAuth } from "../../context/AuthContext";

export function SessionStatus() {
  const { loading, sessionError, retry } = useAuth();
  return <main className="grid place-content-center justify-items-center gap-3 p-8 text-slate-600" role="status">
    {loading ? <><LoaderCircle className="motion-safe:animate-spin text-indigo-600" />Verifying session…</> :
      <>{sessionError}<button className="button" onClick={retry}>Try again</button></>}
  </main>;
}

export function AdminHeader({ children }) {
  const { logout } = useAuth();
  return <header className="border-b border-slate-200 bg-white"><div className="wrap flex flex-wrap items-center gap-4 py-4">
    <Brand/><nav className="!flex gap-4" aria-label="Admin navigation">
      <NavLink to="/admin/dashboard">Dashboard</NavLink><NavLink to="/admin/participants">Participants</NavLink>
    </nav><div className="ml-auto flex items-center gap-4">{children}
      <button className="quiet" onClick={logout}><LogOut size={16}/>Logout</button>
    </div></div></header>;
}

export default function ProtectedRoute() {
  const { admin, loading, sessionError } = useAuth();
  if (loading || sessionError) return <SessionStatus/>;
  return admin ? <Outlet/> : <Navigate to="/admin/login" replace/>;
}
