/** Appels à l'API FiereLink (module géo). En dev, /api est proxifié vers apps/api. */
import type { FairWeather, Poi } from "@fierelink/shared";

async function get<T>(path: string, params: Record<string, string | number>): Promise<T> {
  const qs = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]));
  const res = await fetch(`/api/geo/${path}?${qs}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

export const api = {
  poi: (lat: number, lng: number, radius: number) => get<Poi[]>("poi", { lat, lng, radius }),
  weather: (lat: number, lng: number, start: string, end: string) => get<FairWeather>("weather", { lat, lng, start, end }),
};
