/**
 * Sprint 1.1 — vérifie le critère d'acceptation M3 (≥ 15 POI cohérents)
 * sur les foires de démo, avec OSM seul. Usage : npm run check:poi -w @fierelink/api
 */
import { dedupePois } from "../src/modules/geo/dedupe";
import { fetchOsmPois } from "../src/modules/geo/osm";

const FAIRS = [
  { name: "Bocognano", lat: 42.0786, lng: 9.0606 },
  { name: "Venaco", lat: 42.2317, lng: 9.1736 },
  { name: "Porto-Vecchio", lat: 41.5911, lng: 9.2794 },
];
const RADII = [5000, 10000];

for (const fair of FAIRS) {
  for (const radius of RADII) {
    try {
      const pois = dedupePois(await fetchOsmPois(fair.lat, fair.lng, radius));
      const byCat = Object.groupBy(pois, (p) => p.category);
      const detail = Object.entries(byCat).map(([c, l]) => `${c}=${l?.length}`).join(" ");
      console.log(`${fair.name.padEnd(14)} r=${String(radius / 1000).padStart(2)}km  total=${String(pois.length).padStart(3)} ${pois.length >= 15 ? "OK " : "KO "} ${detail}`);
    } catch (e) {
      console.log(`${fair.name} r=${radius}: erreur ${(e as Error).message}`);
    }
    await new Promise((r) => setTimeout(r, 2000)); // courtoisie envers Overpass
  }
}
