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
    expect(weatherInfo(95, "co").icon).toBe("⛈️");
  });
});
