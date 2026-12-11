/**
 * Centre de contrôle organisateur (admin connecté) : barre latérale, barre du haut (alertes, profil, langue),
 * et la section ouverte. Sur téléphone, la barre latérale devient une barre d'onglets en bas d'écran.
 * Liens directs : #organiser (tableau de bord), #organiser/carte, #organiser/foires, #organiser/equipe, #organiser/artisans.
 */
import { type Account, type AccessPoint, type FairWeather, type Lang, type LocalEvent, type TouristIndex } from "@fierelink/shared";
import { getTemplate } from "@fierelink/shared";
import { useEffect, useState } from "react";
import { api } from "../api";
import type { DemoFair } from "../demoFair";
import { useAsync } from "../hooks";
import { UI } from "../uiI18n";
import { ORG, STRINGS } from "../i18n";
import type { FairData, useFairData } from "../store";
import { PRO } from "../pro/i18n";
import { Artisans } from "./Artisans";
import { siteChecks } from "./checks";
import { Dashboard } from "./Dashboard";
import { Communicate } from "./Communicate";
import type { OrganizerSection } from "./navigation";
import { OrganizerLayout } from "./OrganizerLayout";
import { ProgramWorkspace } from "./ProgramWorkspace";
import { Fairs } from "./Fairs";
import { Organizer } from "./Organizer";
import { PrintPlanning, PrintPoster } from "./parts";
import { VolunteerPlanningView } from "./VolunteerPlanningView";
import { Team } from "./Team";
import { Statistics } from "./Statistics";

interface Props {
  fair: DemoFair;
  /** Clé de la foire ouverte (plan, visuels) : « festa » pour la démonstration. */
  fairKey: string;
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
  /** Admin connecté. */
  account: Account;
  /** Session non confirmée par le serveur (hors ligne). */
  unverified: boolean;
  onSignOut: () => void;
  lang: Lang;
  onLang: (l: Lang) => void;
  section: OrganizerSection;
  onSection: (section: OrganizerSection) => void;
  onVisitorView: () => void;
}

export function OrganizerApp({ fair, fairKey, data, store, siteId, onSite, access, accessFailed, weather, events, tourist, now, online, account, unverified, lang, onLang, section, onSection, onSignOut, onVisitorView }: Props) {
  const t = ORG[lang];
  const [teamFocus, setTeamFocus] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const setSection = (next: OrganizerSection) => {
    setTeamFocus(false);
    onSection(next);
  };

  // Le registre et le planning proviennent de deux routes protégées de l’API.
  const [refreshKey, setRefreshKey] = useState(0);
  const planning = useAsync(() => api.volunteerPlanning(fair.volunteerFairId), `planning:${fair.volunteerFairId}:${refreshKey}`);
  const roster = useAsync(() => api.listVolunteers(fair.volunteerFairId), `roster:${fair.volunteerFairId}:${refreshKey}`);
  const refreshPlanning = () => setRefreshKey((key) => key + 1);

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

  return (
    <OrganizerLayout lang={lang} onLang={onLang} section={section} onSection={setSection}
      fairName={fair.name} siteName={site.name} alerts={checks} warnings={warnCount}
      onVisitorView={onVisitorView} onSignOut={onSignOut} accountName={account.name}>
        {!online && <div className="offline" role="status">{STRINGS[lang].offline}</div>}
        {unverified && <div className="offline" role="status">{PRO[lang].offlineSession}</div>}
        {toast && <div className="toast shell-toast" role="status">{toast}</div>}

        {section === "dashboard" && (
          <Dashboard fair={fair} site={site} data={data} roster={roster} planning={planning} checks={checks} now={now} lang={lang}
            onSection={setSection} />
        )}

        {section === "map" && (
          <>
            {fair.sites.length > 1 && (
              <nav className="sites" aria-label={UI[lang].site}>
                {fair.sites.map((x) => <button key={x.id} className={x.id === siteId ? "on" : ""} aria-pressed={x.id === siteId} onClick={() => onSite(x.id)}>{x.name}</button>)}
              </nav>
            )}
            <main className="content org-map">
              <Organizer key={site.id}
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
                onOpenTeam={(focus) => { refreshPlanning(); setTeamFocus(focus === "communicate"); onSection(focus === "communicate" ? "team" : "planning"); }}
                lang={lang}
              />
            </main>
          </>
        )}

        {section === "fairs" && (
          <Fairs fair={fair} fairKey={fairKey} program={data.program} now={now} lang={lang}
            standCount={data.stands.length}
            onShowSite={(id) => { onSite(id); setSection("map"); }}
            onManageProgram={() => setSection("program")}
            onPrintPoster={() => printAs("printing-poster")}
            toast={setToast} />
        )}

        {section === "program" && (
          <ProgramWorkspace fair={fair} data={data} store={store} site={site} onSite={onSite} lang={lang} toast={setToast} />
        )}

        {(section === "staffing" || section === "planning") && (
          <VolunteerPlanningView mode={section} site={site} sites={fair.sites} lang={lang} planning={planning}
            onSite={onSite} onRefresh={refreshPlanning} onPrint={() => printAs("printing-planning")} toast={setToast} />
        )}

        {section === "team" && (
          <Team site={site} sites={fair.sites} fairName={fair.name} fairStart={fair.startDate} fairEnd={fair.endDate} program={data.program}
            volunteerFairId={fair.volunteerFairId} planning={planning} roster={roster}
            onRefresh={refreshPlanning} onSite={onSite} onPrint={printAs}
            focusMessages={teamFocus} toast={setToast} lang={lang} />
        )}

        {section === "communicate" && (
          <Communicate fairKey={fairKey} fairName={fair.name} program={data.program} lang={lang} toast={setToast} onAddEvent={() => setSection("program")} />
        )}

        {section === "artisans" && <Artisans lang={lang} toast={setToast} />}

        {section === "statistics" && (
          <Statistics key={fairKey} fair={fair} fairKey={fairKey} data={data} lang={lang} planning={planning}
            roster={roster} refreshKey={refreshKey} onRefresh={refreshPlanning} toast={setToast} />
        )}

        {planning.data && <PrintPlanning rows={planning.data.rows} lang={lang} />}
        <PrintPoster fairName={fair.name} fairStart={fair.startDate} fairEnd={fair.endDate} sites={fair.sites} program={data.program} lang={lang} />
    </OrganizerLayout>
  );
}
