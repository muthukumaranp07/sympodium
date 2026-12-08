import { useState } from "react";
import { Navigate } from "react-router-dom";
import { Brand } from "../components/layout/Navbar";
import { SessionStatus } from "../components/admin/ProtectedRoute";
import { useAuth } from "../context/AuthContext";

export default function AdminLoginPage() {
  const { admin, loading, sessionError, login } = useAuth();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (loading || sessionError) return <SessionStatus/>;
  if (admin) return <Navigate to="/admin/dashboard" replace/>;

  async function submit(e) {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try { await login(fields.get("email"), fields.get("password")); }
    catch (err) { setError(err.response?.data?.message || "Could not sign in. Try again."); }
    finally { setBusy(false); }
  }
  return <main className="grid place-items-center bg-slate-50 p-5"><form onSubmit={submit}
    className="grid w-full max-w-sm gap-5 rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
    <Brand/><h1 className="!text-3xl">Admin sign in</h1>
    <label>Email address<input name="email" type="email" autoComplete="username" required className="mt-1 w-full rounded-lg border border-slate-300 p-2"/></label>
    <label>Password<input name="password" type="password" autoComplete="current-password" required className="mt-1 w-full rounded-lg border border-slate-300 p-2"/></label>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    <button className="button" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
  </form></main>;
}
