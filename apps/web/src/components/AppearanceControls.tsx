import type { Lang } from "@fierelink/shared";
import { useTheme } from "../theme";
import { UI } from "../uiI18n";
import { Icon } from "./Icon";
import { LanguageSelector } from "./LanguageSelector";

export function AppearanceControls({ lang, onLang }: { lang: Lang; onLang: (lang: Lang) => void }) {
  const { theme, setTheme } = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  const label = next === "light" ? UI[lang].switchToLight : UI[lang].switchToDark;

  return (
    <div className="appearance-controls">
      <button type="button" className="theme-toggle icon-btn" aria-label={label} title={label}
        onClick={() => setTheme(next)}>
        <Icon name={next === "light" ? "sun" : "moon"} />
      </button>
      <LanguageSelector lang={lang} onLang={onLang} />
    </div>
  );
}
