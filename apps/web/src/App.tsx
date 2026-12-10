import { LANGS, label, type Lang, type ProgramItem, type Stand } from "@fierelink/shared";
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { api } from "./api";
import { FairMapView, type Highlight } from "./components/FairMapView";
import { ProgramView } from "./components/ProgramView";
import { StandSearch } from "./components/StandSearch";
import { StandSheet } from "./components/StandSheet";
import { WeatherCard } from "./components/WeatherCard";
import { demoKeyFrom, loadDemoFair } from "./demoFair";
import { loadSavedRegistration } from "./features/volunteers/registration";
import { useAsync, useOnline } from "./hooks";
import { STRINGS } from "./i18n";
import { demoNow, siteFromUrl } from "./lib";
import { ORGANIZER_SECTIONS, isOrganizerHash, organizerSection } from "./organizer/navigation";
import { VisitorLayout, type VisitorTab } from "./components/VisitorLayout";
import { useNavigation } from "./useNavigation";
import { UI } from "./uiI18n";
import { ArtisanSpace } from "./pro/ArtisanSpace";
import { ProGate } from "./pro/ProGate";
import { useSession } from "./pro/session";
import { useFairData } from "./store";

const OrganizerApp = lazy(() => import("./organizer/OrganizerApp").then((module) => ({ default: module.OrganizerApp })));
const VolunteerJoinFlow = lazy(() => import("./features/volunteers/VolunteerJoinFlow").then((module) => ({ default: module.VolunteerJoinFlow })));

const POI_RADIUS_M = 10_000;

const HASHES: Record<VisitorTab, string> = { plan: "#plan", program: "#programme", weather: "#meteo", organize: "#organiser" };
const tabFromHash = (hash: string): VisitorTab =>
  isOrganizerHash(hash) || hash === "#pro" ? "organize"
    : (Object.entries(HASHES).find(([, value]) => value === hash)?.[0] as VisitorTab | undefined) ?? "plan";

function joinFairIdFromPath(pathname: string): string | null {
  const match = pathname.match(/^\/join\/([^/]+)\/?$/);
  if (!match) return null;
  try { return decodeURIComponent(match[1]); } catch { return null; }
}

