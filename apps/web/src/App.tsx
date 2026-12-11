import { LANGS, type Lang, type ProgramItem, type Stand } from "@fierelink/shared";
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { api } from "./api";
import type { Highlight } from "./components/FairMapView";
import { ProgramView } from "./components/ProgramView";
import { WeatherCard } from "./components/WeatherCard";
import { demoKeyFrom, loadDemoFair } from "./demoFair";
import { loadSavedRegistration } from "./features/volunteers/registration";
import { VolunteerWelcome } from "./features/volunteers/VolunteerWelcome";
import { MorePage } from "./features/visitor/MorePage";
import { VisitorMap } from "./features/visitor/VisitorMap";
import { useAsync, useOnline } from "./hooks";
import { STRINGS } from "./i18n";
import { demoNow, siteFromUrl } from "./lib";
import { ORGANIZER_SECTIONS, isOrganizerHash, organizerSection } from "./organizer/navigation";
import { VisitorLayout, type VisitorTab } from "./components/VisitorLayout";
import { useNavigation } from "./useNavigation";
import { ArtisanSpace } from "./pro/ArtisanSpace";
import { ProGate } from "./pro/ProGate";
import { useSession } from "./pro/session";
import { useFairData } from "./store";

const OrganizerApp = lazy(() => import("./organizer/OrganizerApp").then((module) => ({ default: module.OrganizerApp })));
const VolunteerJoinFlow = lazy(() => import("./features/volunteers/VolunteerJoinFlow").then((module) => ({ default: module.VolunteerJoinFlow })));

const HASHES: Record<VisitorTab, string> = { plan: "#plan", program: "#programme", weather: "#meteo", more: "#plus", organize: "#organiser" };
const tabFromHash = (hash: string): VisitorTab =>
  isOrganizerHash(hash) || hash === "#pro" ? "organize"
    : (Object.entries(HASHES).find(([, value]) => value === hash)?.[0] as VisitorTab | undefined) ?? "plan";

function joinFairIdFromPath(pathname: string): string | null {
  const match = pathname.match(/^\/join\/([^/]+)\/?$/);
  if (!match) return null;
  try { return decodeURIComponent(match[1]); } catch { return null; }
}

export function App() {
  const { location, navigate } = useNavigation();
  const [lang, setLang] = useState<Lang>(() => {
    try { return LANGS.find((code) => code === sessionStorage.getItem("fierelink.lang")) ?? "fr"; }
    catch { return "fr"; }
  });
  const demo = demoKeyFrom(location.search, location.pathname);
  const online = useOnline();

  useEffect(() => {
    document.documentElement.lang = lang;
    try { sessionStorage.setItem("fierelink.lang", lang); } catch { /* Stockage indisponible. */ }
  }, [lang]);

  return <FairExperience key={demo} demo={demo} location={location} navigate={navigate} lang={lang} setLang={setLang} online={online} />;
}

interface FairExperienceProps extends ReturnType<typeof useNavigation> {
  demo: ReturnType<typeof demoKeyFrom>;
  lang: Lang;
  setLang: (lang: Lang) => void;
  online: boolean;
}

