import { useEffect, useState } from "react";
import api from "./api";

export default function usePublicRecord(path, refreshMs) {
  const [result, setResult] = useState({});
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let timer;
    async function load() {
      try {
        const { data } = await api.get(path, { signal: controller.signal });
        if (!controller.signal.aborted) setResult({ path, data });
      } catch (error) {
        if (!controller.signal.aborted) {
          const missing = error.response?.status === 404;
          setResult(previous => ({
            path, missing, error: true,
            data: !missing && previous.path === path ? previous.data : undefined
          }));
        }
      } finally {
        if (refreshMs && !controller.signal.aborted) timer = setTimeout(load, refreshMs);
      }
    }
    load();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [path, refreshMs, attempt]);
  function retry() {
    setResult({});
    setAttempt(value => value + 1);
  }
  return { ...(result.path === path ? result : {}), retry };
}
