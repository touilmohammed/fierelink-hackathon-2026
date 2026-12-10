import { VolunteerRegistrationInputSchema } from "@fierelink/shared";
import { describe, expect, it } from "vitest";
import { createVolunteerStore } from "./mockData";
import { listVolunteers, registerVolunteer } from "./service";

describe("volunteers registration", () => {
  it("valide le nom, prénom, âge >= 18 ans, téléphone et disponibilités", () => {
    const underage = VolunteerRegistrationInputSchema.safeParse({
      fairId: "festa-legnu-demo",
      lastName: "Luciani",
      firstName: "Lisandru",
      age: 17,
      phone: "06 12 34 56 78",
      availabilities: ["samedi_matin"],
    });
    expect(underage.success).toBe(false);

    const invalidPhone = VolunteerRegistrationInputSchema.safeParse({
      fairId: "festa-legnu-demo",
      lastName: "Luciani",
      firstName: "Lisandru",
      age: 20,
      phone: "123",
      availabilities: ["samedi_matin"],
    });
    expect(invalidPhone.success).toBe(false);

    const valid = VolunteerRegistrationInputSchema.safeParse({
      fairId: "festa-legnu-demo",
      lastName: "Luciani",
      firstName: "Lisandru",
      age: 18,
      phone: "06 12 34 56 78",
      availabilities: ["samedi_matin", "dimanche_aprem"],
    });
    expect(valid.success).toBe(true);
  });

  it("enregistre un bénévole et permet aux admins de lister les inscrits", () => {
    const store = createVolunteerStore();

    const first = registerVolunteer(store, {
      fairId: "festa-legnu-demo",
      lastName: "Albertini",
      firstName: "Ghjulia",
      age: 24,
      phone: "06 11 22 33 44",
      availabilities: ["samedi_matin"],
    });

    const second = registerVolunteer(store, {
      fairId: "festa-legnu-demo",
      lastName: "Rossi",
      firstName: "Matteo",
      age: 29,
      phone: "+33 6 55 66 77 88",
      availabilities: ["vendredi_soir", "samedi_aprem"],
    });

    expect(first.id).toBeTruthy();
    expect(first.createdAt).toBeTruthy();

    const list = listVolunteers(store, "festa-legnu-demo");
    expect(list.map((v) => v.id)).toEqual([second.id, first.id]);
    expect(list[0].phone).toBe("+33 6 55 66 77 88");
  });
});