function FairExperience({ demo, location, navigate, lang, setLang, online }: FairExperienceProps) {
  const fair = useMemo(() => loadDemoFair(demo), [demo]);
  const initialData = useCallback(() => ({ stands: fair.stands, zones: fair.zones, overlays: fair.overlays, program: fair.program }), [fair]);
  const store = useFairData(initialData, demo);
  const data = store.data;
  const tab = tabFromHash(location.hash);
  const joinFairId = joinFairIdFromPath(location.pathname);
  const setTab = (next: VisitorTab) => navigate(HASHES[next]);
  const siteId = siteFromUrl(location.search, fair.sites.map((s) => s.id));
  const [showPoi, setShowPoi] = useState(location.hash === "#autour");
  /** Dialogue d'accueil avant l'inscription bénévole (pas affiché si une inscription est déjà enregistrée). */
  const [welcome, setWelcome] = useState(false);
  const [selected, setSelected] = useState<Stand | null>(null);
  const [highlight, setHighlight] = useState<Highlight | null>(null);
  const now = useMemo(() => demoNow(window.location.search), []);
  const t = STRINGS[lang];
  const session = useSession();
  const account = session.account;

  useEffect(() => {
    if (location.hash === "#autour") setShowPoi(true);
  }, [location.hash]);

  useEffect(() => {
    setSelected((stand) => stand?.siteId === siteId ? stand : null);
  }, [siteId]);

  const hasSavedRegistration = Boolean(loadSavedRegistration(fair.volunteerFairId));
  const goJoin = () => navigate("/join/" + fair.volunteerFairId + location.search);
  /** « Bénévole » : accueil d'abord ; « Mon inscription » mène directement au récapitulatif. */
  const openJoin = () => (hasSavedRegistration ? goJoin() : setWelcome(true));

  const site = fair.sites.find((s) => s.id === siteId)!;

  const organizerPage = organizerSection(location.hash);
  const usesLogistics = !joinFairId && tab === "organize" && account?.role === "admin";
  const access = useAsync(() => api.access(site.lat, site.lng), `access:${siteId}`, usesLogistics);
  const fairMonth = Number(fair.startDate.slice(5, 7));
  const tourist = useAsync(() => api.tourist(site.lat, site.lng, fairMonth), `tourist:${siteId}`, usesLogistics);
  const events = useAsync(() => api.events(site.lat, site.lng, fair.startDate), `events:${siteId}`, usesLogistics);
  const weather = useAsync(() => api.weather(site.lat, site.lng, fair.startDate, fair.endDate), `weather:${siteId}`, usesLogistics || (!joinFairId && tab === "weather"));

  const switchSite = (id: string) => {
    setSelected(null); setHighlight(null);
    // Garde le site dans l'URL : un rechargement ou un lien partagé rouvre le même site.
    const u = new URL(window.location.href);
    u.searchParams.set("site", id);
    navigate(u, true);
  };

  /** Change de foire de démonstration (Festa ↔ Sagra) en repartant du plan. */
  const switchFair = (key: string) => {
    const url = new URL(location);
    if (key === "festa") url.searchParams.delete("demo");
    else url.searchParams.set("demo", key);
    url.searchParams.delete("site");
    url.hash = "";
    navigate(url);
  };

  /** Programme → plan : sélectionne le stand du créneau, sinon met le lieu en avant. */
  const showOnMap = (item: ProgramItem) => {
    if (item.siteId !== siteId) switchSite(item.siteId);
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
          onSessionExpired={session.refresh}
          lang={lang}
          onLang={setLang}
          section={organizerPage}
          onSection={(section) => navigate(ORGANIZER_SECTIONS[section])}
          artisanId={location.searchParams.get("artisan")}
          decisionAction={location.searchParams.get("decision")}
          onConsumeDecision={() => {
            const url = new URL(location);
            url.searchParams.delete("decision");
            navigate(url, true);
          }}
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

  return (
    <VisitorLayout lang={lang} onLang={setLang} fair={fair} tab={tab} onTab={setTab}
      online={online} hasSavedRegistration={hasSavedRegistration}
      onJoin={openJoin}>
      {tab === "plan" && (
        <VisitorMap fair={fair} data={data} site={site} lang={lang} selected={selected}
          showPoi={showPoi} highlight={highlight} onSite={switchSite}
          onFair={switchFair}
          onSelect={(stand) => {
            if (stand.siteId !== siteId) switchSite(stand.siteId);
            setHighlight(null);
            setSelected(stand);
          }}
          onClose={() => setSelected(null)}
          onTogglePoi={() => {
            if (showPoi) setHighlight(null);
            setShowPoi(!showPoi);
          }}
          onHighlight={(point) => { setSelected(null); setHighlight(point); }}
        />
      )}
      {tab === "program" && <ProgramView items={data.program} sites={fair.sites} fairName={fair.name} lang={lang} now={now} onShow={showOnMap} />}
      {tab === "more" && <MorePage lang={lang} onLang={setLang} fair={fair} hasSavedRegistration={hasSavedRegistration}
        onJoin={openJoin} onPro={() => setTab("organize")} onFair={switchFair} />}
      {tab === "weather" && <WeatherCard weather={weather.data} startDate={fair.startDate} lang={lang}
        loading={weather.loading} failed={!!weather.error} rules={fair.rules} />}
      {welcome && <VolunteerWelcome lang={lang} onClose={() => setWelcome(false)} onStart={() => {
        setWelcome(false);
        goJoin();
      }} />}
    </VisitorLayout>
  );
}
