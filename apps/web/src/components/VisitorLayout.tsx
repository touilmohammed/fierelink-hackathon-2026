/**
 * Cadre de l'application visiteur.
 * Ordinateur : une barre en haut (marque, onglets, Bénévole / Espace pro, langue, thème).
 * Téléphone : une ligne fine en haut (marque, langue) et les onglets en bas, comme une application ;
 * Bénévole, Espace pro, thème et choix de la foire sont dans l'onglet « Plus ».
 */
import { LANGS, type Lang } from "@fierelink/shared";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { DemoFair } from "../demoFair";
import { fairDates } from "../communication";
import { STRINGS } from "../i18n";
import { PRO } from "../pro/i18n";
import { UI } from "../uiI18n";
import { cssToken, motionToken, prefersReducedMotion, useSpin } from "../motion";
import { Compass } from "./Compass";
import { RouteDecoration } from "./RouteDecoration";
import { Icon, type IconName } from "./Icon";
import { MOTION_TEXT } from "./motionI18n";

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
  const pages: { key: VisitorTab; icon: IconName; label: string; mobileOnly?: boolean }[] = [
    { key: "plan", icon: "map", label: t.plan },
    { key: "program", icon: "program", label: t.program },
    { key: "weather", icon: "info", label: d.infoTab },
    { key: "more", icon: "more", label: d.moreTab, mobileOnly: true },
  ];
  const m = MOTION_TEXT[lang];
  const logo = useSpin();
  const indicator = useTabIndicator(tab, lang);
  const mainRef = useScreenFade(tab);
  return (
    <div className="app visitor">
      <a className="skip-link" href="#visitor-content" onClick={(event) => {
        event.preventDefault();
        document.getElementById("visitor-content")?.focus();
      }}>{d.skip}</a>
      <header className={`visitor-header${tab === "program" || tab === "weather" ? " has-band" : ""}`}>
        <button type="button" className="visitor-brand" aria-label={m.home(fair.name)} onClick={() => { logo.spin(); onTab("plan"); }}>
          <span className="visitor-mark" aria-hidden="true" data-spin={logo.spinning || undefined} onAnimationEnd={logo.onAnimationEnd} />
          <span className="visitor-wordmark">FiereLink</span>
          <span className="visitor-fairname">{fair.name}</span>
        </button>
        <div className="top-actions">
          <button type="button" className="org-toggle" onClick={() => onTab("organize")}>{PRO[lang].proTitle}</button>
          <button type="button" className="join-cta" onClick={onJoin}>{hasSavedRegistration ? t.myPass : t.volunteerCta}</button>
        </div>
        <div className="header-tools">
          {/* Téléphone et tablette : l'accès organisateur reste visible dans l'en-tête (le bouton « Espace professionnel » y est masqué). */}
          <button type="button" className="text-link org-link" onClick={() => onTab("organize")} aria-label={PRO[lang].orgLinkLabel}>{PRO[lang].orgLink}</button>
          <label className="lang-select">
            <span className="visually-hidden">{d.language}</span>
            <Icon name="globe" />
            <select value={lang} onChange={(event) => onLang(event.target.value as Lang)}>
              {LANGS.map((code) => <option key={code} value={code}>{code.toUpperCase()}</option>)}
            </select>
          </label>
        </div>
      </header>
      <nav ref={indicator.navRef} className={`tabs visitor-tabs${indicator.style ? " has-indicator" : ""}`} aria-label={d.navigation}>
        {pages.map(({ key, icon, label, mobileOnly }) => (
          <button key={key} type="button" className={`${tab === key ? "on" : ""}${mobileOnly ? " mobile-only" : ""}`}
            aria-current={tab === key ? "page" : undefined} onClick={() => onTab(key)}>
            <Icon name={icon} /><span>{label}</span>
          </button>
        ))}
        {/* Soulignement de l'onglet actif : un seul trait qui glisse d'un onglet à l'autre. */}
        {indicator.style && <span className="tab-indicator" aria-hidden="true" style={indicator.style} />}
      </nav>
      {!online && <div className="offline" role="status">{t.offline}</div>}
      {/* Tracé d'exploration, monté une seule fois : marges des écrans publics, jamais sur la carte. */}
      <RouteDecoration active={tab !== "plan"} />
      <main ref={mainRef} id="visitor-content" tabIndex={-1} className="content">
        {tab !== "plan" && tab !== "more" && (
          <div className="visitor-band">
            <div className="visitor-band-text">
              <h1 className="visitor-section-title">{fair.name}</h1>
              <p className="visitor-band-dates">{fairDates(fair.startDate, fair.endDate, lang)}</p>
            </div>
            <Compass label={m.compass} className="band-compass" />
          </div>
        )}
        {children}
      </main>
    </div>
  );
}

/**
 * Position du trait sous l'onglet actif (transform seulement : translateX et scaleX d'un trait de 1 px).
 * Recalculée quand l'onglet, la langue ou la largeur changent. null tant que rien n'est mesuré
 * (l'onglet garde alors son soulignement fixe).
 */
function useTabIndicator(tab: VisitorTab, lang: Lang) {
  const navRef = useRef<HTMLElement>(null);
  const [style, setStyle] = useState<CSSProperties | null>(null);
  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const measure = () => {
      const active = nav.querySelector<HTMLElement>("button.on");
      if (!active || active.offsetWidth === 0) return setStyle(null);
      setStyle({ "--ind-x": `${active.offsetLeft}px`, "--ind-w": active.offsetWidth } as CSSProperties);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(nav);
    void document.fonts?.ready.then(measure);
    return () => observer.disconnect();
  }, [tab, lang]);
  return { navRef, style };
}

/** Fondu court du contenu quand on change d'écran (opacity seulement), sauf au premier affichage. */
function useScreenFade(tab: VisitorTab) {
  const ref = useRef<HTMLElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (prefersReducedMotion() || !ref.current?.animate) return;
    ref.current.animate([{ opacity: 0 }, { opacity: 1 }], { duration: motionToken("--motion-screen"), easing: cssToken("--motion-ease") || "ease-out" });
  }, [tab]);
  return ref;
}
