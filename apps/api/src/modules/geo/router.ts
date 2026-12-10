/**
 * Routes HTTP du module M3 (géo). Les entrées sont validées avec zod.
 * Valables partout dans le monde ; les sources régionales (data.corsica)
 * ne sont interrogées que si le point est en Corse.
 * Les routes "par foire" (/api/fairs/:id/map, /poi, /weather) seront branchées
 * sur Supabase dès que la table `fairs` (bloc A) est en place ; celles-ci sont
 * sans état et prennent directement des coordonnées.
 */
import { Router } from "express";
import { z } from "zod";
import { cached, type Cache } from "../../lib/cache";
import { isInCorsica } from "../../lib/geo";
import type { Poi } from "@fierelink/shared";
import { fetchClassifiedLodging, fetchNearbyEvents, fetchTouristIndex } from "./datacorsica";
import { fetchAccess } from "./access";
import { dedupePois, sortByDistance } from "./dedupe";
import { geocode } from "./geocode";
import { fetchOsmPois } from "./osm";
import { getFairWeather } from "./weather";

const coords = {
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
};
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const PoiQuery = z.object({ ...coords, radius: z.coerce.number().int().min(500).max(20_000).default(8000) });
const EventsQuery = z.object({ ...coords, radius: z.coerce.number().int().min(500).max(30_000).default(15_000), from: isoDate.optional() });
const TouristQuery = z.object({
  ...coords,
  radius: z.coerce.number().int().min(1000).max(30_000).default(15_000),
  month: z.coerce.number().int().min(1).max(12),
});
const GeocodeQuery = z.object({ q: z.string().trim().min(3).max(200) });
const WeatherQuery = z
  .object({ ...coords, start: isoDate, end: isoDate })
  .refine((v) => v.start <= v.end, { message: "start doit précéder end" });

/** Arrondi à ~100 m pour que les clés de cache se recoupent entre requêtes voisines. */
const round = (n: number) => n.toFixed(3);
/** Lieux et équipements changent peu : l'instantané de démo est servi tout de suite (rafraîchi en fond). */
const STABLE = { snapshotFirst: true };

export function geoRouter(cache: Cache): Router {
  const r = Router();

  r.get("/poi", async (req, res) => {
    const q = PoiQuery.parse(req.query);
    const area = `${round(q.lat)},${round(q.lng)}:${q.radius}`;
    // Les sources sont interrogées en parallèle : si l'une tombe, on sert les autres.
    const sources: Promise<Poi[]>[] = [
      cached(cache, `poi:osm:${area}`, 24 * 3600, () => fetchOsmPois(q.lat, q.lng, q.radius), STABLE),
      // À venir : table `poi` (DATAtourisme importé, saisie locale et partenaires).
    ];
    if (isInCorsica(q)) {
      sources.push(cached(cache, `poi:datacorsica:${area}`, 24 * 3600, () => fetchClassifiedLodging(q.lat, q.lng, q.radius), STABLE));
    }
    const results = await Promise.allSettled(sources);
    const ok = results.filter((r): r is PromiseFulfilledResult<Poi[]> => r.status === "fulfilled");
    if (ok.length === 0) throw (results[0] as PromiseRejectedResult).reason;
    res.json(sortByDistance(dedupePois(ok.flatMap((r) => r.value)), q));
  });

  r.get("/events", async (req, res) => {
    const q = EventsQuery.parse(req.query);
    // Agenda régional (OpenAgenda Corse) : ailleurs, on ne sait pas, plutôt que « aucun événement ».
    if (!isInCorsica(q)) return void res.status(404).json({ error: "region_not_supported" });
    const from = q.from ?? new Date().toISOString().slice(0, 10);
    // Sans date explicite, clé stable ("today") : l'instantané de démo reste utilisable les jours suivants.
    const key = `events:${round(q.lat)},${round(q.lng)}:${q.radius}:${q.from ?? "today"}`;
    res.json(await cached(cache, key, 6 * 3600, () => fetchNearbyEvents(q.lat, q.lng, q.radius, from)));
  });

  r.get("/tourist-index", async (req, res) => {
    const q = TouristQuery.parse(req.query);
    if (!isInCorsica(q)) return void res.status(404).json({ error: "region_not_supported" });
    const key = `tourist:${round(q.lat)},${round(q.lng)}:${q.radius}:${q.month}`;
    res.json(await cached(cache, key, 7 * 24 * 3600, () => fetchTouristIndex(q, q.radius, q.month), STABLE));
  });

  r.get("/access", async (req, res) => {
    const q = z.object(coords).parse(req.query);
    res.json(await cached(cache, `access:${round(q.lat)},${round(q.lng)}`, 24 * 3600, () => fetchAccess(q.lat, q.lng), STABLE));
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
