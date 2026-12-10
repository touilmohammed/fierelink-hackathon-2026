import { describe, expect, it } from "vitest";
import { aggregateTouristIndex, normalizeAgenda, normalizeLodging, parseLatLng, titleCase } from "./datacorsica";

describe("datacorsica", () => {
  it("lit les coordonnées texte", () => {
    expect(parseLatLng("41.627359, 9.293395")).toEqual({ lat: 41.627359, lng: 9.293395 });
    expect(parseLatLng("")).toBeNull();
  });

  it("remet les noms en casse lisible", () => {
    expect(titleCase("HÔTEL L'AIGLON-PORTO VECCHIO")).toBe("Hôtel L'Aiglon-Porto Vecchio");
  });

  it("normalise les hébergements classés", () => {
    const [p] = normalizeLodging([{
      nom_commercial: "HÔTEL LE VIZZAVONA", adresse: "Vizzavona", code_postal: "20219", commune: "VIVARIO",
      telephone: "0495000000", site_internet: "www.example.org", coordonnees: "42.113941, 9.119454",
    }]);
    expect(p).toMatchObject({
      source: "datacorsica", category: "hebergement", name: "Hôtel Le Vizzavona",
      address: "Vizzavona, 20219 Vivario", website: "https://www.example.org", lat: 42.113941,
    });
  });

  it("ignore les lignes sans coordonnées", () => {
    expect(normalizeLodging([{ nom_commercial: "X" }])).toEqual([]);
    expect(normalizeAgenda([{ uid: 1, title_fr: "Foire", firstdate_begin: "a", lastdate_end: "b" }])).toEqual([]);
  });

  describe("aggregateTouristIndex", () => {
    const center = { lat: 42.1674, lng: 9.2556 };
    const communes = [
      { code_officiel_commune_insee: "2B347", nom_francais: "Vezzani", nom_corse: "Vizzani" },
      { code_officiel_commune_insee: "2B341", nom_francais: "Venaco", nom_corse: "Venacu" },
      { code_officiel_commune_insee: "2B999", nom_francais: "Sans données" },
    ];
    const caps = [
      { codgeo: "2B347", libgeo: "Vezzani", htch15: 0, cpgeo15: 0, vv15: 0, rt15: 0 },
      { codgeo: "2B341", libgeo: "Venaco", htch15: 48, cpgeo15: 25, vv15: 0, rt15: 0 },
    ];

    it("additionne les lits de toutes les communes du rayon", () => {
      const idx = aggregateTouristIndex(center, 15000, 8, communes, caps);
      expect(idx.touristBeds).toBe(171); // un village sans lit ne donne plus 0
      expect(idx.potentialTourists).toBe(Math.round(171 * 0.95));
      expect(idx.communes[0]).toEqual({ insee: "2B341", nameFr: "Venaco", nameCo: "Venacu", beds: 171 });
      expect(idx.communes.find((c) => c.insee === "2B999")?.beds).toBe(0);
    });

    it("ne compte pas deux fois un hameau listé sous le code INSEE de sa commune", () => {
      const withHamlet = [
        { code_officiel_commune_insee: "2B354", nom_francais: "Tattone", nom_corse: "Tattò" },
        { code_officiel_commune_insee: "2B354", nom_francais: "Vivario", nom_corse: "Vivariu" },
      ];
      const idx = aggregateTouristIndex({ ...center, radius: 15000 } as typeof center, 15000, 7, withHamlet,
        [{ codgeo: "2B354", libgeo: "Vivario", htch15: 50, cpgeo15: 10, vv15: 0, rt15: 0 }]);
      expect(idx.communes).toEqual([{ insee: "2B354", nameFr: "Vivario", nameCo: "Vivariu", beds: idx.touristBeds }]);
      expect(idx.center).toEqual(center); // pas de paramètres de requête parasites dans la réponse
    });

    it("suit la saison", () => {
      expect(aggregateTouristIndex(center, 15000, 12, communes, caps).potentialTourists)
        .toBeLessThan(aggregateTouristIndex(center, 15000, 7, communes, caps).potentialTourists);
    });
  });
});
