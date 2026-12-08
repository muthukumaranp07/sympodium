import axios from "axios";
import { useEffect, useState } from "react";

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api" });
api.interceptors.request.use(config => {
  const token = localStorage.getItem("sympodium_token");
  if (token) config.headers.Authorization = "Bearer " + token;
  return config;
});
export default api;

export function useEvents({ search = "", category = "", status = "" } = {}) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({});
  const key = JSON.stringify([search, category, status, attempt]);
  useEffect(() => {
    const controller = new AbortController();
    api.get("/events", {
      params: { search: search || undefined, category: category || undefined, status: status || undefined },
      signal: controller.signal
    }).then(({ data }) => {
      if (!controller.signal.aborted) setResult({ key, events: data });
    }).catch(() => {
      if (!controller.signal.aborted) setResult({ key, error: true });
    });
    return () => controller.abort();
  }, [search, category, status, key]);
  const loading = result.key !== key;
  return { loading, events: loading ? [] : result.events || [], error: !loading && result.error,
    retry: () => setAttempt(value => value + 1) };
}
