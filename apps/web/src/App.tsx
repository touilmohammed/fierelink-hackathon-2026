/**
 * Application de la foire. Vue visiteur (scénario C) : plan multi-sites, bonnes adresses, météo.
 * Mode organisateur (scénario A, #organiser) : placer stands, zones et photo du plan papier.
 * Mobile d'abord : gros boutons, navigation en bas d'écran, une action à la fois.
 */
import { LANGS, label, type Lang, type ProgramItem, type Stand } from "@fierelink/shared";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api, organizerPin } from "./api";
import { FairMapView, type Highlight } from "./components/FairMapView";
import { NearbyList } from "./components/NearbyList";
import { ProgramView } from "./components/ProgramView";
import { StandSearch } from "./components/StandSearch";
import { StandSheet } from "./components/StandSheet";
import { WeatherCard } from "./components/WeatherCard";
import { demoKeyFrom, loadDemoFair } from "./demoFair";
import { VOLUNTEER_PASS_STORAGE_KEY, VolunteerJoinFlow } from "./features/volunteers/VolunteerJoinFlow";
import { useAsync, useOnline } from "./hooks";
import { STRINGS } from "./i18n";
import { Icon, type IconName } from "./components/Icon";
import { Brand } from "./visitor/Brand";
import { Exhibitor } from "./visitor/Exhibitor";
import { Home } from "./visitor/Home";
import { ProSpace } from "./visitor/ProSpace";
import { VIS } from "./visitor/visitorI18n";
import { demoNow, siteFromUrl } from "./lib";
import { OrganizerApp, isOrganizerHash } from "./organizer/OrganizerApp";
import { PinGate } from "./organizer/PinGate";
import { storageKey, useFairData } from "./store";

type Tab = "home" | "plan" | "program" | "around" | "weather" | "pro" | "exhibitor" | "organize";
const POI_RADIUS_M = 10_000;

/** Lien direct vers un onglet (ex. QR code « bonnes adresses » → /#autour). */
const HASHES: Record<Tab, string> = {
  home: "#accueil", plan: "#plan", program: "#programme", around: "#autour", weather: "#meteo", pro: "#pro", exhibitor: "#exposant", organize: "#organiser",
};
const tabFromHash = (): Tab =>
  isOrganizerHash(window.location.hash) ? "organize"
    : (Object.entries(HASHES).find(([, h]) => h === window.location.hash)?.[0] as Tab | undefined) ?? "home";

function joinFairIdFromPath(pathname: string): string | null {
  const match = pathname.match(/^\/join\/([^/]+)\/?$/);
  return match ? decodeURIComponent(match[1]) : null;
}

