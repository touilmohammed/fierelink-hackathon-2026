/**
 * Dates lisibles d'une foire et de ses créneaux, en français, corse, anglais et italien.
 * Partagé par le front (messages, en-têtes) et l'API (visuels de communication).
 */
import type { Lang } from "./geo";

const CO_MONTHS = ["ghjennaghju", "ferraghju", "marzu", "aprile", "maghju", "ghjugnu", "lugliu", "aostu", "sittembre", "uttobre", "nuvembre", "dicembre"];
const CO_DAYS = ["dum.", "lun.", "mar.", "mer.", "ghj.", "ven.", "sab."];
const date = (d: string) => new Date(`${d}T12:00:00`);
const LOCALE = { fr: "fr-FR", en: "en-GB", co: "fr-FR", it: "it-IT" } as const satisfies Record<Lang, string>;

/** « 10 et 11 juillet 2027 », « 10–11 July 2027 », « 10 è 11 di lugliu 2027 », « 10 e 11 luglio 2027 » (autres cas : du … au …). */
export function fairDates(start: string, end: string, lang: Lang): string {
  const a = date(start), b = date(end);
  const month = (d: Date) => (lang === "co" ? `di ${CO_MONTHS[d.getMonth()]}` : d.toLocaleDateString(LOCALE[lang], { month: "long" }));
  const full = (d: Date) => `${d.getDate()} ${month(d)} ${d.getFullYear()}`;
  if (start === end) return full(a);
  const sameMonth = a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();
  const consecutive = (b.getTime() - a.getTime()) / 86_400_000 === 1;
  if (sameMonth) {
    if (lang === "en") return `${a.getDate()}–${full(b)}`;
    if (consecutive) return `${a.getDate()} ${{ fr: "et", co: "è", it: "e" }[lang]} ${full(b)}`;
    return lang === "co" ? `da u ${a.getDate()} à u ${full(b)}` : lang === "it" ? `dal ${a.getDate()} al ${full(b)}` : `du ${a.getDate()} au ${full(b)}`;
  }
  return lang === "en" ? `${full(a)} – ${full(b)}` : lang === "co" ? `da u ${full(a)} à u ${full(b)}` : lang === "it" ? `dal ${full(a)} al ${full(b)}` : `du ${full(a)} au ${full(b)}`;
}

/** Jour abrégé d'un créneau « AAAA-MM-JJTHH:mm » : « sam. », « Sat », « sab. », « sab ». */
export const eventWeekday = (iso: string, lang: Lang) =>
  lang === "co" ? CO_DAYS[date(iso.slice(0, 10)).getDay()] : date(iso.slice(0, 10)).toLocaleDateString(LOCALE[lang], { weekday: "short" });

/** Heure d'un créneau : « 10h00 » en français et en corse, « 10:00 » en anglais et en italien. */
export const eventHour = (iso: string, lang: Lang) => (lang === "en" || lang === "it" ? iso.slice(11, 16) : iso.slice(11, 16).replace(":", "h"));

/** « a, b et c » dans la langue choisie. */
export const joinList = (items: string[], lang: Lang) =>
  items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} ${{ fr: "et", en: "and", co: "è", it: "e" }[lang]} ${items[items.length - 1]}`;
