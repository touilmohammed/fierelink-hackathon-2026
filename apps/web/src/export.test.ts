import type { CategoryDef, Stand } from "@fierelink/shared";
import { describe, expect, it } from "vitest";
import { compareSlots, exportFileName, standsCsv } from "./export";

const cats: CategoryDef[] = [{ key: "artisanat-bois", labels: { fr: "Artisanat bois", en: "Woodcraft", co: "Artigianatu di legnu" }, color: "#8b5a2b", icon: "axe" }];
const stand = (over: Partial<Stand>): Stand => ({
  id: "x", fairId: "f", siteId: "s", slot: null, name: "Stand", category: "artisanat-bois", lat: 42.1676, lng: 9.2557,
  exhibitor: null, description: null, linearMeters: null, electricity: "none", powerW: null, barnum: "none", demonstration: null, ...over,
});

describe("standsCsv", () => {
  it("produit un CSV lisible par Excel français, trié par numéro du plan", () => {
    const csv = standsCsv([
      stand({ slot: "10", name: "Tourneur", linearMeters: 4.5, electricity: "220v", barnum: "needed" }),
      stand({ slot: "2", name: "Scieur", demonstration: "Sciage; démonstration \"live\"" }),
      stand({ slot: null, name: "Sans numéro" }),
    ], cats, "fr");
    expect(csv.startsWith("﻿N° plan;Stand;")).toBe(true);
    const lines = csv.trim().split("\r\n");
    expect(lines).toHaveLength(4);
    expect(lines[1]).toContain("2;Scieur;;Artisanat bois;;Non;;Non;\"Sciage; démonstration \"\"live\"\"\"");
    expect(lines[2]).toContain("10;Tourneur;;Artisanat bois;4,5;220 V;;À prêter;");
    expect(lines[3].startsWith(";Sans numéro")).toBe(true);
  });

  it("neutralise les formules saisies dans un nom", () => {
    expect(standsCsv([stand({ name: "=HYPERLINK(\"x\")" })], cats, "en")).toContain("'=HYPERLINK");
  });
});

describe("compareSlots / exportFileName", () => {
  it("trie 2 < 10 < 60/61 < sans numéro", () => {
    expect(["60/61", null, "10", "2"].sort(compareSlots)).toEqual(["2", "10", "60/61", null]);
  });
  it("donne un nom de fichier sans accents", () => {
    expect(exportFileName("Forêt de Padula (Noceta)")).toBe("stands-foret-de-padula-noceta.csv");
  });
});
