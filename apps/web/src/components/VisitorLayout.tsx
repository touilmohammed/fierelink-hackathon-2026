/**
 * Cadre de l'application visiteur.
 * Ordinateur : une barre en haut (marque, onglets, Bénévole / Espace pro, langue, thème).
 * Téléphone : une ligne fine en haut (marque, langue) et les onglets en bas, comme une application ;
 * Bénévole, Espace pro, thème et choix de la foire sont dans l'onglet « Plus ».
 */
import { LANGS, type Lang } from "@fierelink/shared";
import type { ReactNode } from "react";
import type { DemoFair } from "../demoFair";
import { STRINGS } from "../i18n";
import { PRO } from "../pro/i18n";
import { UI } from "../uiI18n";
import { useTheme } from "../theme";
import { Icon, type IconName } from "./Icon";

export type VisitorTab = "plan" | "program" | "weather" | "more" | "organize";

interface Props {
  lang: Lang;
  onLang: (lang: Lang) => void;
  fair: DemoFair;
  tab: VisitorTab;
  onTab: (tab: VisitorTab) => void;
  onJoin: () => void;
  hasSavedRegistration: boolean;
  online: boolean;
  children: ReactNode;
}

export function VisitorLayout({ lang, onLang, fair, tab, onTab, onJoin, hasSavedRegistration, online, children }: Props) {
  const t = STRINGS[lang];
  const d = UI[lang];
  const { theme, setTheme } = useTheme();
  const nextTheme = theme === "dark" ? "light" : "dark";
  const themeLabel = nextTheme === "light" ? d.switchToLight : d.switchToDark;
  const pages: { key: VisitorTab; icon: IconName; label: string; mobileOnly?: boolean }[] = [
    { key: "plan", icon: "map", label: t.plan },
    { key: "program", icon: "program", label: t.program },
    { key: "weather", icon: "info", label: d.infoTab },
    { key: "more", icon: "more", label: d.moreTab, mobileOnly: true },
  ];
  return (
    <div className="app visitor">
      <a className="skip-link" href="#visitor-content" onClick={(event) => {
        event.preventDefault();
        document.getElementById("visitor-content")?.focus();
      }}>{d.skip}</a>
      <header className="visitor-header">
        <button type="button" className="visitor-brand" onClick={() => onTab("plan")}>
          <span className="visitor-mark" aria-hidden="true" />
          <span className="visitor-wordmark">FiereLink</span>
          <span className="visitor-fairname">{fair.name}</span>
        </button>
        <div className="top-actions">
          <button type="button" className="org-toggle" onClick={() => onTab("organize")}>{PRO[lang].proTitle}</button>
          <button type="button" className="join-cta" onClick={onJoin}>{hasSavedRegistration ? t.myPass : t.volunteerCta}</button>
        </div>
        <div className="header-tools">
          <button type="button" className="theme-toggle icon-btn" aria-label={themeLabel} title={themeLabel}
            onClick={() => setTheme(nextTheme)}>
            <Icon name={nextTheme === "light" ? "sun" : "moon"} />
          </button>
          <label className="lang-select">
            <span className="visually-hidden">{d.language}</span>
            <Icon name="globe" />
            <select value={lang} onChange={(event) => onLang(event.target.value as Lang)}>
              {LANGS.map((code) => <option key={code} value={code}>{code.toUpperCase()}</option>)}
            </select>
          </label>
        </div>
      </header>
      <nav className="tabs visitor-tabs" aria-label={d.navigation}>
        {pages.map(({ key, icon, label, mobileOnly }) => (
          <button key={key} type="button" className={`${tab === key ? "on" : ""}${mobileOnly ? " mobile-only" : ""}`}
            aria-current={tab === key ? "page" : undefined} onClick={() => onTab(key)}>
            <Icon name={icon} /><span>{label}</span>
          </button>
        ))}
      </nav>
      {!online && <div className="offline" role="status">{t.offline}</div>}
      <main id="visitor-content" tabIndex={-1} className="content">
        {tab !== "plan" && tab !== "more" && <h1 className="visitor-section-title serif">{fair.name}</h1>}
        {children}
      </main>
    </div>
  );
}
