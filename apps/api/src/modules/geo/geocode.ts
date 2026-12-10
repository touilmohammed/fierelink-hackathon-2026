/**
 * Géocodage : API Adresse (BAN, désormais servie par la Géoplateforme IGN) en priorité,
 * Nominatim en repli (lieux-dits, sites hors adresse postale, et tout lieu hors de France).
 * La BAN répond toujours quelque chose, même pour "Siena" ("Iena, Sartène", score 0.65) :
 * on n'accepte ses résultats qu'au-dessus d'un score de confiance.
 * Politique Nominatim : 1 requête/seconde max, User-Agent identifiable, appels serveur uniquement.
 */
import type { GeocodeResult } from "@fierelink/shared";
import { fetchJson } from "../../lib/http";

export const BAN_URL = "https://data.geopf.fr/geocodage/search";
export const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";

export const BAN_MIN_SCORE = 0.7;

interface BanResponse {
  features: { geometry: { coordinates: [number, number] }; properties: { label: string; citycode?: string; score?: number } }[];
}
type NominatimResponse = { display_name: string; lat: string; lon: string }[];

export function parseBan(json: BanResponse): GeocodeResult[] {
  return json.features.filter((f) => (f.properties.score ?? 1) >= BAN_MIN_SCORE).map((f) => ({
    label: f.properties.label,
    lng: f.geometry.coordinates[0],
    lat: f.geometry.coordinates[1],
    citycode: f.properties.citycode ?? null,
    source: "ban",
  }));
}

export function parseNominatim(json: NominatimResponse): GeocodeResult[] {
  return json.map((r) => ({
    label: r.display_name,
    lat: Number(r.lat),
    lng: Number(r.lon),
    citycode: null,
    source: "nominatim",
  }));
}

let lastNominatimCall = 0;
async function throttleNominatim(): Promise<void> {
  const wait = lastNominatimCall + 1100 - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastNominatimCall = Date.now();
}

export async function geocode(q: string, limit = 5): Promise<GeocodeResult[]> {
  try {
    const ban = parseBan(await fetchJson<BanResponse>(`${BAN_URL}?${new URLSearchParams({ q, limit: String(limit) })}`));
    if (ban.length > 0) return ban;
  } catch {
    // BAN indisponible : on tente Nominatim.
  }
  await throttleNominatim();
  const params = new URLSearchParams({ q, format: "jsonv2", limit: String(limit) });
  return parseNominatim(await fetchJson<NominatimResponse>(`${NOMINATIM_URL}?${params}`));
}
