/** Appels à l'API FiereLink (modules M3 géo et M2 bénévoles). En dev, /api est proxifié vers apps/api. */
import type {
  Account,
  ArtisanFormWithResponses,
  ArtisanInboxItem,
  ArtisanSignupInput,
  CreateFormInput,
  FormResponse,
  FormEmailDelivery,
  LoginInput,
  AccessPoint,
  FairWeather,
  Lang,
  LocalEvent,
  Poi,
  VolunteerPlanning,
  TouristIndex,
  VolunteerRegistration,
  VolunteerRegistrationInput,
} from "@fierelink/shared";

export interface VolunteerRoster {
  fairId: string;
  volunteers: VolunteerRegistration[];
}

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

/**
 * Compte connecté, mémorisé sans aucun secret (rôle, nom, statut) pour rouvrir l'espace pro hors ligne.
 * La session elle-même est dans un cookie HttpOnly posé par l'API : le JavaScript de la page ne la voit jamais.
 */
const ACCOUNT_KEY = "fierelink-account";
export const savedAccount = {
  get: (): Account | null => { try { return JSON.parse(localStorage.getItem(ACCOUNT_KEY) ?? "null") as Account | null; } catch { return null; } },
  set: (a: Account) => { try { localStorage.setItem(ACCOUNT_KEY, JSON.stringify(a)); } catch { /* navigation privée */ } },
  clear: () => { try { localStorage.removeItem(ACCOUNT_KEY); } catch { /* idem */ } },
};

/** Appel JSON à l'API ; ApiError avec le code d'erreur renvoyé (invalid_credentials, email_taken…). */
async function send<T>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body === undefined ? { Accept: "application/json" } : { "Content-Type": "application/json", Accept: "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
    throw new ApiError(res.status, errBody.error, errBody.message);
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}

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
  registerVolunteer: (input: VolunteerRegistrationInput) =>
    postJson<{ volunteer: VolunteerRegistration }>("/api/volunteers/register", input),
  listVolunteers: async (fairId: string): Promise<VolunteerRoster> => {
    const res = await fetch(`/api/volunteers/${encodeURIComponent(fairId)}`);
    if (!res.ok) throw new ApiError(res.status);
    return res.json() as Promise<VolunteerRoster>;
  },
  /** Démo : remet à zéro inscriptions et places (stockage en mémoire de l'API). */
  resetVolunteersDemo: async (): Promise<void> => {
    const res = await fetch("/api/volunteers/demo/reset", { method: "POST" });
    if (!res.ok) throw new ApiError(res.status);
  },
  /** Planning organisateur : postes, places et prénoms des inscrits. */
  volunteerPlanning: async (fairId: string): Promise<VolunteerPlanning> => {
    const res = await fetch(`/api/volunteers/planning/${encodeURIComponent(fairId)}`);
    if (!res.ok) throw new ApiError(res.status);
    return res.json() as Promise<VolunteerPlanning>;
  },
  // ---------- Comptes (espace pro) ----------
  login: (input: LoginInput) => send<{ account: Account }>("POST", "/api/auth/login", input),
  signupArtisan: (input: ArtisanSignupInput) => send<{ account: Account }>("POST", "/api/auth/signup", input),
  logout: (endpoint?: string) => send<void>("POST", "/api/auth/logout", endpoint ? { endpoint } : undefined),
  /** Compte de la session, null si personne n'est connecté. Erreur réseau : lève (hors ligne). */
  me: async (): Promise<Account | null> => {
    try { return (await send<{ account: Account }>("GET", "/api/auth/me")).account; }
    catch (e) { if (e instanceof ApiError && e.status === 401) return null; throw e; }
  },
  // Admin
  artisans: () => send<{ artisans: Account[] }>("GET", "/api/admin/artisans"),
  setArtisanStatus: (id: string, status: "active" | "suspended", expectedStatus: "active" | "suspended") =>
    send<{ account: Account }>("PATCH", `/api/admin/artisans/${encodeURIComponent(id)}`, { status, expectedStatus }),
  decideArtisan: (id: string, status: "active" | "rejected") =>
    send<{ account: Account }>("POST", `/api/admin/artisans/${encodeURIComponent(id)}/decision`, { status }),
  pushConfig: () => send<{ publicKey: string | null }>("GET", "/api/admin/push/config"),
  savePushSubscription: (input: { endpoint: string; keys: { p256dh: string; auth: string }; lang: Lang }) =>
    send<void>("PUT", "/api/admin/push/subscription", input),
  removePushSubscription: (endpoint: string) => send<void>("DELETE", "/api/admin/push/subscription", { endpoint }),
  forms: () => send<{ forms: ArtisanFormWithResponses[] }>("GET", "/api/admin/forms"),
  createForm: (input: CreateFormInput) => send<{ form: ArtisanFormWithResponses; delivery: FormEmailDelivery }>("POST", "/api/admin/forms", input),
  // Artisan
  inbox: () => send<{ forms: ArtisanInboxItem[] }>("GET", "/api/artisan/forms"),
  answerForm: (formId: string, answers: Record<string, string>) =>
    send<{ response: FormResponse }>("PUT", `/api/artisan/forms/${encodeURIComponent(formId)}/response`, { answers }),

  /** Plan partagé de la foire (null : le serveur n'en a pas, on garde le plan de départ). */
  fairPlan: async (demo: string): Promise<{ data: unknown; updatedAt: string } | null> => {
    try { return await send<{ data: unknown; updatedAt: string }>("GET", `/api/fairs/${encodeURIComponent(demo)}/plan`); }
    catch (e) { if (e instanceof ApiError && e.status === 404) return null; throw e; }
  },
  putFairPlan: (demo: string, data: unknown) => send<{ updatedAt: string }>("PUT", `/api/fairs/${encodeURIComponent(demo)}/plan`, { data }),
  resetFairPlan: (demo: string) => send<void>("DELETE", `/api/fairs/${encodeURIComponent(demo)}/plan`),
  /** Visuel de communication (PNG + légende), réservé à l'organisateur. */
  visual: (demo: string, input: VisualRequest) => send<VisualResult>("POST", `/api/fairs/${encodeURIComponent(demo)}/visuals`, input),
};

export interface VisualRequest {
  format: "carre" | "story";
  lang: Lang;
  highlights?: string[];
  target: "benevole" | "public";
}

export interface VisualResult {
  format: "carre" | "story";
  lang: Lang;
  width: number;
  height: number;
  /** PNG en data URI. */
  image: string;
  link: string;
  caption: string;
  /** « repli » : la légende vient du modèle fixe (aucune IA disponible). */
  captionSource: "mistral" | "claude" | "repli";
  relecture_humaine_requise: boolean;
  highlights: string[];
  timings: { imageMs: number; totalMs: number };
}
