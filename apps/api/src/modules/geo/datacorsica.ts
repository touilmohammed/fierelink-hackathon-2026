/**
 * Open data de la Collectivité de Corse (data.corsica, plateforme Data Fair).
 * Jeux utilisés (identifiants relevés le 10/12/2026, voir docs/datasets.md) :
 *  - hébergements collectifs classés (géolocalisés) → POI "hebergement"
 *  - agenda OpenAgenda Corse → événements autour de la foire
 *  - capacité d'hébergement touristique par commune → indice de fréquentation
 *  - noms des communes en corse et en français
 */
import type { LatLng, LocalEvent, Poi, TouristIndex } from "@fierelink/shared";
import { normalizeName } from "../../lib/geo";
import { fetchJson } from "../../lib/http";

export const DATACORSICA_URL = "https://data.corsica/data-fair/api/v1/datasets";
export const DATASETS = {
  lodging: "ghtwns803tm5tleerlhqnwdx",
  agenda: "vbaa25h7sfs56fvx4xvr6z8w",
  capacity: "qhxgomn6in90ikrjlii4z6ol",
  communes: "t3-solfdok9x84aomim45ce6",
} as const;

interface Lines<T> {
  total: number;
  results: T[];
}

function linesUrl(dataset: string, params: Record<string, string>): string {
  return `${DATACORSICA_URL}/${dataset}/lines?${new URLSearchParams(params)}`;
}

/** "41.627359, 9.293395" → { lat, lng } */
export function parseLatLng(s: string | null | undefined): { lat: number; lng: number } | null {
  const [lat, lng] = (s ?? "").split(",").map((x) => Number(x.trim()));
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
}

