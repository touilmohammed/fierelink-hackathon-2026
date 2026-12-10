/**
 * Planning des bénévoles côté organisateur : libellés, alerte « places à pourvoir » pour la
 * liste de vérification, export CSV pour Excel. Prénoms seulement, aucune autre donnée personnelle.
 */
import { planningTotals, type Lang, type PlanningRow, type VolunteerTimeSlot } from "@fierelink/shared";
import { cell } from "./export";
import type { CheckItem } from "./logistics";

export const SLOT_LABELS: Record<VolunteerTimeSlot, Record<Lang, string>> = {
  vendredi_soir: { fr: "Vendredi soir", en: "Friday evening", co: "Venneri sera", it: "Venerdì sera" },
  samedi_matin: { fr: "Samedi matin", en: "Saturday morning", co: "Sabbatu mane", it: "Sabato mattina" },
  samedi_aprem: { fr: "Samedi après-midi", en: "Saturday afternoon", co: "Sabbatu dopu meziornu", it: "Sabato pomeriggio" },
  dimanche_matin: { fr: "Dimanche matin", en: "Sunday morning", co: "Dumenica mane", it: "Domenica mattina" },
  dimanche_aprem: { fr: "Dimanche après-midi", en: "Sunday afternoon", co: "Dumenica dopu meziornu", it: "Domenica pomeriggio" },
};

const T = {
  fr: {
    missing: (n: number, title: string, slot: string, m: number) =>
      `${n} place${n > 1 ? "s" : ""} de bénévoles à pourvoir sur ce site (le plus urgent : ${title}, ${slot.toLowerCase()}, ${m} place${m > 1 ? "s" : ""}).`,
    full: "Tous les postes de bénévoles de ce site sont pourvus.",
    headers: ["Créneau", "Poste", "Lieu", "Places", "Pourvues", "À pourvoir", "Bénévoles (prénoms)", "Inscrits hors appli"],
  },
  en: {
    missing: (n: number, title: string, slot: string, m: number) =>
      `${n} volunteer spot${n > 1 ? "s" : ""} to fill on this site (most urgent: ${title}, ${slot.toLowerCase()}, ${m} spot${m > 1 ? "s" : ""}).`,
    full: "All volunteer posts on this site are filled.",
    headers: ["Time slot", "Post", "Place", "Spots", "Filled", "To fill", "Volunteers (first names)", "Signed up outside the app"],
  },
  co: {
    missing: (n: number, title: string, slot: string, m: number) =>
      `${n} piazz${n > 1 ? "e" : "a"} di vuluntarii da empie nant'à stu situ (u più urgente : ${title}, ${slot.toLowerCase()}, ${m} piazz${m > 1 ? "e" : "a"}).`,
    full: "Tutti i posti di vuluntarii di stu situ sò pruvisti.",
    headers: ["Fascia", "Postu", "Locu", "Piazze", "Pruviste", "Da empie", "Vuluntarii (nomi)", "Iscritti fora di l'appli"],
  },
  it: {
    missing: (n: number, title: string, slot: string, m: number) =>
      `${n} post${n > 1 ? "i" : "o"} di volontari da coprire su questo sito (il più urgente: ${title}, ${slot.toLowerCase()}, ${m} post${m > 1 ? "i" : "o"}).`,
    full: "Tutti i posti di volontari di questo sito sono coperti.",
    headers: ["Fascia oraria", "Posto", "Luogo", "Posti", "Coperti", "Da coprire", "Volontari (nomi)", "Iscritti fuori dall'app"],
  },
} satisfies Record<Lang, unknown>;

/** Postes d'un site (ceux sans site sont rattachés à tous les sites). */
export const siteRows = (rows: PlanningRow[], siteId: string) => rows.filter((r) => !r.shift.siteId || r.shift.siteId === siteId);

/**
 * Ligne de la liste de vérification. Le plus urgent = le plus de places manquantes en proportion,
 * puis le créneau le plus tôt (les lignes arrivent déjà triées par créneau).
 */
export function volunteerChecks(rows: PlanningRow[] | null, siteId: string, lang: Lang): CheckItem[] {
  if (!rows) return [];
  const site = siteRows(rows, siteId);
  if (site.length === 0) return [];
  const { missing } = planningTotals(site);
  if (missing === 0) return [{ id: "volunteers", level: "ok", text: T[lang].full }];
  const urgent = site.reduce((a, b) => (b.missing / b.shift.spotsTotal > a.missing / a.shift.spotsTotal ? b : a));
  return [{
    id: "volunteers", level: "warn", share: true,
    text: T[lang].missing(missing, urgent.shift.title, SLOT_LABELS[urgent.shift.timeSlot][lang], urgent.missing),
  }];
}

/** CSV du planning (toute la foire), pour Excel : « ; » et BOM UTF-8, comme la liste des stands. */
export function planningCsv(rows: PlanningRow[], lang: Lang): string {
  const lines = rows.map((r) => [
    SLOT_LABELS[r.shift.timeSlot][lang], r.shift.title, r.shift.zone, r.shift.spotsTotal, r.filled, r.missing,
    r.volunteers.map((v) => v.firstName).join(", "), r.offApp,
  ].map(cell).join(";"));
  return "﻿" + [T[lang].headers.map(cell).join(";"), ...lines].join("\r\n") + "\r\n";
}

/** Lien d'inscription des bénévoles (même origine que l'application). */
export const joinUrl = (href: string, fairId: string) => new URL(`/join/${encodeURIComponent(fairId)}`, href).href;
