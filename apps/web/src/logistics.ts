/**
 * Liste de vérification « accès et sécurité » pour l'organisateur (piste bonus logistique).
 * Croise ce que recense OpenStreetMap autour du site avec les zones déjà placées :
 * chaque manque devient une action en un geste (ouvrir l'ajout de la zone correspondante).
 */
import type { AccessKind, AccessPoint, Lang, LocalEvent, Zone, ZoneType } from "@fierelink/shared";
import { formatDistance } from "./lib";

export type CheckLevel = "ok" | "warn" | "info";
export interface CheckItem {
  id: string; level: CheckLevel; text: string;
  /** Bouton « Ajouter » : place une zone de ce type. */
  action?: ZoneType;
  /** Bouton « Partager » : diffuse le lien d'inscription des bénévoles. */
  share?: boolean;
}

const nearest = (points: AccessPoint[], kind: AccessKind) => points.find((p) => p.kind === kind); // déjà triés par distance

const T = {
  fr: {
    noSecours: "Aucun poste de secours placé sur le plan.",
    noDae: "Aucun défibrillateur recensé à moins de 6 km : en prévoir un au poste de secours.",
    dae: (d: string) => `Défibrillateur le plus proche à ${d}.`,
    noParking: "Aucun parking public à moins d'1 km : placer une zone de parking.",
    parkingOk: "Parking prévu sur le plan.",
    noToilets: "Pas de toilettes publiques à proximité : en prévoir sur le plan.",
    noAccueil: "Aucun point d'accueil placé (remise des badges exposants, informations).",
    train: (n: string, d: string) => `Gare la plus proche : ${n} à ${d}. Une navette avec des bénévoles ?`,
    noWater: "Pas de fontaine à moins d'1 km : prévoir de l'eau (chaleur, risque incendie).",
    water: (d: string) => `Fontaine la plus proche à ${d}.`,
    pharmacy: (n: string, d: string) => `Pharmacie la plus proche : ${n} à ${d}.`,
    pending: "Recherche des équipements autour du site (défibrillateur, eau, toilettes…)…",
    unavailable: "Équipements autour du site indisponibles pour le moment : défibrillateur, eau et toilettes à vérifier sur place.",
  },
  en: {
    noSecours: "No first-aid post on the map.",
    noDae: "No defibrillator listed within 6 km: plan one at the first-aid post.",
    dae: (d: string) => `Nearest defibrillator: ${d}.`,
    noParking: "No public car park within 1 km: add a parking area.",
    parkingOk: "Parking area planned on the map.",
    noToilets: "No public toilets nearby: add some to the map.",
    noAccueil: "No welcome desk on the map (exhibitor badges, information).",
    train: (n: string, d: string) => `Nearest station: ${n}, ${d} away. A volunteer shuttle?`,
    noWater: "No drinking fountain within 1 km: plan water (heat, fire risk).",
    water: (d: string) => `Nearest drinking fountain: ${d}.`,
    pharmacy: (n: string, d: string) => `Nearest pharmacy: ${n}, ${d} away.`,
    pending: "Looking up facilities around the site (defibrillator, water, toilets…)…",
    unavailable: "Facilities around the site are unavailable right now: check defibrillator, water and toilets on site.",
  },
  co: {
    noSecours: "Nisun postu di succorsu nant'à u pianu.",
    noDae: "Nisun defibrillatore à menu di 6 km : prevedene unu à u postu di succorsu.",
    dae: (d: string) => `Defibrillatore u più vicinu à ${d}.`,
    noParking: "Nisun parcheghju publicu à menu d'1 km : piazzà una zona di parcheghju.",
    parkingOk: "Parcheghju previstu nant'à u pianu.",
    noToilets: "Nisuna toilette publica vicinu : prevedene nant'à u pianu.",
    noAccueil: "Nisun puntu d'accolta nant'à u pianu (badge di l'espusitori, infurmazioni).",
    train: (n: string, d: string) => `Gara a più vicina : ${n} à ${d}. Una navetta cù i vuluntarii ?`,
    noWater: "Nisuna funtana à menu d'1 km : prevede l'acqua (calore, risicu d'incendiu).",
    water: (d: string) => `Funtana a più vicina à ${d}.`,
    pharmacy: (n: string, d: string) => `Farmacia a più vicina : ${n} à ${d}.`,
    pending: "Ricerca di l'attrezzi intornu à u situ (defibrillatore, acqua, toilette…)…",
    unavailable: "Attrezzi intornu à u situ indispunibili per avà : verificà defibrillatore, acqua è toilette nant'à u locu.",
  },
  it: {
    noSecours: "Nessun posto di primo soccorso sulla pianta.",
    noDae: "Nessun defibrillatore censito entro 6 km: prevederne uno al posto di primo soccorso.",
    dae: (d: string) => `Defibrillatore più vicino a ${d}.`,
    noParking: "Nessun parcheggio pubblico entro 1 km: aggiungere un'area parcheggio.",
    parkingOk: "Area parcheggio prevista sulla pianta.",
    noToilets: "Nessun bagno pubblico nelle vicinanze: aggiungerne sulla pianta.",
    noAccueil: "Nessun punto accoglienza sulla pianta (badge espositori, informazioni).",
    train: (n: string, d: string) => `Stazione più vicina: ${n} a ${d}. Una navetta con i volontari?`,
    noWater: "Nessuna fontana entro 1 km: prevedere acqua (caldo, rischio incendi).",
    water: (d: string) => `Fontana più vicina a ${d}.`,
    pharmacy: (n: string, d: string) => `Farmacia più vicina: ${n} a ${d}.`,
    pending: "Ricerca dei servizi intorno al sito (defibrillatore, acqua, bagni…)…",
    unavailable: "Servizi intorno al sito non disponibili al momento: verificare sul posto defibrillatore, acqua e bagni.",
  },
} satisfies Record<Lang, unknown>;

