import { LANGS, type Lang } from "@fierelink/shared";
import { UI } from "../uiI18n";

export function LanguageSelector({ lang, onLang }: { lang: Lang; onLang: (lang: Lang) => void }) {
  return (
    <div className="langs" role="group" aria-label={UI[lang].language}>
      {LANGS.map((code) => (
        <button key={code} type="button" aria-pressed={lang === code} className={lang === code ? "on" : ""}
          onClick={() => onLang(code)}>{code.toUpperCase()}</button>
      ))}
    </div>
  );
}
