import { describe, expect, it } from "vitest";
import { parseBan, parseNominatim } from "./geocode";

describe("geocode parsers", () => {
  it("lit le GeoJSON de la BAN (lng, lat)", () => {
    const out = parseBan({ features: [{ geometry: { coordinates: [9.06, 42.08] }, properties: { label: "Bocognano", citycode: "2A040" } }] });
    expect(out).toEqual([{ label: "Bocognano", lat: 42.08, lng: 9.06, citycode: "2A040", source: "ban" }]);
  });

  it("convertit les coordonnées texte de Nominatim", () => {
    expect(parseNominatim([{ display_name: "Venaco", lat: "42.23", lon: "9.17" }])[0]).toMatchObject({ lat: 42.23, lng: 9.17 });
  });
});
