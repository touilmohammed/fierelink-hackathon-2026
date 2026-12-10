/**
 * Centre de contrôle organisateur : barre latérale (4 sections), barre du haut (alertes, profil, langue),
 * et la section ouverte. Sur téléphone, la barre latérale devient une barre d'onglets en bas d'écran.
 * Liens directs : #organiser (tableau de bord), #organiser/carte, #organiser/foires, #organiser/equipe.
 */
import { LANGS, type AccessPoint, type FairWeather, type Lang, type LocalEvent, type TouristIndex } from "@fierelink/shared";
import { getTemplate } from "@fierelink/shared";
import { useEffect, useMemo, useState } from "react";
import { api } from "../api";
import { DEMOS, loadDemoFair, type DemoFair, type DemoKey } from "../demoFair";
import { useAsync } from "../hooks";
import { ORG, STRINGS } from "../i18n";
import type { FairData, useFairData } from "../store";
import { siteChecks } from "./checks";
import { Dashboard, type Section } from "./Dashboard";
import { Fairs } from "./Fairs";
import { Organizer } from "./Organizer";
import { PrintPlanning, PrintPoster } from "./parts";
import { SHELL } from "./shellI18n";
import { Icon, type IconName } from "../components/Icon";
import { Mark } from "../visitor/Brand";
import { VIS } from "../visitor/visitorI18n";
import { Team } from "./Team";

const SECTION_HASH: Record<Section, string> = { dashboard: "#organiser", map: "#organiser/carte", fairs: "#organiser/foires", team: "#organiser/equipe" };
export const isOrganizerHash = (hash: string) => hash === "#organiser" || hash.startsWith("#organiser/");
const sectionFromHash = (hash: string): Section =>
  (Object.entries(SECTION_HASH).find(([k, h]) => k !== "dashboard" && h === hash)?.[0] as Section | undefined) ?? "dashboard";

interface Props {
  fair: DemoFair;
  data: FairData;
  store: ReturnType<typeof useFairData>;
  siteId: string;
  onSite: (id: string) => void;
  access: AccessPoint[] | null;
  accessFailed: boolean;
  weather?: FairWeather | null;
  events: LocalEvent[] | null;
  tourist: TouristIndex | null;
  now: Date;
  online: boolean;
  /** Entré sans pouvoir vérifier le code (serveur injoignable). */
  offlineUnlock: boolean;
  lang: Lang;
  onLang: (l: Lang) => void;
  onVisitorView: () => void;
}

