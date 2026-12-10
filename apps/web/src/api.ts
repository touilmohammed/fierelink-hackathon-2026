/** Appels à l'API FiereLink (modules M3 géo et M2 bénévoles). En dev, /api est proxifié vers apps/api. */
import type {
  AccessPoint,
  FairWeather,
  LocalEvent,
  Poi,
  TouristIndex,
  VolunteerRegistration,
  VolunteerRegistrationInput,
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
  access: (lat: number, lng: number) => get<AccessPoint[]>("access", { lat, lng }),
  weather: (lat: number, lng: number, start: string, end: string) => get<FairWeather>("weather", { lat, lng, start, end }),
  /** Corse uniquement (data.corsica) : 404 ailleurs. */
  tourist: (lat: number, lng: number, month: number) => get<TouristIndex>("tourist-index", { lat, lng, month }),
  events: (lat: number, lng: number, from: string) => get<LocalEvent[]>("events", { lat, lng, from }),
  registerVolunteer: (input: VolunteerRegistrationInput) =>
    postJson<{ volunteer: VolunteerRegistration }>("/api/volunteers/register", input),
  listVolunteers: async (fairId: string): Promise<{ fairId: string; volunteers: VolunteerRegistration[] }> => {
    const res = await fetch(`/api/volunteers/${encodeURIComponent(fairId)}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json() as Promise<{ fairId: string; volunteers: VolunteerRegistration[] }>;
  },
};
