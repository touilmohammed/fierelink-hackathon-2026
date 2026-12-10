/**
 * Vue visiteur de la foire (scénario C) : plan multi-sites, bonnes adresses, météo.
 * Mobile d'abord : gros boutons, navigation en bas d'écran, une action à la fois.
 */
import { LANGS, label, type Lang, type Stand } from "@fierelink/shared";
import { useEffect, useMemo, useState } from "react";
import { api } from "./api";
import { FairMapView } from "./components/FairMapView";
import { NearbyList } from "./components/NearbyList";
import { StandSheet } from "./components/StandSheet";
import { WeatherCard } from "./components/WeatherCard";
import { loadDemoFair } from "./demoFair";
import { VOLUNTEER_PASS_STORAGE_KEY, VolunteerJoinFlow } from "./features/volunteers/VolunteerJoinFlow";
import { useAsync, useOnline } from "./hooks";
import { STRINGS } from "./i18n";

type Tab = "plan" | "around" | "weather";
const POI_RADIUS_M = 10_000;
const DEMO_FAIR_ID = "festa-legnu-demo";

/** Lien direct vers un onglet (ex. QR code « bonnes adresses » → /#autour). */
const HASHES: Record<Tab, string> = { plan: "#plan", around: "#autour", weather: "#meteo" };
const tabFromHash = (): Tab =>
  (Object.entries(HASHES).find(([, h]) => h === window.location.hash)?.[0] as Tab | undefined) ?? "plan";

function joinFairIdFromPath(pathname: string): string | null {
  const match = pathname.match(/^\/join\/([^/]+)\/?$/);
  return match ? decodeURIComponent(match[1]) : null;
}

export function App() {
  const fair = useMemo(loadDemoFair, []);
  const [pathname, setPathname] = useState(() => window.location.pathname);
  const [lang, setLang] = useState<Lang>("fr");
  const [tab, setTabState] = useState<Tab>(tabFromHash);
  const setTab = (next: Tab) => { setTabState(next); history.replaceState(null, "", HASHES[next]); };
  const [siteId, setSiteId] = useState(fair.sites[0].id);
  const [category, setCategory] = useState<string | null>(null);
  const [showPoi, setShowPoi] = useState(false);
  const [selected, setSelected] = useState<Stand | null>(null);
  const online = useOnline();
  const t = STRINGS[lang];

  useEffect(() => {
    const onPop = () => setPathname(window.location.pathname);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const navigate = (to: string) => {
    if (window.location.pathname !== to) {
      history.pushState(null, "", to);
      setPathname(to);
    }
  };

  const joinFairId = joinFairIdFromPath(pathname);
  const hasSavedPass = typeof window !== "undefined" && Boolean(localStorage.getItem(VOLUNTEER_PASS_STORAGE_KEY));

  const site = fair.sites.find((s) => s.id === siteId)!;
  const siteStands = fair.stands.filter((s) => s.siteId === siteId);
  const usedCategories = fair.categories.filter((c) => siteStands.some((s) => s.category === c.key));
  const stands = category ? siteStands.filter((s) => s.category === category) : siteStands;

  const pois = useAsync(() => api.poi(site.lat, site.lng, POI_RADIUS_M), `poi:${siteId}`);
  const weather = useAsync(() => api.weather(site.lat, site.lng, fair.startDate, fair.endDate), `weather:${siteId}`);

  const switchSite = (id: string) => { setSiteId(id); setCategory(null); setSelected(null); };

  if (joinFairId) {
    return (
      <VolunteerJoinFlow
        fairId={joinFairId}
        onBackToFair={(targetSiteId) => {
          if (targetSiteId && fair.sites.some((s) => s.id === targetSiteId)) {
            switchSite(targetSiteId);
          }
          setTabState("plan");
          navigate("/");
        }}
      />
    );
  }

  return (
    <div className="app">
      <header className="top">
        <div>
          <h1>{fair.name}</h1>
          <p className="muted small">
            {new Date(`${fair.startDate}T12:00:00`).toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "long" })}
            {" – "}
            {new Date(`${fair.endDate}T12:00:00`).toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "long", year: "numeric" })}
          </p>
        </div>
        <div className="top-actions">
          <button
            type="button"
            className="join-cta"
            onClick={() => navigate(`/join/${DEMO_FAIR_ID}`)}
          >
            {hasSavedPass ? "🎫 Mon Pass" : "🤝 Bénévole"}
          </button>
          <div className="langs" role="group" aria-label="Langue">
            {LANGS.map((l) => (
              <button key={l} className={l === lang ? "on" : ""} onClick={() => setLang(l)}>{l.toUpperCase()}</button>
            ))}
          </div>
        </div>
      </header>

      {!online && <div className="offline" role="status">📴 {t.offline}</div>}

      {fair.sites.length > 1 && (
        <nav className="sites" aria-label="Sites">
          {fair.sites.map((s) => (
            <button key={s.id} className={s.id === siteId ? "on" : ""} onClick={() => switchSite(s.id)}>{s.name}</button>
          ))}
        </nav>
      )}

      <main className="content">
        {tab === "plan" && (
          <>
            <div className="chips" role="group" aria-label="Catégories">
              <button className={category === null ? "on" : ""} onClick={() => setCategory(null)}>
                {t.all} ({siteStands.length})
              </button>
              {usedCategories.map((c) => (
                <button key={c.key} className={category === c.key ? "on" : ""} style={{ borderColor: c.color }} onClick={() => setCategory(c.key)}>
                  <span className="dot" style={{ background: c.color }} /> {label(c.labels, lang)}
                </button>
              ))}
              <button className={showPoi ? "on" : ""} onClick={() => setShowPoi((v) => !v)}>📍 {t.around}</button>
            </div>
            <FairMapView
              site={site}
              siteStands={siteStands}
              stands={stands}
              zones={fair.zones.filter((z) => z.siteId === siteId)}
              categories={fair.categories}
              pois={showPoi ? pois.data ?? [] : []}
              lang={lang}
              selectedId={selected?.id ?? null}
              onSelect={setSelected}
            />
            {selected && (
              <StandSheet
                stand={selected}
                category={fair.categories.find((c) => c.key === selected.category)}
                lang={lang}
                onClose={() => setSelected(null)}
              />
            )}
          </>
        )}
        {tab === "around" && (
          <NearbyList pois={pois.data ?? []} center={site} lang={lang} loading={pois.loading} failed={!!pois.error} />
        )}
        {tab === "weather" && (
          <WeatherCard weather={weather.data} startDate={fair.startDate} lang={lang} loading={weather.loading} failed={!!weather.error} rules={fair.rules} />
        )}
      </main>

      <nav className="tabs" aria-label="Navigation">
        <button className={tab === "plan" ? "on" : ""} onClick={() => setTab("plan")}>🗺️<span>{t.plan}</span></button>
        <button className={tab === "around" ? "on" : ""} onClick={() => setTab("around")}>🏡<span>{t.around}</span></button>
        <button className={tab === "weather" ? "on" : ""} onClick={() => setTab("weather")}>⛅<span>{t.weather}</span></button>
      </nav>
    </div>
  );
}
