import { describe, expect, it } from "vitest";
import { accessKind, buildAccessQuery, normalizeAccess } from "./access";

const center = { lat: 42.1676, lng: 9.2557 };
const node = (id: number, lat: number, lng: number, tags: Record<string, string>) => ({ type: "node" as const, id, lat, lon: lng, tags });

describe("access", () => {
  it("reconnaît les types utiles", () => {
    expect(accessKind({ railway: "halt" })).toBe("train_station");
    expect(accessKind({ emergency: "defibrillator" })).toBe("defibrillator");
    expect(accessKind({ amenity: "parking" })).toBe("parking");
    expect(accessKind({ amenity: "bench" })).toBeNull();
  });

  it("cherche les gares plus loin que les toilettes", () => {
    const q = buildAccessQuery(42.1, 9.2);
    expect(q).toContain('nwr(around:15000,42.1,9.2)["railway"');
    expect(q).toContain('nwr(around:2000,42.1,9.2)["amenity"="toilets"]');
  });

  it("garde les 3 plus proches par type, avec la distance", () => {
    const parkings = [0.001, 0.002, 0.003, 0.004].map((d, i) => node(i, center.lat + d, center.lng, { amenity: "parking", capacity: "40" }));
    const out = normalizeAccess({ elements: [...parkings, node(9, 42.20, 9.17, { railway: "station", name: "Vivario" })] }, center);
    expect(out.filter((p) => p.kind === "parking").map((p) => p.id)).toEqual(["osm:node/0", "osm:node/1", "osm:node/2"]);
    expect(out.find((p) => p.kind === "parking")).toMatchObject({ capacity: 40, distanceM: 111 });
    expect(out.find((p) => p.kind === "train_station")?.name).toBe("Vivario");
  });

  it("écarte ce qui dépasse le rayon du type", () => {
    const farToilets = node(1, center.lat + 0.05, center.lng, { amenity: "toilets" }); // ~5,6 km > 2 km
    expect(normalizeAccess({ elements: [farToilets] }, center)).toEqual([]);
  });
});
