import type { CategoryDef, Stand } from "@fierelink/shared";
import { describe, expect, it } from "vitest";
import { searchStands } from "./search";

const cats: CategoryDef[] = [
  { key: "terroir", labels: { fr: "Produits du terroir", en: "Local produce", co: "Prudutti di u locu" }, color: "#8b5a2b", icon: "cheese" },
  { key: "bois", labels: { fr: "Professionnels du bois", en: "Wood trades", co: "Prufessiunali di u legnu" }, color: "#4a6b2a", icon: "axe" },
];
let n = 0;
const stand = (name: string, over: Partial<Stand> = {}): Stand => ({
  id: String(++n), fairId: "f", siteId: "s", slot: null, name, category: "terroir", lat: 42, lng: 9,
  exhibitor: null, description: null, linearMeters: null, electricity: "none", powerW: null, barnum: "none", demonstration: null, ...over,
});

const stands = [
  stand("Fromages", { slot: "44" }),
  stand("Charcuterie", { slot: "35" }),
  stand("Scierie mobile", { slot: "P1", category: "bois", demonstration: "Sciage de grumes" }),
  stand("Spécialités alimentaires corses", { slot: "15/16" }),
  stand("Bijoux en argent et corail", { slot: "32" }),
];
const names = (q: string) => searchStands(stands, cats, q, "fr").map((h) => h.stand.name);

describe("searchStands", () => {
  it("ignore accents, majuscules et pluriel", () => {
    expect(names("FROMAGE")).toEqual(["Fromages"]);
    expect(names("specialite")).toEqual(["Spécialités alimentaires corses"]);
  });
  it("trouve un stand par son numéro, y compris sur plusieurs emplacements", () => {
    expect(names("35")).toEqual(["Charcuterie"]);
    expect(names("16")).toEqual(["Spécialités alimentaires corses"]);
    expect(names("p1")).toEqual(["Scierie mobile"]);
  });
  it("cherche dans les démonstrations et les catégories", () => {
    expect(names("sciage")).toEqual(["Scierie mobile"]);
    expect(names("bois")).toEqual(["Scierie mobile"]);
  });
  it("exige tous les mots et place le nom avant la catégorie", () => {
    expect(names("bijoux corail")).toEqual(["Bijoux en argent et corail"]);
    expect(names("bijoux fromage")).toEqual([]);
    expect(names("terroir")[0]).toBeDefined();
    expect(names("")).toEqual([]);
  });
});
