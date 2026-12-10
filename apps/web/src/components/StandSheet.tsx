/** Fiche d'un stand en bas d'écran : gros texte, une seule action (fermer). */
import { label, type CategoryDef, type Lang, type Stand } from "@fierelink/shared";
import { Icon } from "./Icon";
import { STRINGS } from "../i18n";

interface Props { stand: Stand; category?: CategoryDef; lang: Lang; onClose: () => void }

export function StandSheet({ stand, category, lang, onClose }: Props) {
  const t = STRINGS[lang];
  return (
    <div className="sheet" role="region" aria-label={stand.name} onKeyDown={(event) => { if (event.key === "Escape") onClose(); }}>
      <div className="sheet-head">
        <span className="badge" >{category ? label(category.labels, lang) : stand.category}</span>
        <button className="icon-btn" onClick={onClose} aria-label={t.close} autoFocus><Icon name="close" /></button>
      </div>
      <h2>{stand.name}</h2>
      {stand.slot && <p className="muted">{t.slot} {stand.slot}</p>}
      {stand.demonstration && <p className="demo">{t.demonstration} : {stand.demonstration}</p>}
      {stand.description && <p>{stand.description}</p>}
    </div>
  );
}
