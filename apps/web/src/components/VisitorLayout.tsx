import type { Lang } from "@fierelink/shared";
import type { ReactNode } from "react";
import { fairDates } from "../communication";
import type { DemoFair } from "../demoFair";
import { ORG, STRINGS } from "../i18n";
import { PRO } from "../pro/i18n";
import { UI } from "../uiI18n";
import { LanguageSelector } from "./LanguageSelector";

export type VisitorTab = "plan" | "program" | "weather" | "organize";

interface Props {
  lang: Lang;
  onLang: (lang: Lang) => void;
  fair: DemoFair;
  tab: VisitorTab;
  onTab: (tab: VisitorTab) => void;
  desktopOverview: boolean;
  siteId: string;
  onSite: (siteId: string) => void;
  onJoin: () => void;
  hasSavedRegistration: boolean;
  online: boolean;
  children: ReactNode;
}

export function VisitorLayout({ lang, onLang, fair, tab, onTab, desktopOverview, siteId, onSite, onJoin, hasSavedRegistration, online, children }: Props) {
  const t = STRINGS[lang];
  const d = UI[lang];
  const pages = ["plan", "program", "weather"] as const;
  return (
    <div className={`app visitor${desktopOverview ? " has-overview" : ""}`}>
      <a className="skip-link" href="#visitor-content" onClick={(event) => {
        event.preventDefault();
        document.getElementById("visitor-content")?.focus();
      }}>{d.skip}</a>
      <header className="top">
        <div className="brand">
          <img src="/emblem.png" alt="FiereLink" width={44} height={44} />
          <div>
            <h1>{fair.name}</h1>
            <p className="muted small">{fairDates(fair.startDate, fair.endDate, lang)} · {fair.sites.map((site) => site.name).join(" · ")}</p>
          </div>
        </div>
        <div className="top-actions">
          <button type="button" className="org-toggle" onClick={() => onTab(tab === "organize" ? "plan" : "organize")}>
            {tab === "organize" ? ORG[lang].visitorView : PRO[lang].proTitle}
          </button>
          <button type="button" className="join-cta" onClick={onJoin}>{hasSavedRegistration ? t.myPass : t.volunteerCta}</button>
          <LanguageSelector lang={lang} onLang={onLang} />
        </div>
      </header>

      {!online && <div className="offline" role="status">{t.offline}</div>}

      {tab !== "organize" && <nav className="tabs" aria-label={d.navigation}>
        {pages.map((page) => <button key={page} type="button" className={tab === page ? "on" : ""}
          aria-current={tab === page ? "page" : undefined} onClick={() => onTab(page)}><span>{t[page]}</span></button>)}
      </nav>}

      {tab !== "organize" && (desktopOverview || tab !== "program") && fair.sites.length > 1 && (
        <nav className="sites" aria-label={d.site}>
          {fair.sites.map((site) => (
            <button key={site.id} type="button" className={site.id === siteId ? "on" : ""}
              aria-pressed={site.id === siteId} onClick={() => onSite(site.id)}>{site.name}</button>
          ))}
        </nav>
      )}

      <main id="visitor-content" tabIndex={-1} className={`content${desktopOverview || tab === "plan" ? " is-plan" : ""}`}>{children}</main>
    </div>
  );
}
