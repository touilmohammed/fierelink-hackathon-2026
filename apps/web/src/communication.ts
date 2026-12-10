/**
 * Messages prêts à partager (SMS, WhatsApp, Facebook, e-mail) en français, corse, anglais et italien :
 * programme, appel aux bénévoles, appel aux exposants. L'organisateur peut les retoucher avant envoi.
 * Aucune coordonnée n'est inventée : le contact du comité reste à compléter.
 */
import { sortProgram, type FairSite, type Lang, type PlanningRow, type ProgramItem } from "@fierelink/shared";

export const MESSAGE_KINDS = ["program", "volunteers", "exhibitors"] as const;
export type MessageKind = (typeof MESSAGE_KINDS)[number];

export interface CommContext {
  fairName: string;
  startDate: string;
  endDate: string;
  sites: FairSite[];
  program: ProgramItem[];
  /** Adresse de l'application (programme, plan). */
  appUrl: string;
  /** Lien d'inscription des bénévoles. */
  joinUrl: string;
  /** Planning des bénévoles (null : indisponible, le message reste générique). */
  planning: PlanningRow[] | null;
}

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

const weekday = (iso: string, lang: Lang) =>
  lang === "co" ? CO_DAYS[date(iso.slice(0, 10)).getDay()] : date(iso.slice(0, 10)).toLocaleDateString(LOCALE[lang], { weekday: "short" });
const hour = (iso: string, lang: Lang) => (lang === "en" || lang === "it" ? iso.slice(11, 16) : iso.slice(11, 16).replace(":", "h"));

/** Temps forts : démonstrations, concerts et animations, 3 par jour au plus. */
export function highlights(program: ProgramItem[]): ProgramItem[] {
  const picked: ProgramItem[] = [];
  const perDay = new Map<string, number>();
  for (const i of sortProgram(program)) {
    if (i.kind === "repas" || i.kind === "ceremonie") continue;
    const day = i.start.slice(0, 10);
    if ((perDay.get(day) ?? 0) >= 3) continue;
    perDay.set(day, (perDay.get(day) ?? 0) + 1);
    picked.push(i);
  }
  return picked;
}

const list = (items: string[], lang: Lang) =>
  items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} ${{ fr: "et", en: "and", co: "è", it: "e" }[lang]} ${items[items.length - 1]}`;

export function buildMessage(kind: MessageKind, c: CommContext, lang: Lang): string {
  const dates = fairDates(c.startDate, c.endDate, lang);
  const where = list(c.sites.map((s) => s.name), lang);
  const siteName = (id: string) => c.sites.find((s) => s.id === id)?.name ?? "";

  if (kind === "program") {
    const lines = highlights(c.program).map((i) => `• ${weekday(i.start, lang)} ${hour(i.start, lang)} — ${i.title} · ${siteName(i.siteId)}`);
    const head = { fr: "Au programme :", en: "On the programme:", co: "À u prugramma :", it: "In programma:" }[lang];
    const tail = {
      fr: "Et bien plus : programme complet, plan des stands et bonnes adresses sur votre téléphone, même sans réseau 👉",
      en: "And much more: full programme, stall map and local tips on your phone, even without signal 👉",
      co: "È assai di più : prugramma sanu, pianu di i banchi è boni indirizzi nant'à u telefuninu, ancu senza reta 👉",
      it: "E molto altro: programma completo, pianta dei banchi e buoni indirizzi sul telefono, anche senza rete 👉",
    }[lang];
    return [`🌲 ${c.fairName}`, `📅 ${dates} · 📍 ${where}`, "", ...(lines.length ? [head, ...lines, ""] : []), `${tail} ${c.appUrl}`].join("\n");
  }

  if (kind === "volunteers") {
    const open = (c.planning ?? []).filter((r) => r.missing > 0);
    const missing = open.reduce((n, r) => n + r.missing, 0);
    const posts = list([...new Set(open.map((r) => r.shift.title.split(/[&—,]/)[0].trim().toLowerCase()))].slice(0, 3), lang);
    const intro = {
      fr: `🤝 ${c.fairName} (${dates}) cherche des bénévoles !`,
      en: `🤝 ${c.fairName} (${dates}) is looking for volunteers!`,
      co: `🤝 ${c.fairName} (${dates}) cerca vuluntarii !`,
      it: `🤝 ${c.fairName} (${dates}) cerca volontari!`,
    }[lang];
    const need = missing > 0 ? {
      fr: `${missing} places à pourvoir : ${posts}…`,
      en: `${missing} spots to fill: ${posts}…`,
      co: `${missing} piazze da empie : ${posts}…`,
      it: `${missing} posti da coprire: ${posts}…`,
    }[lang] : null;
    const cta = {
      fr: "Choisissez votre mission en 1 minute, sans créer de compte 👉",
      en: "Pick your task in 1 minute, no account needed 👉",
      co: "Sceglite a vostra missione in 1 minutu, senza creà contu 👉",
      it: "Iscriviti in 1 minuto, senza creare un account 👉",
    }[lang];
    return [intro, ...(need ? [need] : []), `${cta} ${c.joinUrl}`].join("\n");
  }

  return {
    fr: `🧰 Artisans, producteurs, associations : ${c.fairName} accueille des exposants (${dates}), à ${where}.\nDémonstrations de savoir-faire bienvenues.\nInscriptions auprès du comité d'organisation : [contact à compléter]\nPlan et infos pratiques 👉 ${c.appUrl}`,
    en: `🧰 Craftspeople, producers, associations: ${c.fairName} welcomes exhibitors (${dates}) in ${where}.\nCraft demonstrations welcome.\nSign up with the organising committee: [contact to add]\nMap and practical info 👉 ${c.appUrl}`,
    co: `🧰 Artigiani, pruduttori, associ : ${c.fairName} accoglie espusitori (${dates}), in ${where}.\nDimustrazioni di sapè fà benvenute.\nIscrizzioni à u cumitatu d'urganizazione : [cuntattu da cumplettà]\nPianu è infurmazioni pratiche 👉 ${c.appUrl}`,
    it: `🧰 Artigiani, produttori, associazioni: ${c.fairName} accoglie espositori (${dates}) a ${where}.\nDimostrazioni di saper fare benvenute.\nIscrizioni presso il comitato organizzatore: [contatto da completare]\nPianta e informazioni pratiche 👉 ${c.appUrl}`,
  }[lang];
}
