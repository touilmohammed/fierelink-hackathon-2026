import type { AccessPoint, Zone } from "@fierelink/shared";
import { describe, expect, it } from "vitest";
import { accessChecklist } from "./logistics";

const pt = (kind: AccessPoint["kind"], distanceM: number, name: string | null = null): AccessPoint =>
  ({ id: `${kind}-${distanceM}`, kind, name, lat: 42, lng: 9, distanceM, capacity: null });
const zone = (type: Zone["type"]): Zone =>
  ({ id: type, fairId: "f", siteId: "s", type, label: null, shape: { kind: "circle", lat: 42, lng: 9, radiusM: 10 } });

describe("accessChecklist", () => {
  it("signale les manques d'un village de montagne (cas Vezzani)", () => {
    const items = accessChecklist([pt("train_station", 7300, "Vivario"), pt("drinking_water", 300)], [], "fr");
    const warns = items.filter((i) => i.level === "warn").map((i) => i.id);
    expect(warns).toEqual(expect.arrayContaining(["secours", "dae", "parking", "toilets", "accueil"]));
    expect(items.find((i) => i.id === "train")?.text).toContain("Vivario à 7,3 km");
    expect(items[0].level).toBe("warn"); // les points à traiter d'abord
  });

  it("propose d'ajouter la zone correspondante", () => {
    const items = accessChecklist([], [], "fr");
    expect(items.find((i) => i.id === "parking")?.action).toBe("parking");
  });

  it("ne réclame plus ce qui est déjà placé", () => {
    const items = accessChecklist([pt("defibrillator", 800)], [zone("secours"), zone("parking"), zone("toilettes"), zone("accueil")], "fr");
    expect(items.filter((i) => i.level === "warn").map((i) => i.id)).toEqual(["water"]);
    expect(items.find((i) => i.id === "parking")?.level).toBe("ok");
  });
});

describe("accessChecklist pendant le chargement", () => {
  it("n'affirme aucun manque d'équipement tant que la recherche n'a pas abouti", () => {
    const items = accessChecklist(null, [], "fr");
    expect(items.map((i) => i.id)).toEqual(["secours", "accueil", "pending"]);
    expect(accessChecklist(null, [], "fr", "failed").at(-1)?.text).toContain("indisponibles");
  });
});

import { eventConflicts } from "./logistics";

describe("eventConflicts", () => {
  const ev = (title: string, start: string, end: string, city: string | null = "Venaco") =>
    ({ id: title, title, start: `${start}T10:00:00+02:00`, end: `${end}T18:00:00+02:00`, city, lat: 42, lng: 9, url: null });
  it("ne garde que les événements qui chevauchent les dates de la foire", () => {
    const items = eventConflicts([ev("Concert", "2027-07-11", "2027-07-11"), ev("Rando", "2027-07-20", "2027-07-20"), ev("Expo", "2027-06-01", "2027-09-30", null)], "2027-07-10", "2027-07-11", "fr");
    expect(items[0].text).toContain("2 autres événements");
    expect(items[0].text).toContain("Concert (Venaco), Expo");
    expect(items[0].text).not.toContain("Rando");
  });
  it("le dit quand il n'y a rien, et se tait si l'agenda est indisponible", () => {
    expect(eventConflicts([], "2027-07-10", "2027-07-11", "fr")[0].text).toContain("Aucun autre événement");
    expect(eventConflicts(null, "2027-07-10", "2027-07-11", "fr")).toEqual([]);
  });
});
