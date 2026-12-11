/**
 * Textes fixes des visuels et légende de repli (sans IA), en français, corse, anglais et italien.
 * La légende de repli n'utilise que les données de la foire : nom, dates, lieux, temps forts, lien.
 */
import { eventHour, eventWeekday, fairDates, joinList, type Lang } from "@fierelink/shared";
import type { VisualEvent, VisualFair } from "./fair";

export type QrTarget = "benevole" | "public";

export const IMAGE_TEXT: Record<Lang, { programme: string; cta: Record<QrTarget, string> }> = {
  fr: { programme: "Au programme", cta: { benevole: "Devenez bénévole : scannez le code", public: "Programme et plan : scannez le code" } },
  co: { programme: "À u prugramma", cta: { benevole: "Diventate vuluntariu : scannate u codice", public: "Prugramma è pianu : scannate u codice" } },
  en: { programme: "On the programme", cta: { benevole: "Volunteer with us: scan the code", public: "Programme and map: scan the code" } },
  it: { programme: "In programma", cta: { benevole: "Diventa volontario: inquadra il codice", public: "Programma e pianta: inquadra il codice" } },
};

/** « sam. 10h00 », « Sat 10:00 » (sur l'image). */
export const slotLabel = (e: VisualEvent, lang: Lang) => `${eventWeekday(e.start, lang)} ${eventHour(e.start, lang)}`;

const CO_DAYS_LONG = ["dumenica", "luni", "marti", "mercuri", "ghjovi", "venneri", "sabbatu"];
const LOCALE = { fr: "fr-FR", en: "en-GB", it: "it-IT" } as const;
/** « samedi 9h30 », « Saturday 9:30 » (dans une phrase). */
export function slotPhrase(e: VisualEvent, lang: Lang): string {
  const day = new Date(`${e.start.slice(0, 10)}T12:00:00`);
  const weekday = lang === "co" ? CO_DAYS_LONG[day.getDay()] : day.toLocaleDateString(LOCALE[lang], { weekday: "long" });
  return `${weekday} ${eventHour(e.start, lang).replace(/^0/, "")}`;
}

/** Dates précédées de l'article qui convient (« les 10 et 11 juillet 2027 », « du 10 au 12 … »). */
function datesPhrase(fair: VisualFair, lang: Lang): string {
  const d = fairDates(fair.startDate, fair.endDate, lang);
  if (!/^\d/.test(d)) return d;
  const single = fair.startDate === fair.endDate;
  return { fr: single ? `le ${d}` : `les ${d}`, co: `u ${d}`, en: `on ${d}`, it: `il ${d}` }[lang];
}

const CALL: Record<Lang, Record<QrTarget, string>> = {
  fr: { benevole: "Envie de donner un coup de main ? Rejoignez l'équipe des bénévoles :", public: "Programme complet et plan :" },
  co: { benevole: "Vulete dà una manu ? Fate parte di a squadra di i vuluntarii :", public: "Prugramma sanu è pianu :" },
  en: { benevole: "Fancy lending a hand? Join the volunteer team:", public: "Full programme and map:" },
  it: { benevole: "Vuoi dare una mano? Unisciti ai volontari:", public: "Programma completo e pianta:" },
};

/** Phrase d'appel finale, ajoutée par le serveur après la légende (Claude ou repli) avec le lien. */
export const callToAction = (lang: Lang, target: QrTarget, url: string) => `${CALL[lang][target]} ${url}`;

/** Légende sans IA : 3 phrases, chaleureuses, uniquement à partir des données de la foire. */
export function fallbackCaption(fair: VisualFair, highlights: VisualEvent[], lang: Lang): string {
  const where = joinList(fair.sites, lang);
  const dates = datesPhrase(fair, lang);
  const items = joinList(highlights.map((e) => `${e.title} (${slotPhrase(e, lang)})`), lang);
  const intro = {
    fr: `${fair.name} vous donne rendez-vous ${dates}, à ${where}.`,
    co: `${fair.name} vi aspetta ${dates}, in ${where}.`,
    en: `${fair.name} welcomes you ${dates}, in ${where}.`,
    it: `${fair.name} vi aspetta ${dates}, a ${where}.`,
  }[lang];
  const programme = highlights.length === 0 ? "" : {
    fr: ` Au programme : ${items}.`,
    co: ` À u prugramma : ${items}.`,
    en: ` On the programme: ${items}.`,
    it: ` In programma: ${items}.`,
  }[lang];
  const close = { fr: " Venez en famille, on vous attend !", co: " Venite in famiglia, v'aspettemu !", en: " Bring the whole family, we look forward to seeing you!", it: " Venite con tutta la famiglia, vi aspettiamo!" }[lang];
  return `${intro}${programme}${close}`;
}
