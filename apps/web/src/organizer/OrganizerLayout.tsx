import type { Lang } from "@fierelink/shared";
import type { ReactNode } from "react";
import { useState } from "react";
import { Icon } from "../components/Icon";
import { AppearanceControls } from "../components/AppearanceControls";
import { Dialog } from "../components/Dialog";
import { LangSelect } from "../components/LangSelect";
import { ORG } from "../i18n";
import { PRO } from "../pro/i18n";
import { UI } from "../uiI18n";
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
  children: ReactNode;
}

export function OrganizerLayout({ lang, onLang, section, onSection, fairName, siteName, alerts, warnings, onVisitorView, onSignOut, accountName, children }: Props) {
  const d = UI[lang];
  const s = SHELL[lang];
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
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
  const tabSections: [OrganizerSection, string][] = [["dashboard", s.navDashboard], ["team", s.tabVolunteers], ["communicate", COMM[lang].nav]];
  const pick = (key: OrganizerSection) => { setMenuOpen(false); onSection(key); };
  const fairSections = ["program", "map", "staffing", "planning", "team", "communicate", "artisans"] as const;
  function link(key: OrganizerSection, onPick: (key: OrganizerSection) => void = onSection) {
    return (
      <button key={key} type="button" className={section === key ? "on" : ""} aria-current={section === key ? "page" : undefined}
        onClick={() => onPick(key)}>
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
          {fairSections.map((key) => link(key))}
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
            {/* Téléphone : la même liste déroulante que la vue visiteur (globe + « FR »). */}
            <span className="org-lang-mobile"><LangSelect lang={lang} onLang={onLang} /></span>
            <button type="button" className="org-toggle text-link visitor-view" onClick={onVisitorView} aria-label={ORG[lang].visitorView}>
              <Icon name="eye" /> <span className="toggle-label">{ORG[lang].visitorView}</span>
            </button>
            <span className="profile-name">{accountName}</span>
            <button type="button" className="org-toggle text-link no-arrow session-lock" onClick={onSignOut} title={PRO[lang].logout}>{PRO[lang].logout}</button>
          </div>
        </header>
        {children}
      </div>
      {/* Téléphone : barre d'onglets du bas, sur le modèle de la vue visiteur ; « Plus » ouvre le menu complet. */}
      <nav className="org-tabs" aria-label={s.control}>
        {tabSections.map(([key, label]) => (
          <button key={key} type="button" className={section === key ? "on" : ""} aria-current={section === key ? "page" : undefined}
            onClick={() => onSection(key)}><span>{label}</span></button>
        ))}
        <button type="button" className={menuOpen || !tabSections.some(([key]) => key === section) ? "on" : ""}
          aria-haspopup="dialog" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}><span>{d.moreTab}</span></button>
      </nav>
      {menuOpen && (
        <Dialog title={s.menuTitle} className="org-menu" onClose={() => setMenuOpen(false)}
          actions={(close) => (
            <>
              <button type="button" className="text-link" onClick={() => { setMenuOpen(false); onVisitorView(); }}>{ORG[lang].visitorView}</button>
              <button type="button" className="text-link no-arrow" onClick={() => { setMenuOpen(false); onSignOut(); }}>{PRO[lang].logout}</button>
              <button type="button" className="text-link no-arrow" onClick={close}>{s.closeMenu}</button>
            </>
          )}>
          {/* Choisir une entrée ferme le menu ; le focus revient à l'onglet « Plus ». */}
          <nav className="org-menu-nav" aria-label={s.control}>
            <h3>{d.general}</h3>
            {link("dashboard", pick)}
            {link("fairs", pick)}
            <h3>{d.fairGroup}</h3>
            {fairSections.map((key) => link(key, pick))}
          </nav>
        </Dialog>
      )}
      {alertsOpen && <AlertDialog alerts={alerts} siteName={siteName} lang={lang} onClose={() => setAlertsOpen(false)}
        onOpenSection={(target) => { setAlertsOpen(false); onSection(target); }} />}
    </div>
  );
}
