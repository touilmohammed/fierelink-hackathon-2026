import { LANGS, type Lang } from "@fierelink/shared";
import { UI } from "../uiI18n";
import { Icon } from "./Icon";

/** Sélecteur de langue compact des en-têtes de téléphone : globe + liste déroulante (« FR »). */
export function LangSelect({ lang, onLang }: { lang: Lang; onLang: (lang: Lang) => void }) {
  return (
    <label className="lang-select">
      <span className="visually-hidden">{UI[lang].language}</span>
      <Icon name="globe" />
      <select value={lang} onChange={(event) => onLang(event.target.value as Lang)}>
        {LANGS.map((code) => <option key={code} value={code}>{code.toUpperCase()}</option>)}
      </select>
    </label>
  );
}
