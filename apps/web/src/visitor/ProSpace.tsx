/** Espace pro (maquette) : une porte d'entrée par rôle — organisateur (code PIN), bénévole, exposant. */
import type { Lang } from "@fierelink/shared";
import { NavCard } from "../components/Icon";
import { VIS } from "./visitorI18n";

export function ProSpace({ lang, hasPass, onOrganizer, onVolunteer, onExhibitor }: {
  lang: Lang; hasPass: boolean; onOrganizer: () => void; onVolunteer: () => void; onExhibitor: () => void;
}) {
  const v = VIS[lang];
  return (
    <div className="page pro stagger">
      <div>
        <h2 className="page-title">{v.proTitle}</h2>
        <p className="sub">{v.proSub}</p>
      </div>
      <NavCard icon="lock" title={v.asOrganizer} sub={v.asOrganizerSub} onClick={onOrganizer} />
      <NavCard icon="user" title={v.asVolunteer} sub={hasPass ? v.passSub : v.asVolunteerSub} onClick={onVolunteer} />
      <NavCard icon="store" title={v.asExhibitor} sub={v.asExhibitorSub} onClick={onExhibitor} />
      <p className="note">{v.proNote}</p>
    </div>
  );
}
