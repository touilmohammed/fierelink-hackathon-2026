/**
 * Routes HTTP du module M3 (géo). Les entrées sont validées avec zod.
 * Les routes "par foire" (/api/fairs/:id/map, /poi, /weather) seront branchées
 * sur Supabase dès que la table `fairs` (bloc A) est en place ; celles-ci sont
 * sans état et prennent directement des coordonnées.
 */
import { Router } from "express";
import { z } from "zod";
import { cached, type Cache } from "../../lib/cache";
import type { Poi } from "@fierelink/shared";
import { fetchClassifiedLodging, fetchNearbyEvents, fetchTouristIndex } from "./datacorsica";
import { dedupePois, sortByDistance } from "./dedupe";
import { geocode } from "./geocode";
import { fetchOsmPois } from "./osm";
import { getFairWeather } from "./weather";

const coords = {
  lat: z.coerce.number().min(41.3).max(43.1), // emprise de la Corse
  lng: z.coerce.number().min(8.5).max(9.6),
};
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const PoiQuery = z.object({ ...coords, radius: z.coerce.number().int().min(500).max(20_000).default(8000) });
const EventsQuery = z.object({ ...coords, radius: z.coerce.number().int().min(500).max(30_000).default(15_000), from: isoDate.optional() });
const TouristQuery = z.object({ insee: z.string().regex(/^2[AB]\d{3}$/), month: z.coerce.number().int().min(1).max(12) });
const GeocodeQuery = z.object({ q: z.string().trim().min(3).max(200) });
const WeatherQuery = z
  .object({ ...coords, start: isoDate, end: isoDate })
  .refine((v) => v.start <= v.end, { message: "start doit précéder end" });

/** Arrondi à ~100 m pour que les clés de cache se recoupent entre requêtes voisines. */
const round = (n: number) => n.toFixed(3);

export function geoRouter(cache: Cache): Router {
  const r = Router();

  r.get("/poi", async (req, res) => {
    const q = PoiQuery.parse(req.query);
    const area = `${round(q.lat)},${round(q.lng)}:${q.radius}`;
    // Les sources sont interrogées en parallèle : si l'une tombe, on sert les autres.
    const results = await Promise.allSettled([
      cached(cache, `poi:osm:${area}`, 24 * 3600, () => fetchOsmPois(q.lat, q.lng, q.radius)),
      cached(cache, `poi:datacorsica:${area}`, 24 * 3600, () => fetchClassifiedLodging(q.lat, q.lng, q.radius)),
      // À venir : table `poi` (DATAtourisme importé + saisie locale).
    ]);
    const ok = results.filter((r): r is PromiseFulfilledResult<Poi[]> => r.status === "fulfilled");
    if (ok.length === 0) throw (results[0] as PromiseRejectedResult).reason;
    res.json(sortByDistance(dedupePois(ok.flatMap((r) => r.value)), q));
  });

  r.get("/events", async (req, res) => {
    const q = EventsQuery.parse(req.query);
    const from = q.from ?? new Date().toISOString().slice(0, 10);
    const key = `events:${round(q.lat)},${round(q.lng)}:${q.radius}:${from}`;
    res.json(await cached(cache, key, 6 * 3600, () => fetchNearbyEvents(q.lat, q.lng, q.radius, from)));
  });

  r.get("/tourist-index", async (req, res) => {
    const q = TouristQuery.parse(req.query);
    const index = await cached(cache, `tourist:${q.insee}:${q.month}`, 7 * 24 * 3600, () => fetchTouristIndex(q.insee, q.month));
    if (!index) return void res.status(404).json({ error: "commune_not_found" });
    res.json(index);
  });

  r.get("/geocode", async (req, res) => {
    const { q } = GeocodeQuery.parse(req.query);
    res.json(await cached(cache, `geocode:${q.toLowerCase()}`, 7 * 24 * 3600, () => geocode(q)));
  });

  r.get("/weather", async (req, res) => {
    const q = WeatherQuery.parse(req.query);
    const key = `weather:${round(q.lat)},${round(q.lng)}:${q.start}:${q.end}`;
    res.json(await cached(cache, key, 3600, () => getFairWeather(q.lat, q.lng, q.start, q.end)));
  });

  return r;
}
