/**
 * Accès et sécurité autour de la foire (piste bonus « logistique ») depuis OpenStreetMap :
 * parkings, arrêts de bus, gares, toilettes, défibrillateurs, fontaines, pharmacies, carburant.
 * En zone rurale ces données sont rares : leur absence est elle-même une information utile
 * pour l'organisateur (ex. aucun défibrillateur recensé → en prévoir un au poste de secours).
 */
import { ACCESS_KINDS, ACCESS_RADIUS_M, type AccessKind, type AccessPoint } from "@fierelink/shared";
import { haversineM } from "../../lib/geo";
import { runOverpass, type OverpassResponse } from "./osm";

/** Nombre maximum de points renvoyés par type (les plus proches). */
export const ACCESS_MAX_PER_KIND = 3;

const FILTERS: Record<AccessKind, string> = {
  parking: 'nwr[around]["amenity"="parking"]["access"!~"^(private|no|customers)$"]',
  bus_stop: 'node[around]["highway"="bus_stop"]',
  train_station: 'nwr[around]["railway"~"^(station|halt)$"]',
  toilets: 'nwr[around]["amenity"="toilets"]',
  defibrillator: 'node[around]["emergency"="defibrillator"]',
  drinking_water: 'node[around]["amenity"="drinking_water"]',
  pharmacy: 'nwr[around]["amenity"="pharmacy"]',
  fuel: 'nwr[around]["amenity"="fuel"]',
};

export function buildAccessQuery(lat: number, lng: number): string {
  const parts = ACCESS_KINDS.map((k) => FILTERS[k].replace("[around]", `(around:${ACCESS_RADIUS_M[k]},${lat},${lng})`) + ";");
  return `[out:json][timeout:25];\n(\n  ${parts.join("\n  ")}\n);\nout center tags;`;
}

export function accessKind(tags: Record<string, string>): AccessKind | null {
  if (tags.railway === "station" || tags.railway === "halt") return "train_station";
  if (tags.emergency === "defibrillator") return "defibrillator";
  if (tags.highway === "bus_stop") return "bus_stop";
  const a = tags.amenity;
  return a === "parking" || a === "toilets" || a === "drinking_water" || a === "pharmacy" || a === "fuel" ? a : null;
}

/** Garde, pour chaque type, les points les plus proches dans le rayon prévu. */
export function normalizeAccess(json: OverpassResponse, center: { lat: number; lng: number }): AccessPoint[] {
  const all: AccessPoint[] = [];
  for (const el of json.elements) {
    const tags = el.tags ?? {};
    const kind = accessKind(tags);
    const lat = el.lat ?? el.center?.lat;
    const lng = el.lon ?? el.center?.lon;
    if (!kind || lat === undefined || lng === undefined) continue;
    const distanceM = Math.round(haversineM(center, { lat, lng }));
    if (distanceM > ACCESS_RADIUS_M[kind]) continue;
    const capacity = Number.parseInt(tags.capacity ?? "", 10);
    all.push({
      id: `osm:${el.type}/${el.id}`, kind, name: tags.name?.trim() || null, lat, lng, distanceM,
      capacity: Number.isFinite(capacity) ? capacity : null,
    });
  }
  return ACCESS_KINDS.flatMap((k) =>
    all.filter((p) => p.kind === k).sort((a, b) => a.distanceM - b.distanceM).slice(0, ACCESS_MAX_PER_KIND),
  );
}

export async function fetchAccess(lat: number, lng: number): Promise<AccessPoint[]> {
  return normalizeAccess(await runOverpass(buildAccessQuery(lat, lng)), { lat, lng });
}
