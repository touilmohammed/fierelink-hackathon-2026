/**
 * Météo de la foire via Open-Meteo (sans clé).
 * La prévision ne couvre que 16 jours : au-delà (ou pour une foire passée),
 * on affiche les mêmes dates l'année précédente comme repère indicatif ("climate").
 */
import type { FairWeather, WeatherDay } from "@fierelink/shared";
import { fetchJson } from "../../lib/http";

export const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
export const ARCHIVE_URL = "https://archive-api.open-meteo.com/v1/archive";
const FORECAST_HORIZON_DAYS = 15;
/** Rafales et humidité servent aux alertes organisateur (barnums, risque incendie). */
const DAILY_COMMON = "weather_code,temperature_2m_max,temperature_2m_min,wind_gusts_10m_max,relative_humidity_2m_min";

const DAY_MS = 86_400_000;
const toDate = (iso: string) => new Date(`${iso}T00:00:00Z`);
const toIso = (d: Date) => d.toISOString().slice(0, 10);

/** Décide entre prévision et repère "l'an dernier", et renvoie les dates à interroger. */
export function chooseWeatherMode(start: string, end: string, today: Date) {
  const todayUtc = toDate(toIso(today));
  const inHorizon =
    toDate(end) >= todayUtc && (toDate(start).getTime() - todayUtc.getTime()) / DAY_MS <= FORECAST_HORIZON_DAYS;
  if (inHorizon) {
    const from = toDate(start) < todayUtc ? toIso(todayUtc) : start;
    const maxEnd = new Date(todayUtc.getTime() + FORECAST_HORIZON_DAYS * DAY_MS);
    const to = toDate(end) > maxEnd ? toIso(maxEnd) : end;
    return { kind: "forecast" as const, start: from, end: to };
  }
  // Foire déjà passée : on interroge l'archive sur ses vraies dates.
  if (toDate(end) < todayUtc) return { kind: "climate" as const, start, end };
  const minusOneYear = (iso: string) => `${Number(iso.slice(0, 4)) - 1}${iso.slice(4)}`.replace("-02-29", "-02-28");
  return { kind: "climate" as const, start: minusOneYear(start), end: minusOneYear(end) };
}

interface OpenMeteoDaily {
  daily: {
    time: string[];
    weather_code?: (number | null)[];
    temperature_2m_max?: (number | null)[];
    temperature_2m_min?: (number | null)[];
    precipitation_probability_max?: (number | null)[];
    precipitation_sum?: (number | null)[];
    wind_gusts_10m_max?: (number | null)[];
    relative_humidity_2m_min?: (number | null)[];
  };
}

export function parseDaily(json: OpenMeteoDaily): WeatherDay[] {
  const d = json.daily;
  return d.time.map((date, i) => ({
    date,
    weatherCode: d.weather_code?.[i] ?? null,
    tMax: d.temperature_2m_max?.[i] ?? null,
    tMin: d.temperature_2m_min?.[i] ?? null,
    precipProbability: d.precipitation_probability_max?.[i] ?? null,
    precipMm: d.precipitation_sum?.[i] ?? null,
    windGustMax: d.wind_gusts_10m_max?.[i] ?? null,
    humidityMin: d.relative_humidity_2m_min?.[i] ?? null,
  }));
}

export async function getFairWeather(
  lat: number, lng: number, start: string, end: string, today = new Date(),
): Promise<FairWeather> {
  const mode = chooseWeatherMode(start, end, today);
  const common = { latitude: String(lat), longitude: String(lng), timezone: "Europe/Paris", start_date: mode.start, end_date: mode.end };
  const url =
    mode.kind === "forecast"
      ? `${FORECAST_URL}?${new URLSearchParams({ ...common, daily: `${DAILY_COMMON},precipitation_probability_max` })}`
      : `${ARCHIVE_URL}?${new URLSearchParams({ ...common, daily: `${DAILY_COMMON},precipitation_sum` })}`;
  return { kind: mode.kind, days: parseDaily(await fetchJson<OpenMeteoDaily>(url)) };
}
