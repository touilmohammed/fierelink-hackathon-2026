/** Appels à l'API FiereLink (modules M3 géo et M2 bénévoles). En dev, /api est proxifié vers apps/api. */
import type {
  AcceptMissionInput,
  FairWeather,
  Poi,
  RegisterAndMatchResponse,
  VolunteerPass,
  VolunteerProfileInput,
} from "@fierelink/shared";

async function get<T>(path: string, params: Record<string, string | number>): Promise<T> {
  const qs = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]));
  const res = await fetch(`/api/geo/${path}?${qs}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error((errBody as { message?: string }).message ?? `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  poi: (lat: number, lng: number, radius: number) => get<Poi[]>("poi", { lat, lng, radius }),
  weather: (lat: number, lng: number, start: string, end: string) => get<FairWeather>("weather", { lat, lng, start, end }),
  registerAndMatch: (input: VolunteerProfileInput) =>
    postJson<RegisterAndMatchResponse>("/api/volunteers/register-and-match", input),
  acceptMission: (input: AcceptMissionInput) =>
    postJson<VolunteerPass>("/api/volunteers/accept", input),
  getVolunteerPass: async (accessToken: string): Promise<VolunteerPass> => {
    const res = await fetch(`/api/volunteers/pass/${encodeURIComponent(accessToken)}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json() as Promise<VolunteerPass>;
  },
};
