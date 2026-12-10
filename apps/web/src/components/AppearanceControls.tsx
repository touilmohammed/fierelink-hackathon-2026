import type { Lang } from "@fierelink/shared";
import { LanguageSelector } from "./LanguageSelector";

/** Réglages d'affichage des en-têtes : la langue (une seule apparence, claire). */
export function AppearanceControls({ lang, onLang }: { lang: Lang; onLang: (lang: Lang) => void }) {
  return (
    <div className="appearance-controls">
      <LanguageSelector lang={lang} onLang={onLang} />
    </div>
  );
}
