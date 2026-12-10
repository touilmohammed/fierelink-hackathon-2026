/**
 * Onglet « Plus » (téléphone) : ce qui ne tient pas dans la barre du haut.
 * Bénévolat, espace pro, langue, thème et choix de la foire de démonstration.
 */
import { LANGS, type Lang } from "@fierelink/shared";
import { Icon } from "../../components/Icon";
import { DEMOS, type DemoFair, type DemoKey } from "../../demoFair";
import { STRINGS } from "../../i18n";
import { PRO } from "../../pro/i18n";
import { useTheme } from "../../theme";
import { UI } from "../../uiI18n";

interface Props {
  lang: Lang;
  onLang: (lang: Lang) => void;
  fair: DemoFair;
  hasSavedRegistration: boolean;
  onJoin: () => void;
  onPro: () => void;
  onFair: (key: DemoKey) => void;
}

const demos = Object.keys(DEMOS) as DemoKey[];

export function MorePage({ lang, onLang, fair, hasSavedRegistration, onJoin, onPro, onFair }: Props) {
  const t = STRINGS[lang];
  const d = UI[lang];
  const { theme, setTheme } = useTheme();
  return (
    <div className="list more-page">
      <section className="more-card more-volunteer">
        <span className="more-icon" aria-hidden="true"><Icon name="heart" /></span>
        <div>
          <h2>{hasSavedRegistration ? d.myRegistration : d.volunteerTitle}</h2>
          <p className="muted">{d.volunteerText}</p>
          <button type="button" className="btn-primary" onClick={onJoin}>{hasSavedRegistration ? t.myPass : t.volunteerCta}</button>
        </div>
      </section>

      <section className="more-card">
        <span className="more-icon" aria-hidden="true"><Icon name="lock" /></span>
        <div>
          <h2>{PRO[lang].proTitle}</h2>
          <p className="muted">{d.proText}</p>
          <button type="button" className="btn-secondary" onClick={onPro}>{PRO[lang].loginBtn}</button>
        </div>
      </section>

      <section className="more-settings" aria-label={d.appearance}>
        <div className="more-row">
          <span>{d.language}</span>
          <div className="seg" role="group" aria-label={d.language}>
            {LANGS.map((code) => (
              <button key={code} type="button" className={lang === code ? "on" : ""} aria-pressed={lang === code}
                onClick={() => onLang(code)}>{code.toUpperCase()}</button>
            ))}
          </div>
        </div>
        <div className="more-row">
          <span>{d.appearance}</span>
          <div className="seg" role="group" aria-label={d.appearance}>
            <button type="button" className={theme === "light" ? "on" : ""} aria-pressed={theme === "light"} onClick={() => setTheme("light")}>{d.themeLight}</button>
            <button type="button" className={theme === "dark" ? "on" : ""} aria-pressed={theme === "dark"} onClick={() => setTheme("dark")}>{d.themeDark}</button>
          </div>
        </div>
        <label className="more-row">
          <span>{d.fairLabel}</span>
          <select value={fair.key} onChange={(event) => onFair(event.target.value as DemoKey)}>
            {demos.map((key) => <option key={key} value={key}>{DEMOS[key].seed.fair.name}</option>)}
          </select>
        </label>
      </section>

      <p className="muted small more-sources">{d.sources}</p>
    </div>
  );
}
