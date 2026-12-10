import { ShiftSchema, VolunteerRegistrationInputSchema, type VolunteerRegistrationInput } from "@fierelink/shared";
import { describe, expect, it } from "vitest";
import seedShifts from "../../../../../supabase/seed/demo-volunteers-shifts.json";
import { createVolunteerStore, getOrInitFairShifts, resetVolunteerStore } from "./mockData";
import { getPlanning, listVolunteers, registerVolunteer } from "./service";

const validRegistration: VolunteerRegistrationInput = {
  fairId: "festa-legnu-demo",
  lastName: "Luciani",
  firstName: "Ghjulia",
  age: 24,
  phone: "06 11 22 33 44",
  availabilities: ["samedi_matin"],
};

describe("volunteers registration", () => {
  it("valide le nom, le prénom, l'âge, le téléphone et les disponibilités", () => {
    expect(VolunteerRegistrationInputSchema.safeParse({ ...validRegistration, age: 17 }).success).toBe(false);
    expect(VolunteerRegistrationInputSchema.safeParse({ ...validRegistration, phone: "123" }).success).toBe(false);
    expect(VolunteerRegistrationInputSchema.safeParse(validRegistration).success).toBe(true);
  });

  it("enregistre les bénévoles par foire, du plus récent au plus ancien", async () => {
    const store = createVolunteerStore();
    const first = await registerVolunteer(store, validRegistration);
    const second = await registerVolunteer(store, { ...validRegistration, firstName: "Matteo" });

    expect(first.id).toBeTruthy();
    expect(first.createdAt).toBeTruthy();
    expect((await listVolunteers(store, validRegistration.fairId)).map((v) => v.id)).toEqual([second.id, first.id]);
    expect(await listVolunteers(store, "another-fair")).toEqual([]);
  });

  it("garde les créneaux de planning sans affecter automatiquement les bénévoles", async () => {
    const store = createVolunteerStore();
    await registerVolunteer(store, validRegistration);

    const planning = getPlanning(store, validRegistration.fairId);
    expect(planning.rows.length).toBeGreaterThan(0);
    expect(planning.rows.every((row) => row.volunteers.length === 0)).toBe(true);
    expect(getOrInitFairShifts(store, validRegistration.fairId)).toHaveLength(planning.rows.length);
  });

  it("réinitialise les inscriptions et les copies locales des créneaux", async () => {
    const store = createVolunteerStore();
    await registerVolunteer(store, validRegistration);
    getOrInitFairShifts(store, validRegistration.fairId);

    await resetVolunteerStore(store);

    expect(await listVolunteers(store, validRegistration.fairId)).toEqual([]);
    expect(store.shiftsByFair.size).toBe(0);
  });

  it("valide le jeu de créneaux de démonstration et ne contient pas de coordonnées personnelles", () => {
    expect(seedShifts.shifts.length).toBeGreaterThanOrEqual(5);
    for (const shift of seedShifts.shifts) {
      expect(() => ShiftSchema.parse(shift)).not.toThrow();
    }
    expect(JSON.stringify(seedShifts)).not.toMatch(/@|\b0[67](\s?\d{2}){4}\b/);
  });
});
