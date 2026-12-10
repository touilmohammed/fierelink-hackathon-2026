import type { Lang } from "@fierelink/shared";
import type { ReactNode } from "react";
import type { DemoFair } from "../demoFair";
import { STRINGS } from "../i18n";
import { PRO } from "../pro/i18n";
import { UI } from "../uiI18n";
import { AppearanceControls } from "./AppearanceControls";
import { Icon } from "./Icon";

export type VisitorTab = "plan" | "program" | "weather" | "organize";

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

const pages = [
  { key: "plan", icon: "map" },
  { key: "program", icon: "program" },
  { key: "weather", icon: "sun" },
] as const;

export function VisitorLayout({ lang, onLang, fair, tab, onTab, onJoin, hasSavedRegistration, online, children }: Props) {
  const t = STRINGS[lang];
  const d = UI[lang];
  return (
    <div className="app visitor">
      <a className="skip-link" href="#visitor-content" onClick={(event) => {
        event.preventDefault();
        document.getElementById("visitor-content")?.focus();
      }}>{d.skip}</a>
      <header className="visitor-header">
        <span className="visitor-wordmark">FiereLink</span>
        <nav className="tabs" aria-label={d.navigation}>
          {pages.map(({ key, icon }) => (
            <button key={key} type="button" className={tab === key ? "on" : ""}
              aria-current={tab === key ? "page" : undefined} onClick={() => onTab(key)}>
              <Icon name={icon} /><span>{t[key]}</span>
            </button>
          ))}
        </nav>
        <div className="top-actions">
          <button type="button" className="org-toggle" onClick={() => onTab("organize")}>{PRO[lang].proTitle}</button>
          <button type="button" className="join-cta" onClick={onJoin}>{hasSavedRegistration ? t.myPass : t.volunteerCta}</button>
          <AppearanceControls lang={lang} onLang={onLang} />
        </div>
      </header>
      {!online && <div className="offline" role="status">{t.offline}</div>}
      <main id="visitor-content" tabIndex={-1} className="content">
        {tab !== "plan" && <h1 className="visitor-section-title">{fair.name}</h1>}
        {children}
      </main>
    </div>
  );
}
