import { useEffect, useState } from "react";

/** Charge une ressource asynchrone ; `key` relance le chargement quand il change. */
export function useAsync<T>(fn: () => Promise<T>, key: string, enabled = true) {
  type Result = { key: string; data?: T; error?: unknown };
  const [result, setResult] = useState<Result>();
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    fn().then(
      (data) => { if (active) setResult({ key, data }); },
      (error) => { if (active) setResult({ key, error }); },
    );
    return () => { active = false; };
    // La clé représente tous les paramètres de la requête.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled]);
  const current = enabled && result?.key === key ? result : undefined;
  return { data: current?.data, error: current?.error, loading: enabled && !current };
}

/** État du réseau, pour le bandeau hors ligne. */
export function useOnline(): boolean {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);
  return online;
}
