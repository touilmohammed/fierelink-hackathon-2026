import { describe, expect, it } from "vitest";
import { haversineM, isInCorsica, normalizeName } from "./geo";

describe("geo", () => {
  it("détecte la Corse pour activer les sources régionales", () => {
    expect(isInCorsica({ lat: 42.1674, lng: 9.2556 })).toBe(true); // Vezzani
    expect(isInCorsica({ lat: 43.3188, lng: 11.3308 })).toBe(false); // Sienne
    expect(isInCorsica({ lat: 48.5734, lng: 7.7521 })).toBe(false); // Strasbourg
  });

  it("calcule une distance plausible", () => {
    expect(Math.round(haversineM({ lat: 42.1674, lng: 9.2556 }, { lat: 42.1797, lng: 9.2212 }) / 100) / 10).toBeCloseTo(3.1, 0);
  });

  it("normalise les noms", () => {
    expect(normalizeName("  Hôtel L'Aiglon ")).toBe("hotel l aiglon");
  });
});
