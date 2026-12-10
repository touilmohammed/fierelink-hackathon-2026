/**
 * Offre locale depuis OpenStreetMap via l'API Overpass.
 * Hébergements, restauration et activités autour de la foire.
 */
import type { Poi, PoiCategory } from "@fierelink/shared";
import { fetchJson } from "../../lib/http";

/**
 * Instances Overpass essayées dans l'ordre : le serveur principal est souvent saturé
 * (502, timeouts) et certains miroirs répondent en HTML d'erreur au lieu de JSON.
 */
export const OVERPASS_URLS = [
  "https://overpass-api.de/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];

const HEBERGEMENT = ["hotel", "guest_house", "camp_site", "chalet", "apartment", "hostel", "motel", "caravan_site"];
const RESTAURATION = ["restaurant", "cafe", "bar", "fast_food", "pub", "ice_cream"];
const ACTIVITE = ["museum", "viewpoint", "attraction", "artwork", "gallery", "information"];

export function buildOverpassQuery(lat: number, lng: number, radiusM: number): string {
  const around = `around:${Math.round(radiusM)},${lat},${lng}`;
  return `[out:json][timeout:25];
(
  nwr(${around})["tourism"~"^(${HEBERGEMENT.join("|")})$"];
  nwr(${around})["amenity"~"^(${RESTAURATION.join("|")})$"];
  nwr(${around})["tourism"~"^(${ACTIVITE.filter((t) => t !== "information").join("|")})$"];
  nwr(${around})["shop"~"^(farm|cheese|wine|deli)$"];
);
out center tags;`;
}

/** Associe les tags OSM à une catégorie FiereLink (null = ignoré). */
export function categorizeOsmTags(tags: Record<string, string>): PoiCategory | null {
  if (tags.tourism && HEBERGEMENT.includes(tags.tourism)) return "hebergement";
  if (tags.amenity && RESTAURATION.includes(tags.amenity)) return "restauration";
  if (tags.shop && ["farm", "cheese", "wine", "deli"].includes(tags.shop)) return "producteur";
  if (tags.tourism && ACTIVITE.includes(tags.tourism)) return "activite";
  return null;
}

export interface OverpassElement {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

export interface OverpassResponse {
  elements: OverpassElement[];
}

function osmAddress(t: Record<string, string>): string | null {
  const street = [t["addr:housenumber"], t["addr:street"]].filter(Boolean).join(" ");
  const city = [t["addr:postcode"], t["addr:city"]].filter(Boolean).join(" ");
  const full = [street, city].filter(Boolean).join(", ");
  return full || null;
}

/** Convertit une réponse Overpass en POI normalisés. Les lieux sans nom sont ignorés. */
export function normalizeOverpass(json: OverpassResponse): Poi[] {
  const pois: Poi[] = [];
  for (const el of json.elements) {
    const tags = el.tags ?? {};
    const name = tags.name?.trim();
    const lat = el.lat ?? el.center?.lat;
    const lng = el.lon ?? el.center?.lon;
    const category = categorizeOsmTags(tags);
    if (!name || lat === undefined || lng === undefined || !category) continue;
    pois.push({
      id: `osm:${el.type}/${el.id}`,
      source: "osm",
      externalId: `${el.type}/${el.id}`,
      category,
      name,
      lat,
      lng,
      address: osmAddress(tags),
      phone: tags.phone ?? tags["contact:phone"] ?? null,
      website: tags.website ?? tags["contact:website"] ?? null,
      partner: false,
    });
  }
  return pois;
}

/** Exécute une requête Overpass en essayant les instances l'une après l'autre. */
export async function runOverpass(query: string): Promise<OverpassResponse> {
  const body = new URLSearchParams({ data: query });
  let lastError: unknown;
  for (const url of OVERPASS_URLS) {
    try {
      const json = await fetchJson<OverpassResponse>(url, { method: "POST", body, timeoutMs: 20_000 });
      if (Array.isArray(json.elements)) return json;
    } catch (e) {
      lastError = e; // instance suivante
    }
  }
  throw lastError ?? new Error("Aucune instance Overpass disponible");
}

export async function fetchOsmPois(lat: number, lng: number, radiusM: number): Promise<Poi[]> {
  return normalizeOverpass(await runOverpass(buildOverpassQuery(lat, lng, radiusM)));
}
