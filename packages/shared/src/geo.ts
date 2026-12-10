/**
 * Types et schémas partagés du module M3 (carte, stands, zones, offre locale, météo).
 * Utilisés par le front (affichage) et l'API (validation des entrées avec zod).
 */
import { z } from "zod";

const lat = z.number().min(-90).max(90);
const lng = z.number().min(-180).max(180);

// ---------- Offre locale (points d'intérêt autour de la foire) ----------

export const POI_CATEGORIES = ["hebergement", "restauration", "activite", "producteur", "service"] as const;
export const PoiCategory = z.enum(POI_CATEGORIES);
export type PoiCategory = z.infer<typeof PoiCategory>;

/** Ordre = priorité en cas de doublon (la saisie locale l'emporte sur l'open data). */
export const POI_SOURCES = ["manual", "datatourisme", "datacorsica", "osm"] as const;
export const PoiSource = z.enum(POI_SOURCES);
export type PoiSource = z.infer<typeof PoiSource>;

export const PoiSchema = z.object({
  id: z.string(),
  source: PoiSource,
  externalId: z.string().nullable(),
  category: PoiCategory,
  name: z.string().min(1).max(200),
  lat,
  lng,
  address: z.string().nullable(),
  phone: z.string().nullable(),
  website: z.string().nullable(),
});
export type Poi = z.infer<typeof PoiSchema>;

/** Saisie manuelle d'un POI par l'organisateur (producteur, partenaire…). */
export const PoiInputSchema = PoiSchema.omit({ id: true, source: true, externalId: true });
export type PoiInput = z.infer<typeof PoiInputSchema>;

// ---------- Stands ----------

export const STAND_CATEGORIES = ["produits", "restauration", "animation", "services"] as const;
export const StandCategory = z.enum(STAND_CATEGORIES);
export type StandCategory = z.infer<typeof StandCategory>;

export const StandInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  category: StandCategory,
  lat,
  lng,
  exhibitor: z.string().trim().max(120).nullable().default(null),
  description: z.string().trim().max(1000).nullable().default(null),
});
export type StandInput = z.infer<typeof StandInputSchema>;
export type Stand = StandInput & { id: string; fairId: string };

// ---------- Zones (cuisine, bar, concerts, logistique…) ----------

export const ZONE_TYPES = [
  "cuisine", "bar", "concerts", "accueil", "parking", "securite", "secours", "toilettes",
] as const;
export const ZoneType = z.enum(ZONE_TYPES);
export type ZoneType = z.infer<typeof ZoneType>;

/**
 * Formes volontairement simples (cercle ou rectangle) : pas de polygone libre,
 * trop difficile à dessiner pour un organisateur en mode simplifié.
 */
export const ZoneShapeSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("circle"), lat, lng, radiusM: z.number().positive().max(2000) }),
  z.object({ kind: z.literal("rect"), south: lat, west: lng, north: lat, east: lng }),
]);
export type ZoneShape = z.infer<typeof ZoneShapeSchema>;

export const ZoneInputSchema = z.object({
  type: ZoneType,
  label: z.string().trim().max(120).nullable().default(null),
  shape: ZoneShapeSchema,
});
export type ZoneInput = z.infer<typeof ZoneInputSchema>;
export type Zone = ZoneInput & { id: string; fairId: string };

/** Réponse de GET /api/fairs/:id/map */
export interface FairMap {
  center: { lat: number; lng: number };
  stands: Stand[];
  zones: Zone[];
}

// ---------- Géocodage ----------

export interface GeocodeResult {
  label: string;
  lat: number;
  lng: number;
  citycode: string | null;
  source: "ban" | "nominatim";
}

// ---------- Météo ----------

/** forecast = prévision réelle (≤ 16 jours) ; climate = mêmes dates l'an dernier (repère indicatif). */
export type WeatherKind = "forecast" | "climate";

export interface WeatherDay {
  date: string; // YYYY-MM-DD
  weatherCode: number | null; // code WMO
  tMax: number | null;
  tMin: number | null;
  precipProbability: number | null; // % (forecast uniquement)
  precipMm: number | null; // mm (climate uniquement)
}

export interface FairWeather {
  kind: WeatherKind;
  days: WeatherDay[];
}

// ---------- data.corsica : agenda et indice touristique ----------

/** Événement à proximité de la foire (agenda OpenAgenda Corse, via data.corsica). */
export interface LocalEvent {
  id: string;
  title: string;
  start: string; // ISO
  end: string; // ISO
  city: string | null;
  lat: number;
  lng: number;
  url: string | null;
}

/**
 * Indice touristique d'une commune : aide l'organisateur à estimer la fréquentation
 * (il ajoute ces touristes potentiels à son estimation locale, puis ajuste).
 */
export interface TouristIndex {
  insee: string;
  nameFr: string;
  nameCo: string | null;
  touristBeds: number;
  month: number; // 1..12
  occupancy: number; // taux d'occupation saisonnier appliqué (0..1)
  potentialTourists: number; // touristes présents en moyenne dans la commune ce mois-ci
  source: string;
}
