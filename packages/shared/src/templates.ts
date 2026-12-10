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
    { key: "alimentaire", icon: "cheese", color: "#9C5B2E", labels: { fr: "Produits du terroir", en: "Local food", co: "Prudutti di u locu" } },
    { key: "artisanat-bois", icon: "tree", color: "#4E6B3A", labels: { fr: "Artisanat du bois", en: "Woodcraft", co: "Artigianatu di u legnu" } },
    { key: "artisanat", icon: "palette", color: "#8C6A28", labels: { fr: "Artisanat d'art", en: "Arts & crafts", co: "Artigianatu d'arte" } },
    { key: "cosmetique", icon: "flower", color: "#85506A", labels: { fr: "Savons et cosmétiques", en: "Soaps & cosmetics", co: "Saponi è cusmetichi" } },
    { key: "culture", icon: "book", color: "#36627A", labels: { fr: "Culture et livres", en: "Culture & books", co: "Cultura è libri" } },
    { key: "filiere-bois", icon: "saw", color: "#5E4632", labels: { fr: "Professionnels du bois", en: "Timber trade", co: "Prufessiunali di u legnu" } },
    { key: "institution", icon: "landmark", color: "#56606B", labels: { fr: "Institutions et associations", en: "Institutions", co: "Istituzioni è associ" } },
    { key: "animation", icon: "sparkles", color: "#A2443F", labels: { fr: "Animations", en: "Activities", co: "Animazioni" } },
    { key: "restauration", icon: "utensils", color: "#B5712F", labels: { fr: "Restauration et buvette", en: "Food & drinks", co: "Manghjà è bè" } },
  ],
};

export const MARCHE_DE_NOEL: FairTemplate = {
  id: "marche-de-noel",
  labels: { fr: "Marché de Noël", en: "Christmas market" },
  languages: ["fr", "en"],
  poiRadiusM: 3_000,
  zoneTypes: ["bar", "concerts", ...LOGISTIQUE],
  categories: [
    { key: "gastronomie", icon: "cookie", color: "#9E4540", labels: { fr: "Gastronomie", en: "Food" } },
    { key: "vin-chaud", icon: "cup", color: "#7A3A3A", labels: { fr: "Vin chaud et boissons", en: "Mulled wine & drinks" } },
    { key: "decorations", icon: "star", color: "#3F6A45", labels: { fr: "Décorations", en: "Decorations" } },
    { key: "artisanat", icon: "palette", color: "#8C6A28", labels: { fr: "Artisanat", en: "Crafts" } },
    { key: "animation", icon: "sparkles", color: "#3F5F86", labels: { fr: "Animations", en: "Activities" } },
  ],
};

export const SAGRA: FairTemplate = {
  id: "sagra",
  labels: { fr: "Sagra (Italie)", en: "Sagra (Italian food festival)", co: "Sagra (Italia)" },
  languages: ["fr", "en", "co"],
  poiRadiusM: 8_000,
  zoneTypes: ["cuisine", "bar", "concerts", ...LOGISTIQUE],
  categories: [
    { key: "piatti-tipici", icon: "utensils", color: "#A9552E", labels: { fr: "Plats typiques", en: "Typical dishes", co: "Piatti tipichi" } },
    { key: "vini", icon: "wine", color: "#7A3A3A", labels: { fr: "Vins", en: "Wines", co: "Vini" } },
    { key: "prodotti", icon: "cheese", color: "#9C5B2E", labels: { fr: "Produits locaux", en: "Local produce", co: "Prudutti lucali" } },
    { key: "musica", icon: "music", color: "#3F5F86", labels: { fr: "Musique et danse", en: "Music & dance", co: "Musica è ballu" } },
    { key: "artigianato", icon: "palette", color: "#4E6B3A", labels: { fr: "Artisanat", en: "Crafts", co: "Artigianatu" } },
  ],
};

export const COUNTY_FAIR: FairTemplate = {
  id: "county-fair",
  labels: { fr: "County fair (monde anglo-saxon)", en: "County fair / agricultural show" },
  languages: ["en", "fr"],
  poiRadiusM: 20_000,
  zoneTypes: ["cuisine", "concerts", ...LOGISTIQUE],
  categories: [
    { key: "livestock", icon: "cow", color: "#5E4632", labels: { fr: "Concours d'élevage", en: "Livestock show" } },
    { key: "produce", icon: "carrot", color: "#4E6B3A", labels: { fr: "Concours de produits", en: "Produce contest" } },
    { key: "crafts", icon: "palette", color: "#8C6A28", labels: { fr: "Artisanat", en: "Crafts" } },
    { key: "food", icon: "utensils", color: "#B5712F", labels: { fr: "Restauration", en: "Food stalls" } },
    { key: "rides", icon: "ferris-wheel", color: "#A2443F", labels: { fr: "Manèges", en: "Rides" } },
  ],
};

export const FAIR_TEMPLATES: FairTemplate[] = [FOIRE_RURALE_CORSE, MARCHE_DE_NOEL, SAGRA, COUNTY_FAIR];
export const DEFAULT_TEMPLATE = FOIRE_RURALE_CORSE;

export function getTemplate(id: string): FairTemplate | undefined {
  return FAIR_TEMPLATES.find((t) => t.id === id);
}
