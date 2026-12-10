/**
 * Routes HTTP du module M3 (géo). Les entrées sont validées avec zod.
 * Les routes "par foire" (/api/fairs/:id/map, /poi, /weather) seront branchées
 * sur Supabase dès que la table `fairs` (bloc A) est en place ; celles-ci sont
 * sans état et prennent directement des coordonnées.
 */
import { Router } from "express";
import { z } from "zod";
import { cached, type Cache } from "../../lib/cache";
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
    const key = `poi:osm:${round(q.lat)},${round(q.lng)}:${q.radius}`;
    const osm = await cached(cache, key, 24 * 3600, () => fetchOsmPois(q.lat, q.lng, q.radius));
    // Les POI DATAtourisme / data.corsica / saisie locale viendront de la table `poi`.
    res.json(sortByDistance(dedupePois(osm), q));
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
