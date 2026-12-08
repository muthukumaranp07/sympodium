import { createContext, useContext, useEffect, useState } from "react";
import api from "../services/api";

const AuthContext = createContext(null);
const tokenKey = "sympodium_token";
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState("");
  const [attempt, setAttempt] = useState(0);

  function logout() {
    localStorage.removeItem(tokenKey);
    setAdmin(null);
    setSessionError("");
  }

  useEffect(() => {
    const token = localStorage.getItem(tokenKey);
    const controller = new AbortController();
    const interceptor = api.interceptors.response.use(undefined, error => {
      const current = localStorage.getItem(tokenKey);
      if (error.response?.status === 401 && current && error.config?.url !== "/auth/login" &&
          error.config?.headers?.Authorization === "Bearer " + current) logout();
      return Promise.reject(error);
    });
    if (token) {
      api.get("/auth/me", { signal: controller.signal }).then(({ data }) => {
        if (!controller.signal.aborted && localStorage.getItem(tokenKey) === token) setAdmin(data.admin);
      }).catch(error => {
        if (!controller.signal.aborted && error.response?.status !== 401)
          setSessionError("Could not verify your session. Check your connection and try again.");
      }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    } else setLoading(false);
    return () => { controller.abort(); api.interceptors.response.eject(interceptor); };
  }, [attempt]);

  async function login(email, password) {
    const { data } = await api.post("/auth/login", { email: email.trim(), password });
    localStorage.setItem(tokenKey, data.token);
    setSessionError("");
    setAdmin(data.admin);
  }

  function retry() {
    setLoading(true);
    setSessionError("");
    setAttempt(value => value + 1);
  }

  return <AuthContext.Provider value={{ admin, loading, login, logout, sessionError, retry }}>{children}</AuthContext.Provider>;
}
