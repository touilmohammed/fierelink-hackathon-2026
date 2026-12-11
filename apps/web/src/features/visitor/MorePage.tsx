/**
 * Onglet « Plus » (téléphone) : ce qui ne tient pas dans la barre du haut.
 * Bénévolat, espace pro et langue.
 */
import { LANGS, type Lang } from "@fierelink/shared";
import { Icon } from "../../components/Icon";
import { STRINGS } from "../../i18n";
import { PRO } from "../../pro/i18n";
import { UI } from "../../uiI18n";

interface Props {
  lang: Lang;
  onLang: (lang: Lang) => void;
  hasSavedRegistration: boolean;
  onJoin: () => void;
  onPro: () => void;
}

export function MorePage({ lang, onLang, hasSavedRegistration, onJoin, onPro }: Props) {
  const t = STRINGS[lang];
  const d = UI[lang];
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
          <button type="button" className="text-link" onClick={onPro}>{PRO[lang].loginBtn}</button>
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
      </section>

      <p className="muted small more-sources">{d.sources}</p>
    </div>
  );
}
