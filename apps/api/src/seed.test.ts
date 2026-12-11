/** Vérifie que le jeu de démo reste cohérent avec les schémas et le modèle de foire. */
import { FairSiteInputSchema, StandInputSchema, ZoneInputSchema, getTemplate } from "@fierelink/shared";
import { describe, expect, it } from "vitest";
import seed from "../../../supabase/seed/demo-festa-legnu.json";
import { haversineM } from "./lib/geo";

describe("jeu de démo de la Festa di u Legnu", () => {
  const sites = seed.sites.map((s) => ({ ...FairSiteInputSchema.parse(s), id: s.id }));

  it("valide stands et zones avec les schémas partagés", () => {
    for (const s of seed.stands) expect(() => StandInputSchema.parse(s)).not.toThrow();
    for (const z of seed.zones) expect(() => ZoneInputSchema.parse(z)).not.toThrow();
  });

  it("n'utilise que des catégories et des zones du modèle", () => {
    const template = getTemplate(seed.fair.templateId)!;
    expect(template.id).toBe("foire-rurale-corse");
    const keys = new Set(template.categories.map((c) => c.key));
    expect(seed.stands.filter((s) => !keys.has(s.category))).toEqual([]);
    expect(seed.zones.filter((z) => !template.zoneTypes.includes(z.type as never))).toEqual([]);
  });

  it("a des emplacements uniques par site et des stands proches de leur site", () => {
    for (const site of sites) {
      const stands = seed.stands.filter((s) => s.siteId === site.id);
      expect(stands.length).toBeGreaterThan(0);
      expect(new Set(stands.map((s) => s.slot)).size).toBe(stands.length);
      for (const s of stands) expect(haversineM(site, s)).toBeLessThan(300);
    }
  });

  it("a un programme cohérent : dates de la foire, stand ou zone existant sur le même site", () => {
    expect(seed.program.length).toBeGreaterThan(10);
    for (const p of seed.program) {
      expect(p.start.slice(0, 10) >= seed.fair.startDate && p.end.slice(0, 10) <= seed.fair.endDate, p.title).toBe(true);
      expect(p.end > p.start, p.title).toBe(true);
      if ("standSlot" in p) expect(seed.stands.some((s) => s.siteId === p.siteId && s.slot === p.standSlot), p.title).toBe(true);
      else expect(seed.zones.some((z) => z.siteId === p.siteId && z.type === (p as { zoneType: string }).zoneType), p.title).toBe(true);
    }
  });

  it("ne contient aucune donnée personnelle", () => {
    const text = JSON.stringify(seed);
    expect(seed.stands.every((s) => s.exhibitor === null)).toBe(true);
    expect(text).not.toMatch(/@|\b0[67](\s?\d{2}){4}\b|\b\d{14}\b/); // e-mail, portable, SIRET
  });
});
