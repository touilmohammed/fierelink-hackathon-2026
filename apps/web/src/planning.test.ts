import { buildPlanning, type Shift } from "@fierelink/shared";
import { describe, expect, it } from "vitest";
import { joinUrl, planningCsv, volunteerChecks } from "./planning";

const S1 = "00000000-0000-4000-8000-000000000001";
const S2 = "00000000-0000-4000-8000-000000000002";
const shift = (id: string, siteId: string, title: string, timeSlot: Shift["timeSlot"], total: number, remaining: number): Shift => ({
  id, fairId: "f", siteId, title, zone: "Place", timeSlot, requiredSkill: "cuisine", spotsTotal: total, spotsRemaining: remaining, publicFacing: true, tags: [],
});
const rows = buildPlanning(
  [shift("a", S1, "Buvette", "samedi_aprem", 6, 4), shift("b", S1, "Parking", "dimanche_matin", 4, 3), shift("c", S2, "Montage", "vendredi_soir", 2, 0)],
  [{ shiftId: "a", firstName: "=Lucia", acceptedAt: "2026-12-10T10:00:00Z" }],
);

describe("planning bénévoles (organisateur)", () => {
  it("signale les places à pourvoir du site et le poste le plus urgent", () => {
    const [item] = volunteerChecks(rows, S1, "fr");
    expect(item).toMatchObject({ level: "warn", share: true });
    expect(item.text).toBe("7 places de bénévoles à pourvoir sur ce site (le plus urgent : Parking, dimanche matin, 3 places).");
    expect(volunteerChecks(rows, S2, "fr")[0]).toMatchObject({ level: "ok" });
    expect(volunteerChecks(null, S1, "fr")).toEqual([]);
  });

  it("exporte un CSV pour Excel, formules neutralisées", () => {
    const csv = planningCsv(rows, "fr");
    expect(csv.startsWith("﻿Créneau;Poste;")).toBe(true);
    const lines = csv.trim().split("\r\n");
    expect(lines).toHaveLength(4);
    expect(lines[1]).toBe("Vendredi soir;Montage;Place;2;2;0;;2");
    expect(lines[2]).toBe("Samedi après-midi;Buvette;Place;6;2;4;'=Lucia;1");
  });

  it("construit le lien d'inscription sur la même origine", () => {
    expect(joinUrl("http://192.168.1.10:3000/?site=x#organiser", "festa-legnu-demo")).toBe("http://192.168.1.10:3000/join/festa-legnu-demo");
  });
});