/**
 * `points` vaut null tant que les équipements autour du site ne sont pas connus (chargement ou API indisponible) :
 * on ne liste alors que ce qui dépend du plan, sans affirmer de manque qu'on n'a pas pu vérifier.
 */
export function accessChecklist(points: AccessPoint[] | null, zones: Zone[], lang: Lang, status: "loading" | "failed" = "loading"): CheckItem[] {
  const t = T[lang];
  const has = (type: ZoneType) => zones.some((z) => z.type === type);
  const d = (p: AccessPoint) => formatDistance(p.distanceM, lang);
  const items: CheckItem[] = [];

  if (points === null) {
    if (!has("secours")) items.push({ id: "secours", level: "warn", text: t.noSecours, action: "secours" });
    if (!has("accueil")) items.push({ id: "accueil", level: "warn", text: t.noAccueil, action: "accueil" });
    if (has("parking")) items.push({ id: "parking", level: "ok", text: t.parkingOk });
    items.push({ id: "pending", level: "info", text: status === "loading" ? t.pending : t.unavailable });
    return items;
  }

  if (!has("secours")) items.push({ id: "secours", level: "warn", text: t.noSecours, action: "secours" });
  const dae = nearest(points, "defibrillator");
  items.push(dae ? { id: "dae", level: "ok", text: t.dae(d(dae)) } : { id: "dae", level: "warn", text: t.noDae });

  const parking = nearest(points, "parking");
  if (has("parking")) items.push({ id: "parking", level: "ok", text: t.parkingOk });
  else if (!parking || parking.distanceM > 1000) items.push({ id: "parking", level: "warn", text: t.noParking, action: "parking" });

  const toilets = nearest(points, "toilets");
  if (!has("toilettes") && (!toilets || toilets.distanceM > 500)) items.push({ id: "toilets", level: "warn", text: t.noToilets, action: "toilettes" });
  if (!has("accueil")) items.push({ id: "accueil", level: "warn", text: t.noAccueil, action: "accueil" });

  const water = nearest(points, "drinking_water");
  items.push(water && water.distanceM <= 1000 ? { id: "water", level: "info", text: t.water(d(water)) } : { id: "water", level: "warn", text: t.noWater });

  const train = nearest(points, "train_station");
  if (train?.name) items.push({ id: "train", level: "info", text: t.train(train.name, d(train)) });
  const pharmacy = nearest(points, "pharmacy");
  if (pharmacy?.name) items.push({ id: "pharmacy", level: "info", text: t.pharmacy(pharmacy.name, d(pharmacy)) });

  const order: Record<CheckLevel, number> = { warn: 0, info: 1, ok: 2 };
  return items.sort((a, b) => order[a.level] - order[b.level]);
}

const EV = {
  fr: {
    none: "Aucun autre événement recensé à moins de 15 km les mêmes jours (agenda culturel de Corse).",
    some: (n: number, list: string) => `${n} autre${n > 1 ? "s" : ""} événement${n > 1 ? "s" : ""} les mêmes jours à moins de 15 km : ${list}. Concurrence, ou partenariat à proposer ?`,
  },
  en: {
    none: "No other event listed within 15 km on the same days (Corsican events calendar).",
    some: (n: number, list: string) => `${n} other event${n > 1 ? "s" : ""} on the same days within 15 km: ${list}. Competition, or a partnership to offer?`,
  },
  co: {
    none: "Nisun altru avvenimentu à menu di 15 km i listessi ghjorni (agenda culturale di Corsica).",
    some: (n: number, list: string) => `${n} altr${n > 1 ? "i" : "u"} avvenimentu${n > 1 ? "i" : ""} i listessi ghjorni à menu di 15 km : ${list}. Cuncurrenza, o partenariatu da prupone ?`,
  },
  it: {
    none: "Nessun altro evento censito entro 15 km negli stessi giorni (agenda culturale della Corsica).",
    some: (n: number, list: string) => `${n} altr${n > 1 ? "i eventi" : "o evento"} negli stessi giorni entro 15 km: ${list}. Concorrenza, o una collaborazione da proporre?`,
  },
} satisfies Record<Lang, unknown>;

/** Événements qui chevauchent les dates de la foire (null = agenda non disponible : rien à afficher). */
export function eventConflicts(events: LocalEvent[] | null, start: string, end: string, lang: Lang): CheckItem[] {
  if (events === null) return [];
  const same = events.filter((e) => e.start.slice(0, 10) <= end && e.end.slice(0, 10) >= start);
  if (same.length === 0) return [{ id: "events", level: "info", text: EV[lang].none }];
  const list = same.slice(0, 3).map((e) => (e.city ? `${e.title} (${e.city})` : e.title)).join(", ") + (same.length > 3 ? "…" : "");
  return [{ id: "events", level: "info", text: EV[lang].some(same.length, list) }];
}
