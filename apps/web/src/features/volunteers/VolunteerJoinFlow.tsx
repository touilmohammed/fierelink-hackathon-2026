/**
 * Inscription bénévole : collecte les coordonnées et disponibilités, puis confirme l'envoi.
 */
import { type Lang, type VolunteerRegistration, type VolunteerRegistrationInput } from "@fierelink/shared";
import { useMemo, useState } from "react";
import { AppearanceControls } from "../../components/AppearanceControls";
import { ConfirmDialog } from "../../components/ConfirmDialog";
import { fairDates } from "../../communication";
import { ORG } from "../../i18n";
import { UI } from "../../uiI18n";
import { api } from "../../api";
import { demoKeyForVolunteerFair, loadDemoFair } from "../../demoFair";
import { useOnline } from "../../hooks";
import { VOL, slotLabel, volunteerError } from "./i18n";
import { Step1ProfileForm } from "./Step1ProfileForm";

import { clearSavedRegistration, loadSavedRegistration, saveRegistration } from "./registration";

interface Props {
  fairId: string;
  onBackToFair: (siteId?: string) => void;
  lang: Lang;
  onLang: (lang: Lang) => void;
}

export function VolunteerJoinFlow({ fairId, onBackToFair, lang, onLang }: Props) {
  const t = VOL[lang];
  const fair = useMemo(() => loadDemoFair(demoKeyForVolunteerFair(fairId)), [fairId]);
  const online = useOnline();
  const [saved, setSaved] = useState<VolunteerRegistration | null>(() => loadSavedRegistration(fairId));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSubmit = async (input: VolunteerRegistrationInput) => {
    setError(null);
    setLoading(true);
    try {
      const { volunteer } = await api.registerVolunteer(input);
      saveRegistration(volunteer);
      setSaved(volunteer);
    } catch (err) {
      setError(volunteerError(err, lang));
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    clearSavedRegistration();
    setSaved(null);
    setConfirmReset(false);
    setError(null);
  };

  return (
    <div className="app volunteer-layout">
      <header className="top">
        <div className="brand">
          <img src="/emblem.png" alt="FiereLink" width={44} height={44} />
          <div>
            <h1>{t.title}</h1>
            <p className="muted small">{fair.name} · {fairDates(fair.startDate, fair.endDate, lang)}</p>
          </div>
        </div>
        <div className="top-actions">
          <button type="button" className="back-btn" onClick={() => onBackToFair()}>{t.back}</button>
          <AppearanceControls lang={lang} onLang={onLang} />
        </div>
      </header>

      {!online && <div className="offline" role="status">{t.offline}</div>}

      <main className="volunteer-scroll">
        <ol className="step-bar" aria-label={t.title}>
          <li className={`step-pill ${saved ? "done" : "on"}`} aria-current={saved ? undefined : "step"}>{UI[lang].registration}</li>
          <li className={`step-pill ${saved ? "on" : ""}`} aria-current={saved ? "step" : undefined}>{UI[lang].confirmation}</li>
        </ol>
        {saved ? (
          <div className="volunteer-form">
            <article className="pass-card">
              <div className="pass-banner">
                <div>
                  <div className="muted small">{t.saved}</div>
                  <h2>{saved.firstName} {saved.lastName}</h2>
                </div>
                <span className="score-badge">{t.confirmed}</span>
              </div>

              <div className="pass-meta">
                <div><span className="muted">{t.age}</span> <strong>{saved.age} {{ fr: "ans", en: "years", co: "anni", it: "anni" }[lang]}</strong></div>
                <div><span className="muted">{t.phone}</span> <strong>{saved.phone}</strong></div>
              </div>

              <div className="field">
                <span className="field-label">{t.availabilities}</span>
                <div className="chips chips-grid">
                  {saved.availabilities.map((slot) => (
                    <span key={slot} className="slot-badge">{slotLabel(slot, lang)}</span>
                  ))}
                </div>
              </div>

              <div className="demo">{t.next}</div>
              <button type="button" className="btn-primary" onClick={() => onBackToFair()}>
                {t.returnToFair}
              </button>
            </article>

            <button type="button" className="btn-ghost" onClick={() => setConfirmReset(true)}>{t.edit}</button>
            {confirmReset && <ConfirmDialog title={t.edit} detail={t.resetHelp} cancelLabel={ORG[lang].no} confirmLabel={ORG[lang].yes}
              onCancel={() => setConfirmReset(false)} onConfirm={handleReset} />}
          </div>
        ) : (
          <Step1ProfileForm
            fairId={fairId}
            lang={lang}
            submitting={loading}
            online={online}
            serverError={error}
            onSubmit={handleSubmit}
          />
        )}
      </main>
    </div>
  );
}
