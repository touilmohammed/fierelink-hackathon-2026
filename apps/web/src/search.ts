/**
 * Recherche de stand côté visiteur : « fromage », « sciage », « 35 », « bijoux corail »…
 * Sans accents ni majuscules, tolère le pluriel, cherche dans tous les sites de la foire.
 * Tout se fait sur le téléphone : marche hors ligne.
 */
import { label, type CategoryDef, type Lang, type Stand } from "@fierelink/shared";

export const normalize = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** « fromages » trouve « fromage » et inversement. */
const stem = (w: string) => (w.length > 3 ? w.replace(/[sx]$/, "") : w);

export interface StandHit { stand: Stand; score: number }

export function searchStands(stands: Stand[], categories: CategoryDef[], query: string, lang: Lang, limit = 8): StandHit[] {
  const tokens = normalize(query).split(" ").filter(Boolean).map(stem);
  if (tokens.length === 0) return [];
  const catLabel = new Map(categories.map((c) => [c.key, normalize(label(c.labels, lang))]));

  const hits: StandHit[] = [];
  for (const s of stands) {
    const slots = (s.slot ?? "").split(/[^0-9a-z]+/i).map((x) => x.toLowerCase()).filter(Boolean);
    const name = normalize(s.name);
    const fields: [string, number][] = [
      [name, 30],
      [catLabel.get(s.category) ?? "", 20],
      [normalize([s.exhibitor, s.demonstration, s.description].filter(Boolean).join(" ")), 10],
    ];
    let score = 0;
    let all = true;
    for (const tok of tokens) {
      if (slots.includes(tok)) { score += 100; continue; } // numéro du plan papier
      const words = (f: string) => f.split(" ").some((w) => stem(w).startsWith(tok));
      const best = fields.reduce((acc, [f, w]) => (words(f) ? Math.max(acc, w) : f.includes(tok) ? Math.max(acc, w / 2) : acc), 0);
      if (best === 0) { all = false; break; }
      score += best + (name.startsWith(tok) ? 10 : 0);
    }
    if (all) hits.push({ stand: s, score });
  }
  return hits.sort((a, b) => b.score - a.score || a.stand.name.localeCompare(b.stand.name, "fr")).slice(0, limit);
}