export function App() {
  // Foire de démo : ?demo=sagra (Sardaigne, fictive) ou, par défaut, la Festa di u Legnu (Corse).
  const demo = useMemo(() => demoKeyFrom(window.location.search, window.location.pathname), []);
  const fair = useMemo(() => loadDemoFair(demo), [demo]);
  const initialData = useCallback(() => ({ stands: fair.stands, zones: fair.zones, overlays: fair.overlays, program: fair.program }), [fair]);
  const store = useFairData(initialData, demo);
  const data = store.data;
  const { location, navigate } = useNavigation();
  const [desktopOverview, setDesktopOverview] = useState(() => window.matchMedia("(min-width: 900px)").matches);
  const [lang, setLang] = useState<Lang>(() => {
    try { return LANGS.find((code) => code === sessionStorage.getItem("fierelink.lang")) ?? "fr"; }
    catch { return "fr"; }
  });
  const tab = tabFromHash(location.hash);
  const joinFairId = joinFairIdFromPath(location.pathname);
  const isVisitorOverview = desktopOverview && !joinFairId && tab !== "organize";
  const setTab = (next: VisitorTab) => navigate(HASHES[next]);
  const siteId = siteFromUrl(location.search, fair.sites.map((s) => s.id));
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
    document.documentElement.lang = lang;
    try { sessionStorage.setItem("fierelink.lang", lang); } catch { /* Stockage indisponible. */ }
  }, [lang]);

  useEffect(() => {
    const query = window.matchMedia("(min-width: 900px)");
    const update = () => setDesktopOverview(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    setCategory(null);
    setSelected((stand) => stand?.siteId === siteId ? stand : null);
  }, [siteId]);

  const hasSavedRegistration = Boolean(loadSavedRegistration(fair.volunteerFairId));

  const site = fair.sites.find((s) => s.id === siteId)!;
  const siteStands = data.stands.filter((s) => s.siteId === siteId);
  const usedCategories = fair.categories.filter((c) => siteStands.some((s) => s.category === c.key));
  const stands = category ? siteStands.filter((s) => s.category === category) : siteStands;

  const organizerPage = organizerSection(location.hash);
  const usesLogistics = !joinFairId && tab === "organize" && account?.role === "admin";
  const usesPoi = !joinFairId && showPoi && (isVisitorOverview || tab === "plan");
  const pois = useAsync(() => api.poi(site.lat, site.lng, POI_RADIUS_M), `poi:${siteId}`, usesPoi);
  const access = useAsync(() => api.access(site.lat, site.lng), `access:${siteId}`, usesLogistics);
  const fairMonth = Number(fair.startDate.slice(5, 7));
  const tourist = useAsync(() => api.tourist(site.lat, site.lng, fairMonth), `tourist:${siteId}`, usesLogistics);
  const events = useAsync(() => api.events(site.lat, site.lng, fair.startDate), `events:${siteId}`, usesLogistics);
  const weather = useAsync(() => api.weather(site.lat, site.lng, fair.startDate, fair.endDate), `weather:${siteId}`, usesLogistics || isVisitorOverview || tab === "weather");

  const switchSite = (id: string) => {
    setCategory(null); setSelected(null); setHighlight(null);
    // Garde le site dans l'URL : un rechargement ou un lien partagé rouvre le même site.
    const u = new URL(window.location.href);
    u.searchParams.set("site", id);
    navigate(u, true);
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
        onSignOut={() => void session.signOut()} onPublic={() => setTab("plan")} onRefreshAccount={session.refresh}
        initialFormId={location.searchParams.get("form")} />
    );
  }

  if (tab === "organize" && !joinFairId && account) {
    return (
      <Suspense fallback={<p className="pad" role="status">{t.loading}</p>}>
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
          section={organizerPage}
          onSection={(section) => navigate(ORGANIZER_SECTIONS[section])}
          onVisitorView={() => setTab("plan")}
        />
      </Suspense>
    );
  }

  if (joinFairId) {
    return (
      <Suspense fallback={<p className="pad" role="status">{t.loading}</p>}>
        <VolunteerJoinFlow
          key={joinFairId}
          fairId={joinFairId}
          lang={lang}
          onLang={setLang}
          onBackToFair={(targetSiteId) => {
            const url = new URL("/", window.location.origin);
            url.search = location.search;
            if (demo !== "festa") url.searchParams.set("demo", demo);
            if (targetSiteId && fair.sites.some((s) => s.id === targetSiteId)) url.searchParams.set("site", targetSiteId);
            url.hash = HASHES.plan;
            navigate(url);
          }}
        />
      </Suspense>
    );
  }

  const planView = (
    <>
      <StandSearch
        stands={data.stands}
        categories={fair.categories}
        sites={fair.sites}
        siteId={siteId}
        lang={lang}
        onPick={(s) => { if (s.siteId !== siteId) switchSite(s.siteId); setCategory(null); setHighlight(null); setSelected(s); }}
      />
      <div className="chips" role="group" aria-label={UI[lang].category}>
        <button className={category === null ? "on" : ""} aria-pressed={category === null} onClick={() => setCategory(null)}>
          {t.all} ({siteStands.length})
        </button>
        {usedCategories.map((c) => (
          <button key={c.key} className={category === c.key ? "on" : ""} aria-pressed={category === c.key} onClick={() => setCategory(c.key)}>
            <span className="dot" style={{ background: c.color }} /> {label(c.labels, lang)}
          </button>
        ))}
        <button className={showPoi ? "on" : ""} aria-pressed={showPoi} onClick={() => setShowPoi((v) => !v)}>{t.around}</button>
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
  );
  const programView = <ProgramView items={data.program} sites={fair.sites} fairName={fair.name} lang={lang} now={now} onShow={showOnMap} />;
  const weatherView = <WeatherCard weather={weather.data} startDate={fair.startDate} lang={lang} loading={weather.loading} failed={!!weather.error} rules={fair.rules} />;

  return (
    <VisitorLayout lang={lang} onLang={setLang} fair={fair} tab={tab} onTab={setTab}
      siteId={siteId} onSite={switchSite} online={online} hasSavedRegistration={hasSavedRegistration}
      desktopOverview={isVisitorOverview}
      onJoin={() => navigate(`/join/${fair.volunteerFairId}${location.search}`)}>
      {isVisitorOverview ? (
        <div className="visitor-overview">
          <section className="visitor-overview-map">
            <h2 className="visitor-overview-heading">{t.plan}</h2>
            {planView}
          </section>
          <div className="visitor-overview-sections">
            <section className="visitor-overview-program">
              <h2 className="visitor-overview-heading">{t.program}</h2>
              {programView}
            </section>
            <section className="visitor-overview-weather">{weatherView}</section>
          </div>
        </div>
      ) : (
        <>
          {tab === "plan" && planView}
          {tab === "program" && programView}
          {tab === "weather" && weatherView}
        </>
      )}
    </VisitorLayout>
  );
}
