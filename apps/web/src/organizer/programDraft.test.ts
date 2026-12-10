import { ProgramItemInputSchema, type Stand, type Zone } from "@fierelink/shared";
import { describe, expect, it } from "vitest";
import { draftFromItem, draftToInput, fairDays, placeAt } from "./programDraft";

const stand = { id: "s1", siteId: "x", name: "Forge", slot: "20", lat: 42.0, lng: 9.0 } as Stand;
const zone: Zone = { id: "z1", fairId: "f", siteId: "x", type: "concerts", label: "Place du village", shape: { kind: "circle", lat: 42.001, lng: 9.0, radiusM: 30 } };

describe("programme organisateur", () => {
  it("liste les jours de la foire, fin incluse, y compris en changeant de mois", () => {
    expect(fairDays("2027-07-10", "2027-07-11")).toEqual(["2027-07-10", "2027-07-11"]);
    expect(fairDays("2027-06-30", "2027-07-01")).toEqual(["2027-06-30", "2027-07-01"]);
  });

  it("rattache le point touché au stand proche, sinon à la zone, sinon à rien", () => {
    const name = (z: Zone) => z.label ?? z.type;
    expect(placeAt({ lat: 42.00005, lng: 9.0 }, [stand], [zone], name)).toMatchObject({ standId: "s1", placeLabel: "20 · Forge" });
    expect(placeAt({ lat: 42.001, lng: 9.0001 }, [stand], [zone], name)).toMatchObject({ standId: null, placeLabel: "Place du village" });
    expect(placeAt({ lat: 42.01, lng: 9.0 }, [stand], [zone], name)).toMatchObject({ standId: null, placeLabel: null });
  });

  it("aller-retour brouillon ↔ créneau, validé par le schéma partagé", () => {
    const input = draftToInput({ kind: "concert", lat: 42, lng: 9, day: "2027-07-10", hour: 18, minute: 30, duration: 90, title: "Chants" }, "00000000-0000-4000-8000-000000000001");
    expect(input).toMatchObject({ start: "2027-07-10T18:30", end: "2027-07-10T20:00" });
    const item = { ...ProgramItemInputSchema.parse(input), id: "p1", fairId: "demo" };
    expect(draftFromItem(item)).toMatchObject({ day: "2027-07-10", hour: 18, minute: 30, duration: 90 });
    expect(draftToInput({ kind: "concert" }, "x")).toBeNull();
  });
});
