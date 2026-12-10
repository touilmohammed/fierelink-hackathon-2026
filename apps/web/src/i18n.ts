/**
 * Textes de l'interface carte (M3). Provisoire : à fusionner dans l'i18n globale du bloc D.
 * Les textes corses (co) sont à faire relire par un locuteur avant la démo.
 */
import type { Lang, PoiCategory, ZoneType } from "@fierelink/shared";

const fr = {
  plan: "Plan", around: "Autour", weather: "Météo", all: "Tout",
  offline: "Hors ligne : vous consultez la dernière version enregistrée.",
  slot: "Emplacement", demonstration: "Démonstration", call: "Appeler", directions: "Itinéraire", website: "Site web",
  loading: "Chargement…", unavailable: "Informations indisponibles pour le moment.",
  forecast: "Prévisions", climate: "Pas encore de prévision : voici le temps aux mêmes dates l'an dernier.",
  close: "Fermer", partner: "Partenaire", showOnMap: "Voir sur la carte", nearby: "Bonnes adresses autour de la foire",
  stands: "stands", rules: "Bon à savoir", measured: "relevé",
};
type Dict = typeof fr;

const en: Dict = {
  plan: "Map", around: "Nearby", weather: "Weather", all: "All",
  offline: "Offline: you are viewing the last saved version.",
  slot: "Pitch", demonstration: "Demonstration", call: "Call", directions: "Directions", website: "Website",
  loading: "Loading…", unavailable: "Information unavailable right now.",
  forecast: "Forecast", climate: "No forecast yet: here is the weather on the same dates last year.",
  close: "Close", partner: "Partner", showOnMap: "Show on map", nearby: "Good places around the fair",
  stands: "stands", rules: "Good to know", measured: "recorded",
};

const co: Dict = {
  plan: "Pianu", around: "Intornu", weather: "Tempu", all: "Tuttu",
  offline: "Senza reta : fighjate l'ultima versione arregistrata.",
  slot: "Piazza", demonstration: "Dimustrazione", call: "Chjamà", directions: "Itinerariu", website: "Situ web",
  loading: "Caricamentu…", unavailable: "Infurmazioni micca dispunibule per avà.",
  forecast: "Privisioni", climate: "Ancu nisuna privisione : eccu u tempu à e listesse date l'annu scorsu.",
  close: "Chjode", partner: "Partenariu", showOnMap: "Vede nant'à a carta", nearby: "Bone indirizze intornu à a fiera",
  stands: "banchi", rules: "Bonu à sapè", measured: "rilevatu",
};

export const STRINGS: Record<Lang, Dict> = { fr, en, co };

export const POI_LABELS: Record<PoiCategory, Record<Lang, string>> = {
  hebergement: { fr: "Hébergement", en: "Accommodation", co: "Alloghju" },
  restauration: { fr: "Restauration", en: "Food & drinks", co: "Manghjà" },
  activite: { fr: "À voir, à faire", en: "Things to do", co: "Da vede, da fà" },
  producteur: { fr: "Producteurs", en: "Producers", co: "Pruduttori" },
  service: { fr: "Services", en: "Services", co: "Servizii" },
};

export const ZONE_LABELS: Record<ZoneType, Record<Lang, string>> = {
  cuisine: { fr: "Cuisine", en: "Kitchen", co: "Cucina" },
  bar: { fr: "Buvette", en: "Bar", co: "Bar" },
  concerts: { fr: "Concerts", en: "Concerts", co: "Cuncerti" },
  accueil: { fr: "Accueil", en: "Welcome desk", co: "Accolta" },
  parking: { fr: "Parking", en: "Parking", co: "Parcheghju" },
  securite: { fr: "Sécurité", en: "Safety", co: "Sicurità" },
  secours: { fr: "Secours", en: "First aid", co: "Succorsu" },
  toilettes: { fr: "Toilettes", en: "Toilets", co: "Toilette" },
  installation: { fr: "Installation", en: "Set-up area", co: "Stallazione" },
};
