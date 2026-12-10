/**
 * Inscription bénévole : collecte les coordonnées et disponibilités, puis confirme l'envoi.
 */
import { LANGS, type Lang, type VolunteerRegistration, type VolunteerRegistrationInput } from "@fierelink/shared";
import { useMemo, useState } from "react";
import { api } from "../../api";
import { demoKeyForVolunteerFair, loadDemoFair } from "../../demoFair";
import { useOnline } from "../../hooks";
import { VOL, slotLabel, volunteerError } from "./i18n";
import { Step1ProfileForm } from "./Step1ProfileForm";

export const VOLUNTEER_REGISTRATION_STORAGE_KEY = "fierelink_volunteer_registration";

interface Props {
  fairId: string;
  onBackToFair: (siteId?: string) => void;
  lang: Lang;
  onLang: (lang: Lang) => void;
}

function loadSavedRegistration(fairId: string): VolunteerRegistration | null {
  try {
    const raw = localStorage.getItem(VOLUNTEER_REGISTRATION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as VolunteerRegistration;
    if (parsed?.fairId !== fairId || !parsed.firstName || !parsed.lastName || !parsed.phone) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveRegistration(registration: VolunteerRegistration): void {
  try {
    localStorage.setItem(VOLUNTEER_REGISTRATION_STORAGE_KEY, JSON.stringify(registration));
  } catch {
    // Stockage plein ou bloqué.
  }
}

export function VolunteerJoinFlow({ fairId, onBackToFair, lang, onLang }: Props) {
  const t = VOL[lang];
  const fair = useMemo(() => loadDemoFair(demoKeyForVolunteerFair(fairId)), [fairId]);
  const online = useOnline();
  const [saved, setSaved] = useState<VolunteerRegistration | null>(() => loadSavedRegistration(fairId));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    try {
      localStorage.removeItem(VOLUNTEER_REGISTRATION_STORAGE_KEY);
    } catch {
      // Le formulaire reste utilisable si le stockage local est indisponible.
    }
    setSaved(null);
    setError(null);
  };

  return (
    <div className="app">
      <header className="top topo">
        <div className="brand">
          <img src="/emblem.png" alt="FiereLink" width={44} height={44} />
          <div>
            <h1>{t.title}</h1>
            <p className="muted small">{fair.name} · {fair.sites.map((site) => site.name.split(" — ")[0].split(" (")[0]).join(" & ")}</p>
          </div>
        </div>
        <div className="top-actions">
          <button type="button" className="back-btn" onClick={() => onBackToFair()}>{t.back}</button>
          <div className="langs" role="group" aria-label="Langue">
            {LANGS.map((language) => (
              <button key={language} type="button" className={language === lang ? "on" : ""} onClick={() => onLang(language)}>
                {language.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </header>

      {!online && <div className="offline" role="status">{t.offline}</div>}

      <main className="volunteer-scroll">
        {saved ? (
          <div className="volunteer-form">
            <article className="card pass-card" style={{ margin: 0 }}>
              <div className="pass-banner">
                <div>
                  <div className="muted small">{t.saved}</div>
                  <h2 style={{ margin: "0.15rem 0 0" }}>{saved.firstName} {saved.lastName}</h2>
                </div>
                <span className="score-badge">{t.confirmed}</span>
              </div>

              <div className="pass-meta">
                <div>🎂 <strong>{saved.age} {{ fr: "ans", en: "years", co: "anni", it: "anni" }[lang]}</strong></div>
                <div>📱 <strong>{saved.phone}</strong></div>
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

            <button type="button" className="btn-ghost" onClick={handleReset}>{t.edit}</button>
          </div>
        ) : (
          <Step1ProfileForm
            fairId={fairId}
            lang={lang}
            submitting={loading}
            serverError={error}
            onSubmit={handleSubmit}
          />
        )}
      </main>
    </div>
  );
}
