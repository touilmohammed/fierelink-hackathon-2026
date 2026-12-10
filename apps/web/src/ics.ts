/**
 * Export agenda (RFC 5545) du programme : un fichier .ics que le téléphone ouvre dans son agenda.
 * Les horaires du programme sont en heure locale de la foire : on les déclare en Europe/Paris
 * (fuseau décrit dans le fichier, pour les agendas qui ne le connaissent pas).
 */
import type { FairSite, ProgramItem } from "@fierelink/shared";

const VTIMEZONE = [
  "BEGIN:VTIMEZONE", "TZID:Europe/Paris",
  "BEGIN:DAYLIGHT", "TZOFFSETFROM:+0100", "TZOFFSETTO:+0200", "TZNAME:CEST", "DTSTART:19700329T020000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU", "END:DAYLIGHT",
  "BEGIN:STANDARD", "TZOFFSETFROM:+0200", "TZOFFSETTO:+0100", "TZNAME:CET", "DTSTART:19701025T030000", "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU", "END:STANDARD",
  "END:VTIMEZONE",
];

/** Échappement des valeurs texte (virgule, point-virgule, antislash, retour à la ligne). */
export const icsText = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** Repli des lignes à 75 octets (UTF-8), sans couper un caractère. */
export function fold(line: string): string {
  const enc = new TextEncoder();
  const out: string[] = [];
  let cur = "";
  let bytes = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (bytes + n > (out.length ? 74 : 75)) { out.push(cur); cur = ""; bytes = 0; }
    cur += ch; bytes += n;
  }
  out.push(cur);
  return out.join("\r\n ");
}

const local = (iso: string) => `${iso.replace(/[-:]/g, "")}00`; // 2027-07-10T10:00 → 20270710T100000
const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

export function programIcs(items: ProgramItem[], o: { fairName: string; sites: FairSite[]; url: string; now?: Date }): string {
  const dtstamp = stamp(o.now ?? new Date());
  const site = (id: string) => o.sites.find((s) => s.id === id)?.name ?? "";
  const events = items.flatMap((i) => [
    "BEGIN:VEVENT",
    `UID:${i.id}-${i.start.replace(/\D/g, "")}@fierelink`,
    `DTSTAMP:${dtstamp}`,
    `DTSTART;TZID=Europe/Paris:${local(i.start)}`,
    `DTEND;TZID=Europe/Paris:${local(i.end)}`,
    `SUMMARY:${icsText(i.title)}`,
    `LOCATION:${icsText([site(i.siteId), i.placeLabel].filter(Boolean).join(" — "))}`,
    `GEO:${i.lat.toFixed(6)};${i.lng.toFixed(6)}`,
    `DESCRIPTION:${icsText(`${o.fairName}${i.description ? `\n${i.description}` : ""}\n${o.url}`)}`,
    `URL:${o.url}`,
    "END:VEVENT",
  ]);
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//FiereLink//Programme//FR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    `X-WR-CALNAME:${icsText(o.fairName)}`, "X-WR-TIMEZONE:Europe/Paris",
    ...VTIMEZONE, ...events, "END:VCALENDAR",
  ].map(fold).join("\r\n") + "\r\n";
}

/** Nom de fichier sûr : « programme-festa-di-u-legnu.ics ». */
export function icsFileName(title: string): string {
  const slug = title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50);
  return `${slug || "programme"}.ics`;
}
