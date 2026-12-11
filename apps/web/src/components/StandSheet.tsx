/**
 * Fiche d'un stand en bas d'écran : gros texte, une seule action (fermer).
 * Non modale : la carte reste utilisable pour choisir un autre stand. Échap la ferme (où que soit le focus),
 * le focus revient à l'élément d'origine ; ouverture et fermeture animées (coupées en mouvement réduit).
 */
import { label, type CategoryDef, type Lang, type Stand } from "@fierelink/shared";
import { useEffect } from "react";
import { Icon } from "./Icon";
import { DIALOG_TEXT } from "./motionI18n";
import { STRINGS } from "../i18n";
import { useAnimatedClose } from "../motion";

interface Props { stand: Stand; category?: CategoryDef; siteName?: string; lang: Lang; onClose: () => void }

export function StandSheet({ stand, category, siteName, lang, onClose }: Props) {
  const t = STRINGS[lang];
  const d = DIALOG_TEXT[lang];
  const { closing, close } = useAnimatedClose(onClose);

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (opener?.isConnected && opener !== document.body) opener.focus();
    };
  }, [close]);

  const place = [siteName, stand.slot ? `${t.slot} ${stand.slot}` : null].filter(Boolean).join(" · ");
  return (
    <div className="sheet" role="region" aria-label={stand.name} data-closing={closing || undefined}>
      <div className="sheet-head">
        <span className="badge" >{category ? label(category.labels, lang) : stand.category}</span>
        <button className="icon-btn" onClick={close} aria-label={t.close} autoFocus><Icon name="close" /></button>
      </div>
      <h2>{stand.name}</h2>
      {stand.exhibitor && <p className="sheet-fact"><span className="muted">{d.exhibitor}</span> {stand.exhibitor}</p>}
      {place && <p className="sheet-fact"><span className="muted">{d.place}</span> {place}</p>}
      {stand.demonstration && <p className="demo">{t.demonstration} : {stand.demonstration}</p>}
      {stand.description && <p>{stand.description}</p>}
    </div>
  );
}
