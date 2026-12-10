import type { Poi } from "@fierelink/shared";
import { describe, expect, it } from "vitest";
import { dedupePois, sortByDistance } from "./dedupe";

const poi = (over: Partial<Poi>): Poi => ({
  id: "x", source: "osm", externalId: null, category: "restauration", name: "U Castagnu",
  lat: 42.0782, lng: 9.0601, address: null, phone: null, website: null, partner: false, ...over,
});

describe("dedupePois", () => {
  it("fusionne deux sources pour un même lieu et garde la plus prioritaire", () => {
    const out = dedupePois([
      poi({ id: "osm", source: "osm" }),
      poi({ id: "dt", source: "datatourisme", name: "U CASTAGNU !", lat: 42.0783 }),
    ]);
    expect(out.map((p) => p.id)).toEqual(["dt"]);
  });

  it("fusionne un même lieu saisi deux fois à ~100 m dans OSM", () => {
    expect(dedupePois([poi({ id: "a" }), poi({ id: "b", lat: 42.0791 })])).toHaveLength(1);
  });

  it("garde deux lieux homonymes éloignés", () => {
    expect(dedupePois([poi({ id: "a" }), poi({ id: "b", lat: 42.09 })])).toHaveLength(2);
  });

  it("trie par distance au centre", () => {
    const out = sortByDistance([poi({ id: "loin", lat: 42.2 }), poi({ id: "près" })], { lat: 42.078, lng: 9.06 });
    expect(out[0].id).toBe("près");
  });
});
