/**
 * Accueil avant l'inscription bénévole : âge minimum et informations demandées,
 * puis « Commencer » ouvre le parcours d'inscription existant.
 */
import type { Lang } from "@fierelink/shared";
import { Dialog } from "../../components/Dialog";
import { DIALOG_TEXT } from "../../components/motionI18n";
import { VOL } from "./i18n";

interface Props { lang: Lang; onStart: () => void; onClose: () => void }

export function VolunteerWelcome({ lang, onStart, onClose }: Props) {
  const v = VOL[lang];
  const d = DIALOG_TEXT[lang];
  return (
    <Dialog title={v.joinTitle} onClose={onClose} className="volunteer-welcome" actions={(close) => (<>
      <button type="button" className="big-btn secondary" onClick={close}>{d.later}</button>
      <button type="button" className="big-btn" data-autofocus onClick={onStart}>{d.start}</button>
    </>)}>
      <p>{v.joinIntro}</p>
      <p className="fl-dialog-note"><strong>{v.ageMinTitle}</strong><br />{v.ageMinText}</p>
      <h3>{d.asked}</h3>
      <ul className="fl-dialog-list">
        {[v.lastName, v.firstName, v.age, v.phone, v.availabilities].map((item) => <li key={item}>{item}</li>)}
      </ul>
    </Dialog>
  );
}
