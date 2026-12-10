/**
 * Application de la foire. Vue visiteur (scénario C) : plan multi-sites, bonnes adresses, météo.
 * Mode organisateur (scénario A, #organiser) : placer stands, zones et photo du plan papier.
 * Mobile d'abord : gros boutons, navigation en bas d'écran, une action à la fois.
 */
import { LANGS, label, type Lang, type ProgramItem, type Stand } from "@fierelink/shared";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "./api";
import { FairMapView, type Highlight } from "./components/FairMapView";
import { NearbyList } from "./components/NearbyList";
import { ProgramView } from "./components/ProgramView";
import { StandSearch } from "./components/StandSearch";
import { StandSheet } from "./components/StandSheet";
import { WeatherCard } from "./components/WeatherCard";
import { demoKeyFrom, loadDemoFair } from "./demoFair";
import { VOLUNTEER_REGISTRATION_STORAGE_KEY, VolunteerJoinFlow } from "./features/volunteers/VolunteerJoinFlow";
import { useAsync, useOnline } from "./hooks";
import { ORG, STRINGS } from "./i18n";
import { demoNow, localeOf, siteFromUrl } from "./lib";
import { OrganizerApp, isOrganizerHash } from "./organizer/OrganizerApp";
import { ArtisanSpace } from "./pro/ArtisanSpace";
import { PRO } from "./pro/i18n";
import { ProGate } from "./pro/ProGate";
import { useSession } from "./pro/session";
import { storageKey, useFairData } from "./store";

type Tab = "plan" | "program" | "around" | "weather" | "organize";
const POI_RADIUS_M = 10_000;

/** Lien direct vers un onglet (ex. QR code « bonnes adresses » → /#autour). */
const HASHES: Record<Tab, string> = { plan: "#plan", program: "#programme", around: "#autour", weather: "#meteo", organize: "#organiser" };
const tabFromHash = (): Tab =>
  isOrganizerHash(window.location.hash) || window.location.hash === "#pro" ? "organize"
    : (Object.entries(HASHES).find(([, h]) => h === window.location.hash)?.[0] as Tab | undefined) ?? "plan";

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
  const t = STRINGS[lang];
  // Espace pro : admin (centre de contrôle) et artisan, avec compte. Public et bénévoles : sans compte.
  const session = useSession();
  const account = session.account;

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
  const hasSavedRegistration = (() => {
    if (typeof window === "undefined") return false;
    try {
      const saved = localStorage.getItem(VOLUNTEER_REGISTRATION_STORAGE_KEY);
      return saved !== null && (JSON.parse(saved) as { fairId?: string }).fairId === fair.volunteerFairId;
    } catch {
      return false;
    }
  })();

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

  if (tab === "organize" && !joinFairId && !account) {
    return (
      <ProGate lang={lang} onLang={setLang} onSignedIn={session.signIn}
        onVolunteer={() => navigate(`/join/${fair.volunteerFairId}`)} onPublic={() => setTab("plan")} />
    );
  }

  if (tab === "organize" && !joinFairId && account?.role === "artisan") {
    return (
      <ArtisanSpace account={account} unverified={session.unverified} lang={lang} onLang={setLang}
        onSignOut={() => void session.signOut()} onPublic={() => setTab("plan")} onRefreshAccount={session.refresh} />
    );
  }

  if (tab === "organize" && !joinFairId && account) {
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
        account={account}
        unverified={session.unverified}
        onSignOut={() => void session.signOut()}
        lang={lang}
        onLang={setLang}
        onVisitorView={() => setTab("plan")}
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
          setTabState("plan");
          navigate(demo === "festa" ? "/" : `/?demo=${demo}`);
        }}
      />
    );
  }

  return (
    <div className="app">
      <header className="top topo">
        <div className="brand">
          <img src="/emblem.png" alt="FiereLink" width={44} height={44} />
          <div>
            <h1>{fair.name}</h1>
            <p className="muted small">
              {new Date(`${fair.startDate}T12:00:00`).toLocaleDateString(localeOf(lang), { day: "numeric", month: "long" })}
              {" – "}
              {new Date(`${fair.endDate}T12:00:00`).toLocaleDateString(localeOf(lang), { day: "numeric", month: "long", year: "numeric" })}
            </p>
          </div>
        </div>
        <div className="top-actions">
          <button className="org-toggle" onClick={() => setTab("organize")}>
            {account?.role === "admin" ? `🔧 ${ORG[lang].organizer}` : account ? `🧰 ${PRO[lang].artisanSpace}` : `🔐 ${PRO[lang].proTitle}`}
          </button>
          <button
            type="button"
            className="join-cta"
            onClick={() => navigate(`/join/${fair.volunteerFairId}`)}
          >
            {hasSavedRegistration ? `✅ ${t.myPass}` : `🤝 ${t.volunteerCta}`}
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
              <button className={showPoi ? "on" : ""} onClick={() => setShowPoi((v) => !v)}>📍 {t.around}</button>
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

      {tab !== "organize" && <nav className="tabs" aria-label="Navigation">
        <button className={tab === "plan" ? "on" : ""} onClick={() => setTab("plan")}>🗺️<span>{t.plan}</span></button>
        <button className={tab === "program" ? "on" : ""} onClick={() => setTab("program")}>🗓️<span>{t.program}</span></button>
        <button className={tab === "around" ? "on" : ""} onClick={() => setTab("around")}>🏡<span>{t.around}</span></button>
        <button className={tab === "weather" ? "on" : ""} onClick={() => setTab("weather")}>⛅<span>{t.weather}</span></button>
      </nav>}
    </div>
  );
}
