/**
 * Export de la liste des stands vers un tableur.
 * Les organisateurs suivent aujourd'hui leurs exposants dans Excel : on produit un CSV
 * qu'Excel (version française) ouvre directement, avec séparateur « ; » et BOM UTF-8 pour les accents.
 * Aucune donnée de contact n'est exportée : le plan ne stocke que le nom du stand et de l'exposant.
 */
import { label, type CategoryDef, type Lang, type Stand } from "@fierelink/shared";

const HEADERS: Record<Lang, string[]> = {
  fr: ["N° plan", "Stand", "Exposant", "Catégorie", "Mètres linéaires", "Électricité", "Puissance (W)", "Barnum", "Démonstration", "Latitude", "Longitude"],
  en: ["Map no.", "Stall", "Exhibitor", "Category", "Frontage (m)", "Electricity", "Power (W)", "Gazebo", "Demonstration", "Latitude", "Longitude"],
  co: ["N° pianu", "Bancu", "Espusitore", "Categuria", "Metri lineari", "Elettricità", "Putenza (W)", "Tenda", "Dimustrazione", "Latitudine", "Longitudine"],
  it: ["N° pianta", "Banco", "Espositore", "Categoria", "Metri lineari", "Elettricità", "Potenza (W)", "Gazebo", "Dimostrazione", "Latitudine", "Longitudine"],
};

const VALUES: Record<Lang, { none: string; own: string; needed: string }> = {
  fr: { none: "Non", own: "Le sien", needed: "À prêter" },
  en: { none: "No", own: "Brings own", needed: "To lend" },
  co: { none: "Innò", own: "A soia", needed: "Da prestà" },
  it: { none: "No", own: "Proprio", needed: "Da prestare" },
};

/** Tri « naturel » des numéros du plan papier : 2 avant 10, « 60/61 » rangé à 60, sans numéro à la fin. */
export function compareSlots(a: string | null, b: string | null): number {
  const n = (s: string | null) => (s == null || s === "" ? Number.POSITIVE_INFINITY : Number.parseInt(s, 10));
  const na = n(a), nb = n(b);
  if (na !== nb) return Number.isNaN(na) ? 1 : Number.isNaN(nb) ? -1 : na - nb;
  return (a ?? "").localeCompare(b ?? "", "fr", { numeric: true });
}

export function cell(v: string | number | null | undefined): string {
  if (v == null) return "";
  let s = String(v);
  // Neutralise les formules (injection CSV) : un nom saisi « =… » ne doit pas s'exécuter dans Excel.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Nombre au format français (virgule décimale) pour qu'Excel le reconnaisse comme nombre. */
const num = (v: number | null, lang: Lang) => (v == null ? null : lang === "en" ? String(v) : String(v).replace(".", ","));

export function standsCsv(stands: Stand[], categories: CategoryDef[], lang: Lang): string {
  const v = VALUES[lang];
  const rows = [...stands]
    .sort((a, b) => compareSlots(a.slot, b.slot) || a.name.localeCompare(b.name, "fr"))
    .map((s) => {
      const cat = categories.find((c) => c.key === s.category);
      return [
        s.slot, s.name, s.exhibitor, cat ? label(cat.labels, lang) : s.category,
        num(s.linearMeters, lang),
        s.electricity === "none" ? v.none : s.electricity.replace("v", " V"),
        s.powerW,
        v[s.barnum],
        s.demonstration,
        s.lat.toFixed(6), s.lng.toFixed(6),
      ].map(cell).join(";");
    });
  return "﻿" + [HEADERS[lang].map(cell).join(";"), ...rows].join("\r\n") + "\r\n";
}

/** Nom de fichier sûr : « stands-vezzani-village.csv ». */
export function exportFileName(siteName: string): string {
  const slug = siteName.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `stands-${slug || "site"}.csv`;
}

export function downloadText(content: string, fileName: string, type = "text/csv;charset=utf-8"): void {
  downloadBlob(new Blob([content], { type }), fileName);
}

export function downloadBlob(content: Blob, fileName: string): void {
  const url = URL.createObjectURL(content);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
