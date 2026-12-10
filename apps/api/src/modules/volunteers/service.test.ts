import { ShiftSchema, VolunteerProfileInputSchema, type Shift } from "@fierelink/shared";
import { describe, expect, it } from "vitest";
import seedShifts from "../../../../../supabase/seed/demo-volunteers-shifts.json";
import { createVolunteerStore } from "./mockData";
import {
  VolunteerConflictError,
  acceptMission,
  computeTopMatchesFallback,
  getPassByAccessToken,
  registerAndMatch,
} from "./service";

const sampleShifts: Shift[] = [
  {
    id: "shift-1",
    fairId: "demo",
    title: "Guichet entrée & remise des badges",
    zone: "Zone Entrée",
    timeSlot: "samedi_matin",
    requiredSkill: "accueil_badges",
    spotsTotal: 4,
    spotsRemaining: 4,
    publicFacing: true,
    tags: ["accueil", "public"],
  },
  {
    id: "shift-2",
    fairId: "demo",
    title: "Buvette centrale Vezzani",
    zone: "Place du village",
    timeSlot: "samedi_aprem",
    requiredSkill: "bar_buvette",
    spotsTotal: 4,
    spotsRemaining: 2,
    publicFacing: true,
    tags: ["convivialite"],
  },
  {
    id: "shift-3",
    fairId: "demo",
    title: "Montage barnums & stands artisans",
    zone: "Zone Padula",
    timeSlot: "vendredi_soir",
    requiredSkill: "montage_barnums",
    spotsTotal: 5,
    spotsRemaining: 1,
    publicFacing: false,
    tags: ["logistique"],
  },
  {
    id: "shift-4",
    fairId: "demo",
    title: "Parking & filtrage véhicules",
    zone: "Entrée village",
    timeSlot: "dimanche_matin",
    requiredSkill: "parking_securite",
    spotsTotal: 4,
    spotsRemaining: 0,
    publicFacing: true,
    tags: ["circulation"],
  },
  {
    id: "shift-5",
    fairId: "demo",
    title: "Aide restauration & produits corses",
    zone: "Espace Gastronomie",
    timeSlot: "dimanche_aprem",
    requiredSkill: "cuisine",
    spotsTotal: 4,
    spotsRemaining: 3,
    publicFacing: false,
    tags: ["terroir"],
  },
];

describe("volunteers validation & fallback matching", () => {
  it("refuse les personnes de moins de 18 ans (bénévoles majeurs uniquement)", () => {
    const underage = VolunteerProfileInputSchema.safeParse({
      fairId: "demo",
      firstName: "Lisandru",
      age: 17,
      skills: ["accueil_badges"],
      availabilities: ["samedi_matin"],
      languages: ["fr"],
    });
    expect(underage.success).toBe(false);

    const adult = VolunteerProfileInputSchema.safeParse({
      fairId: "demo",
      firstName: "Lisandru",
      age: 18,
      skills: ["accueil_badges"],
      availabilities: ["samedi_matin"],
      languages: ["fr"],
    });
    expect(adult.success).toBe(true);
  });

  it("calcule le Top 3 en fallback TS avec les mêmes règles que Python", () => {
    const matches = computeTopMatchesFallback(
      {
        skills: ["bar_buvette", "cuisine"],
        availabilities: ["vendredi_soir", "samedi_matin", "samedi_aprem", "dimanche_aprem"],
        interests: ["terroir"],
        languages: ["fr", "co"],
      },
      sampleShifts,
    );

    expect(matches.map((m) => m.shift.id)).toEqual(["shift-5", "shift-2", "shift-1"]);
    expect(matches.map((m) => m.score)).toEqual([91, 83, 55]);
    for (const m of matches) {
      expect(m.matchReason.endsWith(".")).toBe(true);
    }
  });

  it("bascule automatiquement sur le fallback TS si le service Python est inaccessible", async () => {
    const store = createVolunteerStore();
    const res = await registerAndMatch(
      store,
      {
        fairId: "festa-legnu-demo",
        firstName: "Ghjulia",
        age: 23,
        skills: ["accueil_badges"],
        availabilities: ["samedi_matin"],
        interests: [],
        languages: ["fr", "co"],
      },
      "http://127.0.0.1:59999", // port fermé -> erreur réseau immédiate
    );

    expect(res.source).toBe("fallback_ts");
    expect(res.matches.length).toBeGreaterThan(0);
    expect(res.matches.length).toBeLessThanOrEqual(3);
  });

  it("accepte une mission, décrémente les places et restitue le pass via accessToken", async () => {
    const store = createVolunteerStore();
    const reg = await registerAndMatch(
      store,
      {
        fairId: "festa-legnu-demo",
        firstName: "Matteo",
        age: 26,
        skills: ["animation"],
        availabilities: ["samedi_matin"],
        interests: [],
        languages: ["fr"],
      },
      "http://127.0.0.1:59999",
    );

    const chosen = reg.matches[0];
    const initialRemaining = chosen.shift.spotsRemaining;

    const pass = acceptMission(store, {
      fairId: "festa-legnu-demo",
      volunteerId: reg.volunteer.id,
      accessToken: reg.volunteer.accessToken,
      shiftId: chosen.shift.id,
      matchScore: chosen.score,
      matchReason: chosen.matchReason,
    });

    expect(pass.shift.spotsRemaining).toBe(initialRemaining - 1);
    expect(pass.assignment.status).toBe("accepted");

    const loaded = getPassByAccessToken(store, reg.volunteer.accessToken);
    expect(loaded.volunteer.firstName).toBe("Matteo");
    expect(loaded.shift.id).toBe(chosen.shift.id);
  });

  it("refuse l'acceptation d'un créneau complet", async () => {
    const store = createVolunteerStore();
    store.shiftsByFair.set("custom-fair", [
      { ...sampleShifts[3], fairId: "custom-fair", spotsRemaining: 0 },
    ]);

    const reg = await registerAndMatch(
      store,
      {
        fairId: "custom-fair",
        firstName: "Carla",
        age: 22,
        skills: ["parking_securite"],
        availabilities: ["dimanche_matin"],
        interests: [],
        languages: ["fr"],
      },
      "http://127.0.0.1:59999",
    );

    expect(reg.matches).toEqual([]);
    expect(() =>
      acceptMission(store, {
        fairId: "custom-fair",
        volunteerId: reg.volunteer.id,
        accessToken: reg.volunteer.accessToken,
        shiftId: "shift-4",
        matchScore: 50,
        matchReason: "Test",
      }),
    ).toThrow(VolunteerConflictError);
  });

  it("valide le fichier seed demo-volunteers-shifts.json avec ShiftSchema", () => {
    expect(seedShifts.shifts.length).toBeGreaterThanOrEqual(5);
    for (const shift of seedShifts.shifts) {
      expect(() => ShiftSchema.parse(shift)).not.toThrow();
    }
    const raw = JSON.stringify(seedShifts);
    expect(raw).not.toMatch(/@|\b0[67](\s?\d{2}){4}\b/);
  });
});
