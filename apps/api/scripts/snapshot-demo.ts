/**
 * Enregistre les réponses des APIs externes pour les sites de la foire de démo,
 * avec exactement les mêmes clés de cache que l'API (on passe par les vraies routes).
 * Usage : npm run snapshot:demo -w @fierelink/api   (à relancer la veille de la démo)
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import festa from "../../../supabase/seed/demo-festa-legnu.json";
import sagra from "../../../supabase/seed/demo-sagra-barbagia.json";
import { createApp } from "../src/app";
import { MemoryCache } from "../src/lib/cache";
import { isInCorsica } from "../src/lib/geo";

const POI_RADIUS_M = 10_000; // identique au front (App.tsx)
const cache = new MemoryCache();
const server = createApp(cache).listen(0);
const base = `http://localhost:${(server.address() as AddressInfo).port}/api/geo`;
// Foires de démo : Festa di u Legnu (Corse) et Sagra (Sardaigne, fictive, ?demo=sagra).
const SEEDS = [festa, sagra];
const allSites = SEEDS.flatMap((seed) => seed.sites);

const urls = SEEDS.flatMap((seed) => seed.sites.flatMap((s) => {
  const month = Number(seed.fair.startDate.slice(5, 7));
  return [
    `${base}/poi?lat=${s.lat}&lng=${s.lng}&radius=${POI_RADIUS_M}`,
    `${base}/weather?lat=${s.lat}&lng=${s.lng}&start=${seed.fair.startDate}&end=${seed.fair.endDate}`,
    `${base}/access?lat=${s.lat}&lng=${s.lng}`,
    // Sources régionales (data.corsica) : en Corse seulement, ailleurs l'API répond 404.
    ...(isInCorsica(s) ? [
      `${base}/tourist-index?lat=${s.lat}&lng=${s.lng}&month=${month}`,
      `${base}/events?lat=${s.lat}&lng=${s.lng}`,
      `${base}/events?lat=${s.lat}&lng=${s.lng}&from=${seed.fair.startDate}`, // liste organisateur : événements aux mêmes dates
    ] : []),
  ];
}));

let failures = 0;
for (const url of urls) {
  let res = await fetch(url);
  // Overpass est souvent saturé : quelques relances espacées avant d'abandonner.
  for (let attempt = 1; attempt <= 3 && !res.ok; attempt++) {
    console.log(`… ${res.status} ${url.replace(base, "")}, nouvelle tentative ${attempt}`);
    await new Promise((r) => setTimeout(r, 4000 * attempt));
    res = await fetch(url);
  }
  if (!res.ok) failures++;
  console.log(res.ok ? "OK " : "KO ", res.status, url.replace(base, ""));
}

// /poi répond 200 même si Overpass est tombé (data.corsica seul) : on relance jusqu'à avoir OSM.
const hasOsm = (s: { lat: number; lng: number }) =>
  Object.keys(cache.entries()).some((k) => k.startsWith(`poi:osm:${s.lat.toFixed(3)},${s.lng.toFixed(3)}:`));
for (const s of allSites) {
  for (let attempt = 1; attempt <= 4 && !hasOsm(s); attempt++) {
    console.log(`OSM manquant pour ${s.name}, nouvelle tentative ${attempt}…`);
    await new Promise((r) => setTimeout(r, 3000));
    await fetch(`${base}/poi?lat=${s.lat}&lng=${s.lng}&radius=${POI_RADIUS_M}`);
  }
  if (!hasOsm(s)) { failures++; console.log(`KO  OSM toujours indisponible pour ${s.name}`); }
}
server.close();

// Fusion avec l'instantané existant : une API en panne pendant l'enregistrement
// ne doit jamais effacer une réponse valide enregistrée précédemment.
const out = new URL("../data/demo-snapshot.json", import.meta.url);
const previous = existsSync(out) ? (JSON.parse(readFileSync(out, "utf-8")) as Record<string, unknown>) : {};
const fresh = cache.entries();
const kept = Object.keys(previous).filter((k) => !(k in fresh));
writeFileSync(out, JSON.stringify({ ...previous, ...fresh }));
console.log(`${Object.keys(fresh).length} réponses mises à jour, ${kept.length} conservées de l'instantané précédent (${failures} échec(s))`);
if (kept.length) console.log("  conservées :", kept.join(", "));
