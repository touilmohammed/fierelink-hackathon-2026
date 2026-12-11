import type { Lang } from "@fierelink/shared";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { Icon } from "../components/Icon";
import { AppearanceControls } from "../components/AppearanceControls";
import { ORG } from "../i18n";
import { PRO } from "../pro/i18n";
import { UI } from "../uiI18n";
import { PushSettings, usePushSettings } from "../features/push/PushSettings";
import type { CheckItem } from "../logistics";
import { AlertDialog } from "./AlertDialog";
import { COMM } from "./communicateI18n";
import { SHELL } from "./shellI18n";
import type { OrganizerSection } from "./navigation";

interface Props {
  lang: Lang;
  onLang: (lang: Lang) => void;
  section: OrganizerSection;
  onSection: (section: OrganizerSection) => void;
  fairName: string;
  siteName: string;
  alerts: CheckItem[];
  warnings: number;
  onVisitorView: () => void;
  onSignOut: () => void;
  accountName: string;
  accountId: string;
  children: ReactNode;
}

export function OrganizerLayout({ lang, onLang, section, onSection, fairName, siteName, alerts, warnings, onVisitorView, onSignOut, accountName, accountId, children }: Props) {
  const d = UI[lang];
  const s = SHELL[lang];
  const [alertsOpen, setAlertsOpen] = useState(false);
  const pushSettings = usePushSettings(accountId, lang, alertsOpen);
  // Barre d'onglets du bas (téléphone) : l'onglet actif reste visible même quand la barre défile.
  useEffect(() => {
    document.querySelector(".side-nav button.on")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [section]);
  const labels = {
    dashboard: [s.navDashboard, s.navDashboardShort],
    fairs: [s.navFairs, s.navFairsShort],
    program: [d.program, d.shortProgram],
    map: [d.locations, s.navMapShort],
    staffing: [d.staffing, d.shortStaffing],
    planning: [d.planning, d.shortPlanning],
    team: [d.team, s.navTeamShort],
    communicate: [COMM[lang].nav, COMM[lang].navShort],
    artisans: [PRO[lang].navArtisans, PRO[lang].navArtisans],
  };
  function link(key: OrganizerSection) {
    return (
      <button key={key} className={section === key ? "on" : ""} aria-current={section === key ? "page" : undefined}
        onClick={() => onSection(key)}>
        <span className="nav-icon">{key !== "communicate" && <Icon name={key} />}</span>
        <span className="nav-label">{labels[key][0]}</span>
        <span className="nav-short">{labels[key][1]}</span>
      </button>
    );
  }
  return (
    <div className="org-shell">
      <a className="skip-link" href="#organizer-content" onClick={(event) => {
        event.preventDefault();
        const main = document.querySelector<HTMLElement>("#organizer-content main");
        if (main) { main.tabIndex = -1; main.focus(); }
      }}>{d.skip}</a>
      <aside className="org-side">
        <div className="side-brand">
          <div className="wordmark"><img src="/emblem-ink.png" alt="" width={42} height={42} />FiereLink</div>
          <span>{s.control}</span>
        </div>
        <nav className="side-nav" aria-label={s.control}>
          <div className="side-nav-heading">{d.general}</div>
          {link("dashboard")}
          {link("fairs")}
          <div className="side-nav-heading">{d.fairGroup}</div>
          {(["program", "map", "staffing", "planning", "team", "communicate", "artisans"] as const).map(link)}
        </nav>
      </aside>

      <div className="org-main" id="organizer-content">
        <header className="org-top">
          <div className="org-top-title">
            <h1>{labels[section][0]}</h1>
            {section !== "dashboard" && <p className="muted small">{fairName}</p>}
          </div>
          <div className="org-top-actions">
            {/* « Alertes » en lien texte, le nombre dans une étiquette carrée (icône seule sur téléphone). */}
            <button type="button" className="bell" onClick={() => setAlertsOpen(true)}
              aria-label={`${s.alerts} (${warnings})`} title={s.alerts}>
              <Icon name="bell" />
              <span className="bell-label">{s.alerts}</span>
              <span className={`bell-count${warnings > 0 ? "" : " is-zero"}`}>{warnings}</span>
            </button>
            <AppearanceControls lang={lang} onLang={onLang} />
            <button type="button" className="org-toggle text-link visitor-view" onClick={onVisitorView} aria-label={ORG[lang].visitorView}>
              <Icon name="eye" /> <span className="toggle-label">{ORG[lang].visitorView}</span>
            </button>
            <span className="profile-name">{accountName}</span>
            <button type="button" className="org-toggle text-link no-arrow session-lock" onClick={onSignOut} title={PRO[lang].logout}>{PRO[lang].logout}</button>
          </div>
        </header>
        {children}
      </div>
      {alertsOpen && <AlertDialog alerts={alerts} siteName={siteName} lang={lang} onClose={() => setAlertsOpen(false)}
        settings={<PushSettings lang={lang} settings={pushSettings} />}
        onOpenSection={(target) => { setAlertsOpen(false); onSection(target); }} />}
    </div>
  );
}