export function OrganizerApp({ fair, data, store, siteId, onSite, access, accessFailed, weather, events, tourist, now, online, offlineUnlock, lang, onLang, onVisitorView }: Props) {
  const s = SHELL[lang];
  const t = ORG[lang];
  const [section, setSectionState] = useState<Section>(() => sectionFromHash(window.location.hash));
  const [mapProgram, setMapProgram] = useState(0);
  const [teamFocus, setTeamFocus] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const setSection = (next: Section) => {
    setSectionState(next);
    history.replaceState(null, "", `${window.location.pathname}${window.location.search}${SECTION_HASH[next]}`);
  };

  // Planning des bénévoles : tenu par l'API (inscriptions depuis les téléphones), partagé par les sections.
  const [planningKey, setPlanningKey] = useState(0);
  const planning = useAsync(() => api.volunteerPlanning(fair.volunteerFairId), `planning:${fair.volunteerFairId}:${planningKey}`);
  const refreshPlanning = () => setPlanningKey((k) => k + 1);

  const fairs = useMemo(() => (Object.keys(DEMOS) as DemoKey[]).map((k) => (k === fair.key ? fair : loadDemoFair(k))), [fair]);
  const site = fair.sites.find((x) => x.id === siteId)!;
  const checks = siteChecks({
    site, zones: data.zones.filter((z) => z.siteId === siteId), weather, access, accessFailed, events,
    planningRows: planning.data?.rows ?? null,
    fairStart: fair.startDate, fairEnd: fair.endDate, lang,
  });
  const warnCount = checks.filter((c) => c.level === "warn").length;

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(id);
  }, [toast]);

  /** Impression du planning ou de l'affiche (la feuille du plan reste l'impression par défaut). */
  const printAs = (mode: "printing-planning" | "printing-poster") => { document.body.classList.add(mode); window.print(); };
  useEffect(() => {
    const after = () => document.body.classList.remove("printing-planning", "printing-poster");
    window.addEventListener("afterprint", after);
    return () => window.removeEventListener("afterprint", after);
  }, []);

  /** Autre foire : rechargement sur sa démo (?demo=…), le code PIN reste valable dans l'onglet. */
  const openFair = (f: DemoFair) => {
    const u = new URL("/", window.location.href);
    if (f.key !== "festa") u.searchParams.set("demo", f.key);
    u.hash = SECTION_HASH.fairs;
    window.location.assign(u.href);
  };

  const NAV: { key: Section; icon: IconName; label: string; short: string }[] = [
    { key: "dashboard", icon: "grid", label: s.navDashboard, short: s.navDashboardShort },
    { key: "map", icon: "map", label: s.navMap, short: s.navMapShort },
    { key: "fairs", icon: "cal", label: s.navFairs, short: s.navFairsShort },
    { key: "team", icon: "users", label: s.navTeam, short: s.navTeamShort },
  ];
  const [quitting, setQuitting] = useState(false);
  const v = VIS[lang];
  const title = NAV.find((n) => n.key === section)!.label;

  return (
    <div className="org-shell">
      <aside className="org-side" aria-label={s.control}>
        <div className="side-brand"><Mark /><span>FIERE LINK<small>{s.control}</small></span></div>
        <nav className="side-nav">
          {NAV.map((n) => (
            <button key={n.key} className={section === n.key ? "on" : ""} aria-current={section === n.key ? "page" : undefined}
              onClick={() => { setTeamFocus(false); setSection(n.key); }}>
              <span className="ti"><Icon name={n.icon} /></span>
              <span className="nav-label">{n.label}</span>
              <span className="nav-short">{n.short}</span>
            </button>
          ))}
        </nav>
        <div className="side-foot">
          <span className="muted small">{fair.name}</span>
        </div>
      </aside>

      <div className="org-main">
        <header className="org-top">
          <Mark size={38} />
          <div className="org-top-title">
            <h1>{title}</h1>
            <p className="muted small">{fair.name}</p>
          </div>
          <div className="org-top-actions">
            <button className="bell" onClick={() => setSection("dashboard")} aria-label={`${s.alerts} : ${warnCount}`} title={s.alerts}>
              <Icon name="bell" />{warnCount > 0 && <span className="bell-count">{warnCount}</span>}
            </button>
            <div className="langs" role="group" aria-label="Langue">
              {LANGS.map((l) => <button key={l} className={l === lang ? "on" : ""} onClick={() => onLang(l)}>{l.toUpperCase()}</button>)}
            </div>
            <button className="badge adm" onClick={() => setQuitting(true)} title={t.visitorView}>ADMIN</button>
          </div>
        </header>

        {!online && <div className="offline" role="status">📴 {STRINGS[lang].offline}</div>}
        {offlineUnlock && <div className="offline" role="status">📴 {t.pinOffline}</div>}
        {toast && <div className="toast shell-toast" role="status">{toast}</div>}
        {quitting && (
          <>
            <div className="sheet-bg" onClick={() => setQuitting(false)} />
            <div className="sheet fixed" role="dialog" aria-label={v.quitTitle}>
              <h2>{v.quitTitle}</h2>
              <p className="sub">{v.quitSub}</p>
              <div className="stack">
                <button className="big-btn org-toggle" onClick={onVisitorView}>{v.quit}</button>
                <button className="big-btn secondary" onClick={() => setQuitting(false)}>{v.cancel}</button>
              </div>
            </div>
          </>
        )}

        {section === "dashboard" && (
          <Dashboard fair={fair} fairs={fairs} site={site} planning={planning} checks={checks} tourist={tourist} now={now} lang={lang}
            onSection={setSection} onOpenFair={openFair} />
        )}

        {section === "map" && (
          <>
            {fair.sites.length > 1 && (
              <nav className="sites" aria-label="Sites">
                {fair.sites.map((x) => <button key={x.id} className={x.id === siteId ? "on" : ""} onClick={() => onSite(x.id)}>{x.name}</button>)}
              </nav>
            )}
            <main className="content org-map">
              <Organizer
                key={mapProgram}
                site={site}
                categories={fair.categories}
                zoneTypes={getTemplate(fair.templateId)?.zoneTypes}
                data={data}
                store={store}
                access={access}
                accessFailed={accessFailed}
                weather={weather}
                fairStart={fair.startDate}
                fairEnd={fair.endDate}
                events={events}
                tourist={tourist}
                volunteerFairId={fair.volunteerFairId}
                planning={planning}
                onPlanningChanged={refreshPlanning}
                onOpenTeam={(focus) => { refreshPlanning(); setTeamFocus(focus === "communicate"); setSection("team"); }}
                startWithProgram={mapProgram > 0}
                lang={lang}
              />
            </main>
          </>
        )}

        {section === "fairs" && (
          <Fairs fair={fair} fairs={fairs} program={data.program} now={now} lang={lang}
            standCount={(f) => (f.key === fair.key ? data.stands.length : f.stands.length)}
            onOpenFair={openFair}
            onShowSite={(id) => { onSite(id); setSection("map"); }}
            onManageProgram={() => { setMapProgram((n) => n + 1); setSection("map"); }}
            onPrintPoster={() => printAs("printing-poster")}
            toast={setToast} />
        )}

        {section === "team" && (
          <Team site={site} sites={fair.sites} fairName={fair.name} fairStart={fair.startDate} fairEnd={fair.endDate} program={data.program}
            volunteerFairId={fair.volunteerFairId} planning={planning} onRefresh={refreshPlanning} onPrint={printAs} onSite={onSite}
            focusMessages={teamFocus} toast={setToast} lang={lang} />
        )}

        {planning.data && <PrintPlanning rows={planning.data.rows} lang={lang} />}
        <PrintPoster fairName={fair.name} fairStart={fair.startDate} fairEnd={fair.endDate} sites={fair.sites} program={data.program} lang={lang} />
      </div>
    </div>
  );
}
