import { describe, expect, it } from "vitest";
import fixture from "./__fixtures__/overpass.json";
import { buildOverpassQuery, categorizeOsmTags, normalizeOverpass, type OverpassResponse } from "./osm";

describe("osm", () => {
  it("normalise une réponse Overpass et ignore les lieux sans nom ou hors catégorie", () => {
    const pois = normalizeOverpass(fixture as unknown as OverpassResponse);
    expect(pois.map((p) => p.name)).toEqual([
      "Hôtel Beau Séjour", "U Castagnu", "Cascade du Voile de la Mariée", "Fromagerie Santini",
    ]);
  });

  it("utilise le centre des ways et compose l'adresse", () => {
    const [hotel, resto] = normalizeOverpass(fixture as unknown as OverpassResponse);
    expect(hotel).toMatchObject({ category: "hebergement", address: "Route Nationale, 20136 Bocognano", id: "osm:node/1" });
    expect(resto).toMatchObject({ category: "restauration", lat: 42.0782, lng: 9.0601, website: "https://example.org" });
  });

  it("catégorise les producteurs et activités", () => {
    expect(categorizeOsmTags({ shop: "cheese" })).toBe("producteur");
    expect(categorizeOsmTags({ tourism: "museum" })).toBe("activite");
    expect(categorizeOsmTags({ amenity: "parking" })).toBeNull();
  });

  it("construit une requête around avec rayon arrondi", () => {
    expect(buildOverpassQuery(42.07, 9.06, 5000.4)).toContain("around:5000,42.07,9.06");
  });
});
