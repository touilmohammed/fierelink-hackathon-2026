import type { IconName } from "./components/Icon";
/** Petites fonctions pures de l'interface (testées dans lib.test.ts). */
import type { Lang, PoiCategory, ZoneType } from "@fierelink/shared";

/** Locale des dates et nombres (le corse suit le format français). */
export const localeOf = (lang: Lang): string => ({ fr: "fr-FR", co: "fr-FR", en: "en-GB", it: "it-IT" })[lang];

/** Heure affichée : 10h30 en français et en corse, 10:30 en anglais et en italien. */
export const hourOf = (hhmm: string, lang: Lang): string => (lang === "en" || lang === "it" ? hhmm : hhmm.replace(":", "h"));

/** Code météo WMO (Open-Meteo) → pictogramme et libellé. */
export function weatherInfo(code: number | null, lang: Lang): { icon: IconName; text: string } {
  const t = (fr: string, en: string, co: string, it: string) => ({ fr, en, co, it })[lang];
  if (code === null) return { icon: "unknown", text: "—" };
  if (code === 0) return { icon: "sun", text: t("Ensoleillé", "Sunny", "Sulana", "Soleggiato") };
  if (code <= 3) return { icon: "cloud", text: t("Éclaircies", "Partly cloudy", "Nuvulosu à parte", "Parzialmente nuvoloso") };
  if (code <= 48) return { icon: "fog", text: t("Brouillard", "Fog", "Nebbia", "Nebbia") };
  if (code <= 57) return { icon: "rain", text: t("Bruine", "Drizzle", "Stizzicaghja", "Pioviggine") };
  if (code <= 67 || (code >= 80 && code <= 82)) return { icon: "rain", text: t("Pluie", "Rain", "Acqua", "Pioggia") };
  if (code <= 77 || code === 85 || code === 86) return { icon: "snow", text: t("Neige", "Snow", "Neve", "Neve") };
  return { icon: "storm", text: t("Orage", "Storm", "Timpesta", "Temporale") };
}

/** 850 → "850 m", 2345 → "2,3 km" */
export function formatDistance(m: number, lang: Lang): string {
  if (m < 1000) return `${Math.round(m / 10) * 10} m`;
  return `${(m / 1000).toLocaleString(localeOf(lang), { maximumFractionDigits: 1 })} km`;
}

export function distanceM(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(toRad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(toRad(b.lng - a.lng) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** "60/61/62" → "60-62" pour tenir dans la pastille du plan. */
export function shortSlot(slot: string | null): string {
  if (!slot) return "";
  const parts = slot.split("/").map((s) => s.trim()).filter(Boolean);
  return parts.length > 1 ? `${parts[0]}-${parts[parts.length - 1]}` : parts[0];
}

/**
 * Couleurs de la carte : elles viennent des tokens (styles/tokens.css), jamais de valeurs en dur.
 * Les zones et points d'intérêt pointent vers --zone-* et --poi-*.
 */
export const POI_COLORS: Record<PoiCategory, string> = {
  hebergement: "var(--poi-hebergement)", restauration: "var(--poi-restauration)", activite: "var(--poi-activite)",
  producteur: "var(--poi-producteur)", service: "var(--poi-service)",
};

export const ZONE_COLORS: Record<ZoneType, string> = {
  cuisine: "var(--zone-cuisine)", bar: "var(--zone-bar)", concerts: "var(--zone-concerts)", accueil: "var(--zone-accueil)",
  parking: "var(--zone-parking)", securite: "var(--zone-securite)", secours: "var(--zone-secours)",
  toilettes: "var(--zone-toilettes)", installation: "var(--zone-installation)",
};

/** Valeur réelle d'une couleur « var(--x) » (les tracés SVG de Leaflet n'acceptent pas var()). */
export function resolveColor(value: string, fallback = "#4f4434"): string {
  const m = /^var\((--[\w-]+)\)$/.exec(value);
  if (!m) return value;
  if (typeof document === "undefined") return fallback;
  return getComputedStyle(document.documentElement).getPropertyValue(m[1]).trim() || fallback;
}

function rgbOf(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

let palette: { name: string; rgb: [number, number, number] }[] | null = null;
function categoryPalette() {
  if (palette || typeof document === "undefined") return palette ?? [];
  const style = getComputedStyle(document.documentElement);
  const list = [1, 2, 3, 4, 5, 6].flatMap((i) => {
    const rgb = rgbOf(style.getPropertyValue(`--cat-${i}`));
    return rgb ? [{ name: `--cat-${i}`, rgb }] : [];
  });
  if (list.length === 6) palette = list;
  return list;
}

/**
 * Couleur d'affichage d'une catégorie de stand : la plus proche des 6 couleurs de la palette
 * (les foires déjà enregistrées gardent leurs couleurs d'origine, l'affichage reste cohérent).
 */
export function categoryColor(hex: string | undefined): string {
  if (!hex) return "var(--cat-none)";
  const rgb = rgbOf(hex);
  const list = categoryPalette();
  if (!rgb || list.length === 0) return hex;
  let best = list[0];
  let bestDistance = Infinity;
  for (const entry of list) {
    const distance = entry.rgb.reduce((sum, v, i) => sum + (v - rgb[i]) ** 2, 0);
    if (distance < bestDistance) { best = entry; bestDistance = distance; }
  }
  return `var(${best.name})`;
}

/** Lien visiteur vers le plan d'un site (encodé dans le QR code de l'affiche). */
export function visitorUrl(base: string, siteId: string): string {
  const u = new URL(base);
  const demo = u.searchParams.get("demo"); // foire de démo choisie (?demo=sagra) : à garder
  u.search = "";
  if (demo) u.searchParams.set("demo", demo);
  u.searchParams.set("site", siteId);
  u.hash = "plan";
  return u.toString();
}

/** Site demandé dans l'URL (?site=…), s'il existe ; sinon le premier site. */
export function siteFromUrl(search: string, siteIds: string[]): string {
  const id = new URLSearchParams(search).get("site");
  return id && siteIds.includes(id) ? id : siteIds[0];
}

/**
 * Heure « courante » du programme. `?now=2027-07-10T11:00` la fixe pour la démo (le jury voit
 * « En ce moment » même en décembre) ; sinon, l'heure de l'appareil.
 */
export function demoNow(search: string, device: Date = new Date()): string {
  const forced = new URLSearchParams(search).get("now");
  if (forced && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(forced)) return forced;
  const p = (n: number) => String(n).padStart(2, "0");
  return `${device.getFullYear()}-${p(device.getMonth() + 1)}-${p(device.getDate())}T${p(device.getHours())}:${p(device.getMinutes())}`;
}

/**
 * Identifiant unique (UUID v4). crypto.randomUUID n'existe qu'en contexte sécurisé (HTTPS ou localhost) :
 * un téléphone qui ouvre l'application par l'adresse IP du PC en HTTP ne l'a pas.
 * getRandomValues, lui, est disponible partout.
 */
export function newId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40; // version 4
  b[8] = (b[8] & 0x3f) | 0x80; // variante RFC 4122
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
