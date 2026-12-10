/**
 * Petit client HTTP pour les APIs externes : timeout, User-Agent générique
 * (exigé par Nominatim et Overpass), erreur typée.
 */
export const USER_AGENT = "FiereLink-prototype/0.1 (hackathon)";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

interface FetchOptions {
  method?: "GET" | "POST";
  body?: string | URLSearchParams;
  headers?: Record<string, string>;
  timeoutMs?: number;
}

export async function fetchJson<T>(url: string, opts: FetchOptions = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: opts.method ?? "GET",
      body: opts.body,
      headers: { "User-Agent": USER_AGENT, Accept: "application/json", ...opts.headers },
      signal: AbortSignal.timeout(opts.timeoutMs ?? 10_000),
    });
  } catch (e) {
    // Pas de réseau, DNS, connexion refusée, timeout : erreur "amont" (502), pas une erreur interne.
    throw new HttpError(0, `${(e as Error).name === "TimeoutError" ? "Timeout" : "Réseau indisponible"} vers ${new URL(url).host}`);
  }
  if (!res.ok) throw new HttpError(res.status, `HTTP ${res.status} sur ${new URL(url).host}`);
  try {
    return (await res.json()) as T;
  } catch {
    // Certaines instances (ex. miroirs Overpass) répondent 200 avec une page d'erreur HTML/XML.
    throw new HttpError(res.status, `Réponse non JSON de ${new URL(url).host}`);
  }
}