/** "HÔTEL LE VIZZAVONA" → "Hôtel Le Vizzavona" (les données sources sont en majuscules). */
export function titleCase(s: string): string {
  return s.toLowerCase().replace(/(^|[\s'’-])(\p{L})/gu, (_m, sep: string, c: string) => sep + c.toUpperCase());
}

const withScheme = (url: string | null | undefined) =>
  !url ? null : /^https?:\/\//i.test(url) ? url : `https://${url}`;

// ---------- Hébergements classés ----------

export interface LodgingRow {
  nom_commercial: string;
  typologie_etablissement?: string;
  classement?: string;
  adresse?: string;
  code_postal?: string;
  commune?: string;
  telephone?: string;
  site_internet?: string;
  coordonnees?: string;
}

export function normalizeLodging(rows: LodgingRow[]): Poi[] {
  return rows.flatMap((r) => {
    const pos = parseLatLng(r.coordonnees);
    if (!pos || !r.nom_commercial) return [];
    const address = [r.adresse, [r.code_postal, r.commune && titleCase(r.commune)].filter(Boolean).join(" ")]
      .filter(Boolean)
      .join(", ");
    return [{
      id: `datacorsica:${r.nom_commercial}:${r.coordonnees}`,
      source: "datacorsica" as const,
      externalId: `${r.nom_commercial}|${r.coordonnees}`,
      category: "hebergement" as const,
      name: titleCase(r.nom_commercial),
      ...pos,
      address: address || null,
      phone: r.telephone ?? null,
      website: withScheme(r.site_internet),
      partner: false,
    }];
  });
}

export async function fetchClassifiedLodging(lat: number, lng: number, radiusM: number): Promise<Poi[]> {
  const json = await fetchJson<Lines<LodgingRow>>(
    linesUrl(DATASETS.lodging, { geo_distance: `${lng},${lat},${Math.round(radiusM)}`, size: "100" }),
  );
  return normalizeLodging(json.results);
}

// ---------- Agenda ----------

export interface AgendaRow {
  uid: number;
  title_fr: string;
  firstdate_begin: string;
  lastdate_end: string;
  location_city?: string;
  location_coordinates?: string;
  canonicalurl?: string;
}

export function normalizeAgenda(rows: AgendaRow[]): LocalEvent[] {
  return rows.flatMap((r) => {
    const pos = parseLatLng(r.location_coordinates);
    if (!pos) return [];
    return [{
      id: `openagenda:${r.uid}`,
      title: r.title_fr,
      start: r.firstdate_begin,
      end: r.lastdate_end,
      city: r.location_city ?? null,
      ...pos,
      url: r.canonicalurl ?? null,
    }];
  });
}

/** Événements autour du point, non terminés à la date `from` (YYYY-MM-DD), triés par date. */
export async function fetchNearbyEvents(lat: number, lng: number, radiusM: number, from: string): Promise<LocalEvent[]> {
  const json = await fetchJson<Lines<AgendaRow>>(
    linesUrl(DATASETS.agenda, {
      geo_distance: `${lng},${lat},${Math.round(radiusM)}`,
      lastdate_end_gte: from,
      sort: "firstdate_begin",
      size: "20",
      select: "uid,title_fr,firstdate_begin,lastdate_end,location_city,location_coordinates,canonicalurl",
    }),
  );
  return normalizeAgenda(json.results);
}

// ---------- Indice touristique ----------

export interface CapacityRow {
  codgeo: string;
  libgeo: string;
  htch15: number; // chambres d'hôtel
  cpgeo15: number; // emplacements de camping de passage
  vv15: number; // villages vacances
  rt15: number; // résidences de tourisme
}

/**
 * Taux d'occupation moyen par mois (ordre de grandeur pour la Corse, saison très marquée).
 * Hypothèse simple et documentée : l'organisateur ajuste toujours la valeur proposée.
 */
export const MONTHLY_OCCUPANCY = [0.1, 0.1, 0.15, 0.3, 0.45, 0.65, 0.85, 0.95, 0.6, 0.35, 0.1, 0.1];

/** Lits touristiques : 2 par chambre, 3 par emplacement, ~60 par village vacances / résidence. */
export function touristBeds(r: CapacityRow): number {
  return r.htch15 * 2 + r.cpgeo15 * 3 + (r.vv15 + r.rt15) * 60;
}

export interface CommuneRow {
  code_officiel_commune_insee: string;
  nom_francais: string;
  nom_corse?: string;
}

/**
 * Agrège les lits touristiques de toutes les communes du rayon.
 * Les visiteurs d'une foire de village logent rarement dans le village lui-même :
 * Vezzani compte 0 lit recensé, mais 30 communes à moins de 15 km.
 */
export function aggregateTouristIndex(
  center: LatLng, radiusM: number, month: number, communes: CommuneRow[], capacities: CapacityRow[],
): TouristIndex {
  const byInsee = new Map(capacities.map((c) => [c.codgeo, c]));
  // Le jeu des noms de communes liste aussi des hameaux sous le code INSEE de leur commune
  // (ex. Tattone et Vivario, 2B354) : une ligne par code INSEE, sinon les lits sont comptés deux fois.
  const byCode = Map.groupBy(communes, (c) => c.code_officiel_commune_insee);
  const list = [...byCode]
    .map(([insee, rows]) => {
      const cap = byInsee.get(insee);
      const main = rows.find((r) => cap && normalizeName(r.nom_francais) === normalizeName(cap.libgeo)) ?? rows[0];
      return { insee, nameFr: main.nom_francais, nameCo: main.nom_corse ?? null, beds: cap ? touristBeds(cap) : 0 };
    })
    .sort((a, b) => b.beds - a.beds);
  const beds = list.reduce((sum, c) => sum + c.beds, 0);
  const occupancy = MONTHLY_OCCUPANCY[month - 1];
  return {
    center: { lat: center.lat, lng: center.lng },
    radiusM,
    month,
    occupancy,
    touristBeds: beds,
    potentialTourists: Math.round(beds * occupancy),
    communes: list,
    source: "data.corsica : capacité d'hébergement touristique des communes (INSEE 2015)",
  };
}

export async function fetchTouristIndex(center: LatLng, radiusM: number, month: number): Promise<TouristIndex> {
  const communes = await fetchJson<Lines<CommuneRow>>(
    linesUrl(DATASETS.communes, {
      geo_distance: `${center.lng},${center.lat},${Math.round(radiusM)}`,
      size: "200",
      select: "code_officiel_commune_insee,nom_francais,nom_corse",
    }),
  );
  const codes = communes.results.map((c) => `"${c.code_officiel_commune_insee}"`);
  const capacities = codes.length
    ? await fetchJson<Lines<CapacityRow>>(
        linesUrl(DATASETS.capacity, { qs: `codgeo:(${codes.join(" OR ")})`, size: String(codes.length) }),
      )
    : { total: 0, results: [] };
  return aggregateTouristIndex(center, radiusM, month, communes.results, capacities.results);
}
