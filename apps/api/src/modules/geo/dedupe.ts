/**
 * Fusion des POI venant de plusieurs sources (OSM, DATAtourisme, data.corsica, saisie).
 * Deux POI sont des doublons s'ils ont le même nom normalisé et sont à moins de `thresholdM`
 * (150 m : OSM contient parfois le même gîte saisi deux fois à ~100 m, ex. "U Sortipiani").
 * On garde celui de la source la plus prioritaire (voir POI_SOURCES).
 */
import { POI_SOURCES, type Poi } from "@fierelink/shared";
import { haversineM, normalizeName } from "../../lib/geo";

export function dedupePois(pois: Poi[], thresholdM = 150): Poi[] {
  const rank = (p: Poi) => POI_SOURCES.indexOf(p.source);
  const sorted = [...pois].sort((a, b) => rank(a) - rank(b));
  const kept: Poi[] = [];
  for (const poi of sorted) {
    const key = normalizeName(poi.name);
    const dup = kept.some((k) => normalizeName(k.name) === key && haversineM(k, poi) < thresholdM);
    if (!dup) kept.push(poi);
  }
  return kept;
}

/** Trie par distance au centre de la foire (les plus proches d'abord). */
export function sortByDistance(pois: Poi[], center: { lat: number; lng: number }): Poi[] {
  return [...pois].sort((a, b) => haversineM(center, a) - haversineM(center, b));
}
