import type { FairWeather, WeatherDay } from "@fierelink/shared";
import { describe, expect, it } from "vitest";
import { weatherAlerts } from "./weatherAlerts";

const day = (over: Partial<WeatherDay>): WeatherDay => ({
  date: "2027-07-10", weatherCode: 0, tMax: 25, tMin: 14, precipProbability: 0, precipMm: null, windGustMax: 20, humidityMin: 50, ...over,
});
const w = (kind: FairWeather["kind"], ...days: WeatherDay[]): FairWeather => ({ kind, days });
const ids = (items: { id: string; level: string }[]) => items.map((i) => `${i.id}:${i.level}`);

describe("weatherAlerts", () => {
  it("prévision calme en village : une seule ligne rassurante", () => {
    expect(ids(weatherAlerts(w("forecast", day({})), { forest: false }, "2027-07-10", "fr"))).toEqual(["calm:ok"]);
  });

  it("vent fort, chaleur, pluie : alertes datées", () => {
    const items = weatherAlerts(w("forecast", day({ windGustMax: 72.4, tMax: 34 }), day({ date: "2027-07-11", precipProbability: 80 })), { forest: false }, "2027-07-10", "fr");
    expect(ids(items)).toEqual(["gust:warn", "heat:warn", "rain:warn"]);
    expect(items[0].text).toContain("72 km/h (samedi 10)");
    expect(items[2].text).toContain("dimanche 11");
  });

  it("forêt en été : risque incendie quand chaleur, air sec et vent se cumulent", () => {
    const items = weatherAlerts(w("forecast", day({ tMax: 31, humidityMin: 25, windGustMax: 45 })), { forest: true }, "2027-07-10", "fr");
    expect(ids(items)).toEqual(["gust:info", "heat:info", "fire:warn", "fireSeason:info"]);
  });

  it("repère de l'an dernier : jamais d'alerte rouge, et le dit", () => {
    const items = weatherAlerts(w("climate", day({ windGustMax: 80 })), { forest: true }, "2027-07-10", "fr");
    expect(ids(items)).toEqual(["gust:info", "fireSeason:info"]);
    expect(items[0].text.startsWith("L'an dernier")).toBe(true);
  });

  it("anciennes données sans rafales ni humidité : pas d'erreur", () => {
    const old = { date: "2027-07-10", weatherCode: 0, tMax: 25, tMin: 14, precipProbability: null, precipMm: 0 } as WeatherDay;
    expect(() => weatherAlerts(w("climate", old), { forest: true }, "2027-07-10", "fr")).not.toThrow();
    expect(weatherAlerts(null, { forest: false }, "2027-07-10", "fr")).toEqual([]);
  });
});
