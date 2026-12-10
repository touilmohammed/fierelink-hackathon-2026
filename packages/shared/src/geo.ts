/**
 * Types et schémas partagés du module M3 (sites, plan, stands, zones, offre locale, météo).
 * Utilisés par le front (affichage) et l'API (validation des entrées avec zod).
 * Rien n'est propre à la Corse ici : les catégories viennent du modèle de foire (templates.ts).
 */
import { z } from "zod";

const lat = z.number().min(-90).max(90);
const lng = z.number().min(-180).max(180);
export const LatLngSchema = z.object({ lat, lng });
export type LatLng = z.infer<typeof LatLngSchema>;

/** Clé technique d'une catégorie (ex. "artisanat-bois"). */
export const CategoryKey = z.string().regex(/^[a-z0-9-]{2,40}$/);

// ---------- Langues ----------

export const LANGS = ["fr", "co", "en", "it"] as const;
export type Lang = (typeof LANGS)[number];

/** Libellés traduits. Le corse est optionnel (modèles hors Corse) : repli sur le français. */
export const LabelsSchema = z.object({ fr: z.string().min(1), en: z.string().min(1), co: z.string().min(1).optional() });
export type Labels = z.infer<typeof LabelsSchema>;

export function label(l: Labels, lang: Lang): string {
  return (lang === "co" ? l.co : lang === "en" ? l.en : l.fr) ?? l.fr;
}

// ---------- Catégories de stands (paramétrables par foire) ----------

export const CategoryDefSchema = z.object({
  key: CategoryKey,
  labels: LabelsSchema,
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  icon: z.string().min(1).max(40), // nom d'icône côté front
});
export type CategoryDef = z.infer<typeof CategoryDefSchema>;

// ---------- Sites (une foire peut avoir plusieurs lieux) ----------

export const FairSiteInputSchema = z.object({
  name: z.string().trim().min(1).max(80),
  lat,
  lng,
  zoom: z.number().int().min(10).max(20).default(17),
  /** Site en forêt ou en lisière : active les rappels « risque incendie » (Corse, été). */
  forest: z.boolean().default(false),
});
export type FairSiteInput = z.infer<typeof FairSiteInputSchema>;
export type FairSite = FairSiteInput & { id: string; fairId: string };

// ---------- Stands ----------

export const ELECTRICITY = ["none", "220v", "380v"] as const;
export const BARNUM = ["none", "own", "needed"] as const; // pas de barnum / le sien / à prêter

export const StandInputSchema = z.object({
  siteId: z.string().uuid(),
  /** Emplacement(s) du plan papier, ex. "35" ou "60/61/62" pour un stand sur 3 emplacements. */
  slot: z.string().trim().max(20).nullable().default(null),
  name: z.string().trim().min(1).max(120),
  category: CategoryKey, // doit exister dans les catégories de la foire (vérifié côté serveur)
  lat,
  lng,
  exhibitor: z.string().trim().max(120).nullable().default(null),
  description: z.string().trim().max(1000).nullable().default(null),
  linearMeters: z.number().positive().max(100).nullable().default(null),
  electricity: z.enum(ELECTRICITY).default("none"),
  powerW: z.number().int().positive().max(100_000).nullable().default(null),
  barnum: z.enum(BARNUM).default("none"),
  /** Démonstration prévue (ex. "sciage à la gruminette") ; null = vente seule. */
  demonstration: z.string().trim().max(300).nullable().default(null),
});
export type StandInput = z.infer<typeof StandInputSchema>;
export type Stand = StandInput & { id: string; fairId: string };

// ---------- Zones (cuisine, bar, concerts, logistique…) ----------

export const ZONE_TYPES = [
  "cuisine", "bar", "concerts", "accueil", "parking", "securite", "secours", "toilettes", "installation",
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
  siteId: z.string().uuid(),
  type: ZoneType,
  label: z.string().trim().max(120).nullable().default(null),
  shape: ZoneShapeSchema,
});
export type ZoneInput = z.infer<typeof ZoneInputSchema>;
export type Zone = ZoneInput & { id: string; fairId: string };

// ---------- Photo du plan papier calée sur la carte ----------

/**
 * L'organisateur photographie son plan papier et le cale sur la carte avec 3 coins
 * (haut-gauche, haut-droit, bas-gauche) : cela gère aussi la rotation de la photo.
 */
export const PlanOverlayInputSchema = z.object({
  siteId: z.string().uuid(),
  imagePath: z.string().min(1).max(300), // chemin dans le bucket Supabase "plans"
  topLeft: LatLngSchema,
  topRight: LatLngSchema,
  bottomLeft: LatLngSchema,
  opacity: z.number().min(0).max(1).default(0.6),
});
export type PlanOverlayInput = z.infer<typeof PlanOverlayInputSchema>;
export type PlanOverlay = PlanOverlayInput & { id: string; fairId: string; imageUrl: string };

/** Réponse de GET /api/fairs/:id/map */
export interface FairMap {
  sites: FairSite[];
  categories: CategoryDef[];
  stands: Stand[];
  zones: Zone[];
  overlays: PlanOverlay[];
}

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
  /** Partenaire / sponsor de la foire : mis en avant sur la carte et dans les messages. */
  partner: z.boolean(),
});
export type Poi = z.infer<typeof PoiSchema>;

/** Saisie manuelle d'un POI par l'organisateur (producteur, partenaire, sponsor…). */
export const PoiInputSchema = PoiSchema.omit({ id: true, source: true, externalId: true }).extend({
  partner: z.boolean().default(false),
});
export type PoiInput = z.infer<typeof PoiInputSchema>;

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
  windGustMax: number | null; // rafales max, km/h
  humidityMin: number | null; // humidité relative minimale, %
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
 * Indice touristique autour de la foire (toutes les communes dans le rayon) :
 * aide l'organisateur à estimer la fréquentation, qu'il ajuste ensuite.
 */
export interface TouristIndex {
  center: LatLng;
  radiusM: number;
  month: number; // 1..12
  occupancy: number; // taux d'occupation saisonnier appliqué (0..1)
  touristBeds: number;
  potentialTourists: number; // touristes présents en moyenne dans la zone ce mois-ci
  communes: { insee: string; nameFr: string; nameCo: string | null; beds: number }[];
  source: string;
}

// ---------- Accès et sécurité (piste bonus « logistique ») ----------

export const ACCESS_KINDS = [
  "parking", "bus_stop", "train_station", "toilets", "defibrillator", "drinking_water", "pharmacy", "fuel",
] as const;
export type AccessKind = (typeof ACCESS_KINDS)[number];

/** Rayon de recherche par type : on cherche plus loin ce qui est rare en zone rurale. */
export const ACCESS_RADIUS_M: Record<AccessKind, number> = {
  parking: 3000, bus_stop: 3000, train_station: 15000, toilets: 2000,
  defibrillator: 6000, drinking_water: 3000, pharmacy: 15000, fuel: 15000,
};

export interface AccessPoint {
  id: string;
  kind: AccessKind;
  name: string | null;
  lat: number;
  lng: number;
  distanceM: number;
  capacity: number | null; // places de parking
}
