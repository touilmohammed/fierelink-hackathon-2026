import { ProgramItemInputSchema, addMinutes, durationMinutes, nowAndNext, programDays, sortProgram, toLocalDateTime } from "@fierelink/shared";
import { describe, expect, it } from "vitest";

const item = (title: string, start: string, end: string) => ({ title, start, end });
const items = [
  item("Concert", "2027-07-10T18:30", "2027-07-10T20:00"),
  item("Sciage", "2027-07-10T10:00", "2027-07-10T12:00"),
  item("Forge", "2027-07-10T10:30", "2027-07-10T11:30"),
  item("Ouverture", "2027-07-10T09:30", "2027-07-10T10:00"),
  item("Débardage", "2027-07-11T10:00", "2027-07-11T12:00"),
];

describe("programme", () => {
  it("trie chronologiquement et liste les jours", () => {
    expect(sortProgram(items).map((i) => i.title)).toEqual(["Ouverture", "Sciage", "Forge", "Concert", "Débardage"]);
    expect(programDays(items)).toEqual(["2027-07-10", "2027-07-11"]);
  });

  it("donne ce qui se passe maintenant et la suite de la journée", () => {
    const r = nowAndNext(items, "2027-07-10T10:45");
    expect(r.now.map((i) => i.title)).toEqual(["Sciage", "Forge"]);
    expect(r.next.map((i) => i.title)).toEqual(["Concert"]); // pas le lendemain
    expect(nowAndNext(items, "2027-07-10T10:00").now.map((i) => i.title)).toEqual(["Sciage"]); // l'ouverture vient de finir
    expect(nowAndNext(items, "2026-12-10T10:00")).toEqual({ now: [], next: [] }); // hors des jours de foire
  });

  it("valide les créneaux", () => {
    const base = { siteId: "00000000-0000-4000-8000-000000000001", title: "Forge", kind: "demonstration", lat: 42, lng: 9 };
    expect(ProgramItemInputSchema.safeParse({ ...base, start: "2027-07-10T10:00", end: "2027-07-10T11:00" }).success).toBe(true);
    expect(ProgramItemInputSchema.safeParse({ ...base, start: "2027-07-10T11:00", end: "2027-07-10T10:00" }).success).toBe(false);
    expect(ProgramItemInputSchema.safeParse({ ...base, start: "10/07 10h", end: "2027-07-10T11:00" }).success).toBe(false);
  });

  it("calcule durées et horaires", () => {
    expect(durationMinutes("2027-07-10T10:30", "2027-07-10T12:00")).toBe(90);
    expect(addMinutes("2027-07-10T23:30", 60)).toBe("2027-07-11T00:30");
    expect(toLocalDateTime(new Date(2027, 6, 10, 9, 5))).toBe("2027-07-10T09:05");
  });
});
