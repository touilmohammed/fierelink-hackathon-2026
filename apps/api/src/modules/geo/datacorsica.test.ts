import { describe, expect, it } from "vitest";
import { computeTouristIndex, normalizeAgenda, normalizeLodging, parseLatLng, titleCase } from "./datacorsica";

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

  it("calcule l'indice touristique selon la saison", () => {
    const cap = { codgeo: "2B341", libgeo: "Venaco", htch15: 48, cpgeo15: 25, vv15: 0, rt15: 0 };
    const aout = computeTouristIndex(cap, "Venacu", 8);
    expect(aout.touristBeds).toBe(171);
    expect(aout.potentialTourists).toBe(Math.round(171 * 0.95));
    expect(computeTouristIndex(cap, null, 12).potentialTourists).toBeLessThan(aout.potentialTourists);
  });
});
