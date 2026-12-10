/** Météo aux dates de la foire (Open-Meteo), avec repère « l'an dernier » si trop tôt. */
import type { FairWeather, Lang } from "@fierelink/shared";
import { STRINGS } from "../i18n";
import { Icon } from "./Icon";
import { UI } from "../uiI18n";
import { localeOf, weatherInfo } from "../lib";

interface Props { weather?: FairWeather; startDate: string; lang: Lang; loading: boolean; failed: boolean; rules: string[] }

/** Date de la foire correspondant au i-ème jour météo (en mode "climate", les données sont d'une autre année). */
function fairDay(startDate: string, i: number): string {
  const d = new Date(`${startDate}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + i);
  return d.toISOString().slice(0, 10);
}

export function WeatherCard({ weather, startDate, lang, loading, failed, rules }: Props) {
  const t = STRINGS[lang];
  const fmt = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString(localeOf(lang), { weekday: "long", day: "numeric", month: "long" });
  return (
    <div className="list visitor-weather">
      <h2 className="pad">{t.weather}</h2>
      {loading && <p className="pad">{t.loading}</p>}
      {failed && <p className="pad">{t.unavailable}</p>}
      {weather && (
        <>
          <p className="pad muted">{weather.kind === "forecast" ? t.forecast : t.climate}</p>
          <div className="weather-days">
            {weather.days.map((d, i) => {
              const w = weatherInfo(d.weatherCode, lang);
              return (
                <article key={d.date} className="card weather">
                  <span className="big-icon" aria-hidden><Icon name={w.icon} /></span>
                  <div>
                    <strong>{fmt(weather.kind === "climate" ? fairDay(startDate, i) : d.date)}</strong>
                    {weather.kind === "climate" && <span className="muted small"> ({t.measured} {d.date.slice(0, 4)})</span>}
                    <div className="weather-label">{w.text}</div>
                    <div className="weather-temp">{d.tMin !== null ? Math.round(d.tMin) : "–"}° / {d.tMax !== null ? Math.round(d.tMax) : "–"}°</div>
                    {d.precipProbability !== null && <div className="muted">{UI[lang].rainChance} · {d.precipProbability} %</div>}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
      {rules.length > 0 && (
        <section className="pad">
          <h3>{t.rules}</h3>
          <ul>{rules.map((r) => <li key={r}>{r}</li>)}</ul>
        </section>
      )}
      <p className="pad muted small">Météo : Open-Meteo.com (CC BY 4.0)</p>
    </div>
  );
}
