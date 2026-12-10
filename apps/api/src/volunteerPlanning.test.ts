import { buildPlanning, planningTotals, type Shift } from "@fierelink/shared";
import { describe, expect, it } from "vitest";

const shift = (id: string, timeSlot: Shift["timeSlot"], title: string, total: number, remaining: number): Shift => ({
  id, fairId: "f", title, zone: "z", timeSlot, requiredSkill: "cuisine", spotsTotal: total, spotsRemaining: remaining, publicFacing: false, tags: [],
});

describe("planning des bénévoles", () => {
  it("trie par créneau, sépare inscrits par l'appli et hors appli, compte les manques", () => {
    const rows = buildPlanning(
      [shift("b", "dimanche_matin", "Parking", 4, 1), shift("a", "vendredi_soir", "Montage", 8, 6)],
      [
        { shiftId: "b", firstName: "Paul", acceptedAt: "2026-12-10T10:00:00Z" },
        { shiftId: "b", firstName: "Anna", acceptedAt: "2026-12-10T09:00:00Z" },
      ],
    );
    expect(rows.map((r) => r.shift.id)).toEqual(["a", "b"]);
    expect(rows[1]).toMatchObject({ filled: 3, offApp: 1, missing: 1 });
    expect(rows[1].volunteers.map((v) => v.firstName)).toEqual(["Anna", "Paul"]);
    expect(rows[0]).toMatchObject({ filled: 2, offApp: 2, missing: 6 });
    expect(planningTotals(rows)).toEqual({ total: 12, filled: 5, missing: 7 });
  });
});
