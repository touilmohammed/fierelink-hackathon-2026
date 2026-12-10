/** Appels à l'API FiereLink (modules M3 géo et M2 bénévoles). En dev, /api est proxifié vers apps/api. */
import type {
  AccessPoint,
  AcceptMissionInput,
  FairWeather,
  LocalEvent,
  Poi,
  RegisterAndMatchResponse,
  VolunteerPass,
  VolunteerPlanning,
  VolunteerProfileInput,
  VolunteerRoster,
  TouristIndex,
} from "@fierelink/shared";

async function get<T>(path: string, params: Record<string, string | number>): Promise<T> {
  const qs = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]));
  const res = await fetch(`/api/geo/${path}?${qs}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

/** Erreur HTTP de l'API (statut et code), pour afficher un message traduit. Une erreur réseau n'a pas de statut. */
export class ApiError extends Error {
  constructor(public status: number, public code?: string, message?: string) { super(message ?? `HTTP ${status}`); }
}

/** PIN organisateur : gardé le temps de l'onglet (sessionStorage), envoyé aux routes réservées. */
const PIN_KEY = "fierelink-organizer-pin";
export const organizerPin = {
  get: () => { try { return sessionStorage.getItem(PIN_KEY); } catch { return null; } },
  set: (pin: string) => { try { sessionStorage.setItem(PIN_KEY, pin); } catch { /* navigation privée */ } },
  clear: () => { try { sessionStorage.removeItem(PIN_KEY); } catch { /* idem */ } },
};
const organizerHeaders = (): Record<string, string> => ({ "x-organizer-pin": organizerPin.get() ?? "" });

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
    throw new ApiError(res.status, errBody.error, errBody.message);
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
  registerAndMatch: (input: VolunteerProfileInput) =>
    postJson<RegisterAndMatchResponse>("/api/volunteers/register-and-match", input),
  acceptMission: (input: AcceptMissionInput) =>
    postJson<VolunteerPass>("/api/volunteers/accept", input),
  /** Inscrits de la foire avec leurs coordonnées (organisateur, PIN requis). */
  listVolunteers: async (fairId: string): Promise<VolunteerRoster> => {
    const res = await fetch(`/api/volunteers/${encodeURIComponent(fairId)}`, { headers: organizerHeaders() });
    if (!res.ok) throw new ApiError(res.status);
    return res.json() as Promise<VolunteerRoster>;
  },
  /** Démo : remet à zéro inscriptions et places (stockage en mémoire de l'API). */
  resetVolunteersDemo: async (): Promise<void> => {
    const res = await fetch("/api/volunteers/demo/reset", { method: "POST", headers: organizerHeaders() });
    if (!res.ok) throw new ApiError(res.status);
  },
  /** Planning organisateur : postes, places et prénoms des inscrits. */
  volunteerPlanning: async (fairId: string): Promise<VolunteerPlanning> => {
    const res = await fetch(`/api/volunteers/planning/${encodeURIComponent(fairId)}`, { headers: organizerHeaders() });
    if (!res.ok) throw new ApiError(res.status);
    return res.json() as Promise<VolunteerPlanning>;
  },
  /** « ok » ; « wrong » (PIN faux) ; « limited » (trop d'essais) ; « offline » (serveur injoignable). */
  checkOrganizerPin: async (pin: string): Promise<"ok" | "wrong" | "limited" | "offline"> => {
    try {
      const res = await fetch("/api/organizer/check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pin }) });
      return res.status === 204 ? "ok" : res.status === 429 ? "limited" : res.status === 401 ? "wrong" : "offline";
    } catch {
      return "offline";
    }
  },
  getVolunteerPass: async (accessToken: string): Promise<VolunteerPass> => {
    const res = await fetch(`/api/volunteers/pass/${encodeURIComponent(accessToken)}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json() as Promise<VolunteerPass>;
  },
};
