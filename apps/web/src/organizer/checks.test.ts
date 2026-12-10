import { describe, expect, it } from "vitest";
import { daysUntil, fairStatus } from "./checks";

const at = (iso: string) => new Date(`${iso}T09:00:00`);

describe("compte à rebours et statut d'une foire", () => {
  it("compte les jours avant l'ouverture", () => {
    expect(daysUntil("2027-07-10", "2027-07-11", at("2027-07-03"))).toBe(7);
    expect(daysUntil("2027-07-10", "2027-07-11", at("2027-07-09"))).toBe(1);
    expect(fairStatus("2027-07-10", "2027-07-11", at("2027-07-03"))).toBe("upcoming");
  });
  it("en cours du premier au dernier jour", () => {
    expect(daysUntil("2027-07-10", "2027-07-11", at("2027-07-10"))).toBe(0);
    expect(fairStatus("2027-07-10", "2027-07-11", at("2027-07-11"))).toBe("live");
  });
  it("terminée le lendemain", () => {
    expect(fairStatus("2027-07-10", "2027-07-11", at("2027-07-12"))).toBe("past");
  });
  it("traverse un changement d'heure sans décalage", () => {
    expect(daysUntil("2027-04-01", "2027-04-02", at("2027-03-20"))).toBe(12);
  });
});
