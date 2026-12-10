/** Distance en mètres entre deux points (formule de haversine). */
export function haversineM(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** "Hôtel  L'Aiglon " → "hotel l aiglon" : comparaison de noms tolérante (accents, casse, ponctuation). */
export function normalizeName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * Emprise approximative de la Corse : sert à activer les sources régionales
 * (data.corsica). Ailleurs, seules les sources mondiales (OSM, Open-Meteo, Nominatim) répondent.
 */
export function isInCorsica(p: { lat: number; lng: number }): boolean {
  return p.lat >= 41.3 && p.lat <= 43.1 && p.lng >= 8.5 && p.lng <= 9.6;
}
