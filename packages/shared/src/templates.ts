/**
 * Modèles de foire : catégories de stands, zones utiles et langues par défaut.
 * L'organisateur part d'un modèle puis l'adapte (ajout, renommage, couleurs).
 * C'est le point d'ouverture vers d'autres contextes demandé par le cahier des charges
 * (sagre italiennes, marchés de Noël, county fairs…), sans alourdir le prototype corse.
 *
 * Les libellés corses (co) sont à faire relire par un locuteur avant la démo.
 */
import type { CategoryDef, Lang, Labels, ZoneType } from "./geo";

export interface FairTemplate {
  id: string;
  labels: Labels;
  languages: Lang[];
  categories: CategoryDef[];
  zoneTypes: ZoneType[];
  /** Rayon de recherche de l'offre locale : plus grand en zone rurale peu dense. */
  poiRadiusM: number;
}

const LOGISTIQUE: ZoneType[] = ["accueil", "parking", "securite", "secours", "toilettes", "installation"];

/** Basé sur les codes d'activité réels d'une foire rurale FFRAAC (Festa di u Legnu è di a Furesta). */
export const FOIRE_RURALE_CORSE: FairTemplate = {
  id: "foire-rurale-corse",
  labels: { fr: "Foire rurale corse (FFRAAC)", en: "Corsican rural fair", co: "Fiera rurale corsa" },
  languages: ["fr", "co", "en"],
  poiRadiusM: 10_000,
  zoneTypes: ["cuisine", "bar", "concerts", ...LOGISTIQUE],
  categories: [
    { key: "alimentaire", icon: "cheese", color: "#7D5A10", labels: { fr: "Produits du terroir", en: "Local food", co: "Prudutti di u locu" } },
    { key: "artisanat-bois", icon: "tree", color: "#4A5A23", labels: { fr: "Artisanat du bois", en: "Woodcraft", co: "Artigianatu di u legnu" } },
    { key: "artisanat", icon: "palette", color: "#6B3E1F", labels: { fr: "Artisanat d'art", en: "Arts & crafts", co: "Artigianatu d'arte" } },
    { key: "cosmetique", icon: "flower", color: "#6B3E1F", labels: { fr: "Savons et cosmétiques", en: "Soaps & cosmetics", co: "Saponi è cusmetichi" } },
    { key: "culture", icon: "book", color: "#1F4E6B", labels: { fr: "Culture et livres", en: "Culture & books", co: "Cultura è libri" } },
    { key: "filiere-bois", icon: "saw", color: "#4A5A23", labels: { fr: "Professionnels du bois", en: "Timber trade", co: "Prufessiunali di u legnu" } },
    { key: "institution", icon: "landmark", color: "#4B5560", labels: { fr: "Institutions et associations", en: "Institutions", co: "Istituzioni è associ" } },
    { key: "animation", icon: "sparkles", color: "#A63D1E", labels: { fr: "Animations", en: "Activities", co: "Animazioni" } },
    { key: "restauration", icon: "utensils", color: "#7D5A10", labels: { fr: "Restauration et buvette", en: "Food & drinks", co: "Manghjà è bè" } },
  ],
};

export const MARCHE_DE_NOEL: FairTemplate = {
  id: "marche-de-noel",
  labels: { fr: "Marché de Noël", en: "Christmas market" },
  languages: ["fr", "en"],
  poiRadiusM: 3_000,
  zoneTypes: ["bar", "concerts", ...LOGISTIQUE],
  categories: [
    { key: "gastronomie", icon: "cookie", color: "#7D5A10", labels: { fr: "Gastronomie", en: "Food" } },
    { key: "vin-chaud", icon: "cup", color: "#A63D1E", labels: { fr: "Vin chaud et boissons", en: "Mulled wine & drinks" } },
    { key: "decorations", icon: "star", color: "#4A5A23", labels: { fr: "Décorations", en: "Decorations" } },
    { key: "artisanat", icon: "palette", color: "#6B3E1F", labels: { fr: "Artisanat", en: "Crafts" } },
    { key: "animation", icon: "sparkles", color: "#1F4E6B", labels: { fr: "Animations", en: "Activities" } },
  ],
};

export const SAGRA: FairTemplate = {
  id: "sagra",
  labels: { fr: "Sagra (Italie)", en: "Sagra (Italian food festival)", co: "Sagra (Italia)" },
  languages: ["fr", "en", "co"],
  poiRadiusM: 8_000,
  zoneTypes: ["cuisine", "bar", "concerts", ...LOGISTIQUE],
  categories: [
    { key: "piatti-tipici", icon: "utensils", color: "#A63D1E", labels: { fr: "Plats typiques", en: "Typical dishes", co: "Piatti tipichi" } },
    { key: "vini", icon: "wine", color: "#6B3E1F", labels: { fr: "Vins", en: "Wines", co: "Vini" } },
    { key: "prodotti", icon: "cheese", color: "#7D5A10", labels: { fr: "Produits locaux", en: "Local produce", co: "Prudutti lucali" } },
    { key: "musica", icon: "music", color: "#1F4E6B", labels: { fr: "Musique et danse", en: "Music & dance", co: "Musica è ballu" } },
    { key: "artigianato", icon: "palette", color: "#4A5A23", labels: { fr: "Artisanat", en: "Crafts", co: "Artigianatu" } },
  ],
};

export const COUNTY_FAIR: FairTemplate = {
  id: "county-fair",
  labels: { fr: "County fair (monde anglo-saxon)", en: "County fair / agricultural show" },
  languages: ["en", "fr"],
  poiRadiusM: 20_000,
  zoneTypes: ["cuisine", "concerts", ...LOGISTIQUE],
  categories: [
    { key: "livestock", icon: "cow", color: "#6B3E1F", labels: { fr: "Concours d'élevage", en: "Livestock show" } },
    { key: "produce", icon: "carrot", color: "#4A5A23", labels: { fr: "Concours de produits", en: "Produce contest" } },
    { key: "crafts", icon: "palette", color: "#4B5560", labels: { fr: "Artisanat", en: "Crafts" } },
    { key: "food", icon: "utensils", color: "#7D5A10", labels: { fr: "Restauration", en: "Food stalls" } },
    { key: "rides", icon: "ferris-wheel", color: "#A63D1E", labels: { fr: "Manèges", en: "Rides" } },
  ],
};

export const FAIR_TEMPLATES: FairTemplate[] = [FOIRE_RURALE_CORSE, MARCHE_DE_NOEL, SAGRA, COUNTY_FAIR];
export const DEFAULT_TEMPLATE = FOIRE_RURALE_CORSE;

export function getTemplate(id: string): FairTemplate | undefined {
  return FAIR_TEMPLATES.find((t) => t.id === id);
}
