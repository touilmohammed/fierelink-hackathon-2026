import { describe, expect, it } from "vitest";
import { formatDistance, shortSlot, weatherInfo } from "./lib";

describe("lib", () => {
  it("raccourcit les emplacements multiples", () => {
    expect(shortSlot("60/61/62")).toBe("60-62");
    expect(shortSlot("35")).toBe("35");
    expect(shortSlot(null)).toBe("");
  });

  it("formate les distances", () => {
    expect(formatDistance(847, "fr")).toBe("850 m");
    expect(formatDistance(2345, "fr")).toBe("2,3 km");
  });

  it("traduit les codes météo WMO", () => {
    expect(weatherInfo(0, "fr").text).toBe("Ensoleillé");
    expect(weatherInfo(61, "en").text).toBe("Rain");
    expect(weatherInfo(51, "fr").text).toBe("Bruine");
    expect(weatherInfo(95, "co").icon).toBe("storm");
  });
});

import { siteFromUrl, visitorUrl } from "./lib";

describe("liens QR code", () => {
  it("construit le lien visiteur d'un site, sans reprendre l'onglet organisateur", () => {
    expect(visitorUrl("https://fierelink.app/?x=1#organiser", "abc")).toBe("https://fierelink.app/?site=abc#plan");
    expect(visitorUrl("https://fierelink.app/?demo=sagra&now=x#organiser", "abc")).toBe("https://fierelink.app/?demo=sagra&site=abc#plan");
  });
  it("ignore un site inconnu", () => {
    expect(siteFromUrl("?site=b", ["a", "b"])).toBe("b");
    expect(siteFromUrl("?site=zzz", ["a", "b"])).toBe("a");
    expect(siteFromUrl("", ["a", "b"])).toBe("a");
  });
});

describe("newId", () => {
  it("produit un UUID v4, même sans crypto.randomUUID (HTTP sur le Wi-Fi local)", async () => {
    const { newId } = await import("./lib");
    const re = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
    expect(newId()).toMatch(re);
    const original = crypto.randomUUID;
    Object.defineProperty(crypto, "randomUUID", { value: undefined, configurable: true });
    try {
      const ids = new Set(Array.from({ length: 200 }, () => newId()));
      expect(ids.size).toBe(200);
      for (const id of ids) expect(id).toMatch(re);
    } finally {
      Object.defineProperty(crypto, "randomUUID", { value: original, configurable: true });
    }
  });
});