export function App() {
  // Foire de démo : ?demo=sagra (Sardaigne, fictive) ou, par défaut, la Festa di u Legnu (Corse).
  const demo = useMemo(() => demoKeyFrom(window.location.search, window.location.pathname), []);
  const fair = useMemo(() => loadDemoFair(demo), [demo]);
  const initialData = useCallback(() => ({ stands: fair.stands, zones: fair.zones, overlays: fair.overlays, program: fair.program }), [fair]);
  const store = useFairData(initialData, storageKey(demo));
  const data = store.data;
  const [pathname, setPathname] = useState(() => window.location.pathname);
  const [lang, setLang] = useState<Lang>("fr");
  const [tab, setTabState] = useState<Tab>(tabFromHash);
  const setTab = (next: Tab) => { setTabState(next); history.replaceState(null, "", HASHES[next]); };
  const [siteId, setSiteId] = useState(() => siteFromUrl(window.location.search, fair.sites.map((s) => s.id)));
  const [category, setCategory] = useState<string | null>(null);
  const [showPoi, setShowPoi] = useState(false);
  const [selected, setSelected] = useState<Stand | null>(null);
  const [highlight, setHighlight] = useState<Highlight | null>(null);
  const now = useMemo(() => demoNow(window.location.search), []);
  const online = useOnline();
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 2300);
    return () => clearTimeout(id);
  }, [toast]);
  const t = STRINGS[lang];
  // Mode organisateur : PIN demandé une fois par onglet. organizerOffline = entré sans pouvoir vérifier.
  const [organizerUnlocked, setOrganizerUnlocked] = useState(() => organizerPin.get() !== null);
  const [organizerOffline, setOrganizerOffline] = useState(false);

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
  const siteStands = data.stands.filter((s) => s.siteId === siteId);
  const usedCategories = fair.categories.filter((c) => siteStands.some((s) => s.category === c.key));
  const stands = category ? siteStands.filter((s) => s.category === category) : siteStands;

  const pois = useAsync(() => api.poi(site.lat, site.lng, POI_RADIUS_M), `poi:${siteId}`);
  const access = useAsync(() => api.access(site.lat, site.lng), `access:${siteId}`);
  const fairMonth = Number(fair.startDate.slice(5, 7));
  const tourist = useAsync(() => api.tourist(site.lat, site.lng, fairMonth), `tourist:${siteId}`);
  const events = useAsync(() => api.events(site.lat, site.lng, fair.startDate), `events:${siteId}`);
  const weather = useAsync(() => api.weather(site.lat, site.lng, fair.startDate, fair.endDate), `weather:${siteId}`);

  const switchSite = (id: string) => {
    setSiteId(id); setCategory(null); setSelected(null); setHighlight(null);
    // Garde le site dans l'URL : un rechargement ou un lien partagé rouvre le même site.
    const u = new URL(window.location.href);
    u.searchParams.set("site", id);
    history.replaceState(null, "", u);
  };

  /** Programme → plan : sélectionne le stand du créneau, sinon met le lieu en avant. */
  const showOnMap = (item: ProgramItem) => {
    if (item.siteId !== siteId) switchSite(item.siteId);
    setCategory(null);
    const stand = item.standId ? data.stands.find((s) => s.id === item.standId) : undefined;
    if (stand) { setSelected(stand); setHighlight(null); }
    else { setSelected(null); setHighlight({ lat: item.lat, lng: item.lng, label: item.placeLabel ?? item.title }); }
    setTab("plan");
  };

  if (tab === "organize" && organizerUnlocked && !joinFairId) {
    return (
      <OrganizerApp
        fair={fair}
        data={data}
        store={store}
        siteId={siteId}
        onSite={switchSite}
        access={access.data ?? null}
        accessFailed={!!access.error}
        weather={weather.data}
        events={events.data ?? null}
        tourist={tourist.data ?? null}
        now={new Date(now)}
        online={online}
        offlineUnlock={organizerOffline}
        lang={lang}
        onLang={setLang}
        onVisitorView={() => setTab("home")}
      />
    );
  }

  if (joinFairId) {
    return (
      <VolunteerJoinFlow
        fairId={joinFairId}
        lang={lang}
        onLang={setLang}
        onBackToFair={(targetSiteId) => {
          if (targetSiteId && fair.sites.some((s) => s.id === targetSiteId)) {
            switchSite(targetSiteId);
          }
          setTabState(targetSiteId ? "plan" : "home");
          navigate(demo === "festa" ? "/" : `/?demo=${demo}`);
        }}
      />
    );
  }

  const v = VIS[lang];
  const join = () => navigate(`/join/${fair.volunteerFairId}`);
  const showStand = (st: Stand) => { if (st.siteId !== siteId) switchSite(st.siteId); setCategory(null); setHighlight(null); setSelected(st); setTab("plan"); };
  const NAV: { tab: Tab; icon: IconName; label: string; also?: Tab[] }[] = [
    { tab: "home", icon: "home", label: v.home, also: ["weather"] },
    { tab: "plan", icon: "map", label: t.plan },
    { tab: "program", icon: "cal", label: t.program },
    { tab: "around", icon: "compass", label: t.around },
    { tab: "pro", icon: "user", label: v.pro, also: ["exhibitor", "organize"] },
  ];

  return (
    <div className="app has-tabs">
      <header className="top">
        <Brand title={fair.name} />
        <div className="top-actions">
          <div className="langs" role="group" aria-label="Langue">
            {LANGS.map((l) => (
              <button key={l} className={l === lang ? "on" : ""} onClick={() => setLang(l)}>{l.toUpperCase()}</button>
            ))}
          </div>
        </div>
      </header>

      {!online && <div className="offline" role="status">📴 {t.offline}</div>}
      {toast && <div className="toast" role="status">{toast}</div>}

      {fair.sites.length > 1 && (tab === "plan" || tab === "around" || tab === "weather") && (
        <nav className="sites" aria-label="Sites">
          {fair.sites.map((s) => (
            <button key={s.id} className={s.id === siteId ? "on" : ""} onClick={() => switchSite(s.id)}>{s.name}</button>
          ))}
        </nav>
      )}

      <main className="content">
        {tab === "home" && (
          <Home fair={fair} program={data.program} now={now} lang={lang} hasPass={hasSavedPass}
            onProgram={() => setTab("program")} onMap={() => setTab("plan")} onAround={() => setTab("around")}
            onWeather={() => setTab("weather")} onJoin={join} onPro={() => setTab("pro")} />
        )}
        {tab === "pro" && (
          <ProSpace lang={lang} hasPass={hasSavedPass} onOrganizer={() => setTab("organize")} onVolunteer={join} onExhibitor={() => setTab("exhibitor")} />
        )}
        {tab === "exhibitor" && (
          <Exhibitor storageKey={`fierelink:exhibitor:${demo}`} stands={data.stands} categories={fair.categories} sites={fair.sites} siteId={siteId}
            program={data.program} rules={fair.rules} lang={lang} onSave={(st) => store.upsertStand(st)} onShowStand={showStand} toast={setToast} />
        )}
        {tab === "plan" && (
          <>
            <StandSearch
              stands={data.stands}
              categories={fair.categories}
              sites={fair.sites}
              siteId={siteId}
              lang={lang}
              onPick={(s) => { if (s.siteId !== siteId) switchSite(s.siteId); setCategory(null); setHighlight(null); setSelected(s); }}
            />
            <div className="chips" role="group" aria-label="Catégories">
              <button className={category === null ? "on" : ""} onClick={() => setCategory(null)}>
                {t.all} ({siteStands.length})
              </button>
              {usedCategories.map((c) => (
                <button key={c.key} className={category === c.key ? "on" : ""} style={{ borderColor: c.color }} onClick={() => setCategory(c.key)}>
                  <span className="dot" style={{ background: c.color }} /> {label(c.labels, lang)}
                </button>
              ))}
              <button className={showPoi ? "on" : ""} onClick={() => setShowPoi((on) => !on)}>📍 {t.around}</button>
            </div>
            <FairMapView
              site={site}
              siteStands={siteStands}
              stands={stands}
              zones={data.zones.filter((z) => z.siteId === siteId)}
              overlays={data.overlays.filter((o) => o.siteId === siteId)}
              categories={fair.categories}
              pois={showPoi ? pois.data ?? [] : []}
              lang={lang}
              selectedId={selected?.id ?? null}
              onSelect={(s) => { setHighlight(null); setSelected(s); }}
              highlight={highlight}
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
        {tab === "organize" && !organizerUnlocked && (
          <PinGate lang={lang} onUnlock={(offline) => { setOrganizerOffline(offline); setOrganizerUnlocked(true); }} />
        )}
        {tab === "program" && (
          <ProgramView items={data.program} sites={fair.sites} fairName={fair.name} lang={lang} now={now} onShow={showOnMap} />
        )}
        {tab === "around" && (
          <NearbyList
            pois={pois.data ?? []}
            access={access.data ?? []}
            parkingZones={data.zones.filter((z) => z.siteId === siteId && z.type === "parking")}
            center={site} lang={lang} loading={pois.loading} failed={!!pois.error} />
        )}
        {tab === "weather" && (
          <WeatherCard weather={weather.data} startDate={fair.startDate} lang={lang} loading={weather.loading} failed={!!weather.error} rules={fair.rules} />
        )}
      </main>

      <nav className="tabs" aria-label="Navigation">
        {NAV.map((n) => (
          <button key={n.tab} className={tab === n.tab || n.also?.includes(tab) ? "on" : ""} onClick={() => setTab(n.tab)}>
            <span className="ti"><Icon name={n.icon} /></span><span>{n.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
