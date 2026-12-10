import { buildPlanning, type FairSite, type ProgramItem, type Shift } from "@fierelink/shared";
import { describe, expect, it } from "vitest";
import { buildMessage, fairDates, highlights, type CommContext } from "./communication";
import { fold, icsFileName, programIcs } from "./ics";

const S1 = "00000000-0000-4000-8000-000000000001";
const sites = [{ id: S1, name: "Vezzani" }, { id: "s2", name: "Padula" }] as FairSite[];
const item = (id: string, kind: ProgramItem["kind"], start: string, title: string, siteId = S1): ProgramItem => ({
  id, fairId: "f", siteId, kind, start, end: start.replace(/T(\d\d)/, (_, h) => `T${String(Number(h) + 1).padStart(2, "0")}`),
  title, lat: 42.1, lng: 9.2, standId: null, placeLabel: "Place du village", description: null,
});
const program = [
  item("a", "ceremonie", "2027-07-10T09:30", "Ouverture"),
  item("b", "demonstration", "2027-07-10T10:00", "Sciage", "s2"),
  item("c", "repas", "2027-07-10T12:30", "Repas"),
  item("d", "concert", "2027-07-10T18:30", "Chants, polyphonies; veillée"),
];
const shift = (title: string, total: number, remaining: number): Shift => ({
  id: title, fairId: "f", title, zone: "z", timeSlot: "samedi_matin", requiredSkill: "cuisine", spotsTotal: total, spotsRemaining: remaining, publicFacing: true, tags: [],
});
const ctx: CommContext = {
  fairName: "Festa di u Legnu", startDate: "2027-07-10", endDate: "2027-07-11", sites, program,
  appUrl: "https://ex.org/#programme", joinUrl: "https://ex.org/join/demo",
  planning: buildPlanning([shift("Buvette centrale", 6, 4), shift("Parking & filtrage", 4, 3), shift("Montage", 2, 0)], []),
};

describe("messages à partager", () => {
  it("formate les dates de la foire dans les 3 langues", () => {
    expect(fairDates("2027-07-10", "2027-07-11", "fr")).toBe("10 et 11 juillet 2027");
    expect(fairDates("2027-07-10", "2027-07-11", "en")).toBe("10–11 July 2027");
    expect(fairDates("2027-07-10", "2027-07-11", "co")).toBe("10 è 11 di lugliu 2027");
    expect(fairDates("2027-07-10", "2027-07-12", "fr")).toBe("du 10 au 12 juillet 2027");
    expect(fairDates("2027-06-30", "2027-07-01", "fr")).toBe("du 30 juin 2027 au 1 juillet 2027");
  });

  it("programme : temps forts sans repas ni cérémonies, lien vers l'application", () => {
    expect(highlights(program).map((i) => i.id)).toEqual(["b", "d"]);
    const fr = buildMessage("program", ctx, "fr");
    expect(fr).toContain("📅 10 et 11 juillet 2027 · 📍 Vezzani et Padula");
    expect(fr).toContain("• sam. 10h00 — Sciage · Padula");
    expect(fr.endsWith("https://ex.org/#programme")).toBe(true);
    expect(buildMessage("program", ctx, "co")).toContain("• sab. 18h30 — Chants, polyphonies; veillée · Vezzani");
    expect(buildMessage("program", ctx, "en")).toContain("• Sat 10:00 — Sciage · Padula");
  });

  it("bénévoles : places à pourvoir d'après le planning, sinon message générique", () => {
    const fr = buildMessage("volunteers", ctx, "fr");
    expect(fr).toContain("7 places à pourvoir : buvette centrale et parking…");
    expect(fr.endsWith("https://ex.org/join/demo")).toBe(true);
    expect(buildMessage("volunteers", { ...ctx, planning: null }, "fr")).not.toContain("places à pourvoir");
  });

  it("exposants : aucun contact inventé", () => {
    for (const lang of ["fr", "en", "co"] as const) expect(buildMessage("exhibitors", ctx, lang)).toMatch(/\[(contact|cuntattu)/);
  });
});

describe("agenda .ics", () => {
  const ics = programIcs(program, { fairName: "Festa di u Legnu", sites, url: "https://ex.org/#programme", now: new Date("2026-12-10T12:00:00Z") });
  const unfolded = ics.replace(/\r\n /g, "");

  it("produit un calendrier valide, en heure de Paris, texte échappé", () => {
    expect(ics.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(4);
    expect(unfolded).toContain("DTSTART;TZID=Europe/Paris:20270710T183000");
    expect(unfolded).toContain("DTEND;TZID=Europe/Paris:20270710T193000");
    expect(unfolded).toContain("SUMMARY:Chants\\, polyphonies\; veillée");
    expect(unfolded).toContain("LOCATION:Padula — Place du village");
    expect(unfolded).toContain("DTSTAMP:20261210T120000Z");
    expect(unfolded).toContain("BEGIN:VTIMEZONE");
  });

  it("replie les lignes à 75 octets sans couper les caractères accentués", () => {
    const long = `SUMMARY:${"é".repeat(60)}`;
    const lines = fold(long).split("\r\n");
    expect(lines.length).toBeGreaterThan(1);
    for (const l of lines) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75);
    expect(lines.map((l, i) => (i ? l.slice(1) : l)).join("")).toBe(long);
    for (const l of ics.split("\r\n")) expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75);
  });

  it("donne un nom de fichier sûr", () => {
    expect(icsFileName("Festa di u Legnu è di a Furesta")).toBe("festa-di-u-legnu-e-di-a-furesta.ics");
  });
});
