import { describe, expect, it } from "vitest";
import { chooseWeatherMode, parseDaily } from "./weather";

const today = new Date("2026-12-10T09:00:00Z");

describe("chooseWeatherMode", () => {
  it("prévision si la foire est dans les 15 jours", () => {
    expect(chooseWeatherMode("2026-12-13", "2026-12-14", today)).toEqual({ kind: "forecast", start: "2026-12-13", end: "2026-12-14" });
  });

  it("tronque la fin à l'horizon de prévision", () => {
    expect(chooseWeatherMode("2026-12-20", "2026-12-30", today).end).toBe("2026-12-25");
  });

  it("repère de l'an dernier si la foire est lointaine", () => {
    expect(chooseWeatherMode("2027-02-14", "2027-02-15", today)).toEqual({ kind: "climate", start: "2026-02-14", end: "2026-02-15" });
  });

  it("archive sur les vraies dates si la foire est passée", () => {
    expect(chooseWeatherMode("2026-07-01", "2026-07-02", today)).toEqual({ kind: "climate", start: "2026-07-01", end: "2026-07-02" });
  });
});

describe("parseDaily", () => {
  it("aligne les tableaux Open-Meteo par jour", () => {
    const days = parseDaily({ daily: { time: ["2026-12-13"], weather_code: [3], temperature_2m_max: [12.5], precipitation_probability_max: [40], wind_gusts_10m_max: [62.3], relative_humidity_2m_min: [28] } });
    expect(days[0]).toEqual({ date: "2026-12-13", weatherCode: 3, tMax: 12.5, tMin: null, precipProbability: 40, precipMm: null, windGustMax: 62.3, humidityMin: 28 });
  });
});
