/**
 * Orchestrateur du parcours bénévole M2 en 3 écrans (< 90s) :
 * 1. Profil rapide (bénévoles majeurs uniquement)
 * 2. Top 3 des missions matchées
 * 3. Pass Bénévole hors-ligne (localStorage) + intégration carte M3
 */
import {
  LANGS,
  type Lang,
  type ShiftMatch,
  type VolunteerPass,
  type VolunteerProfile,
  type VolunteerProfileInput,
} from "@fierelink/shared";
import { useEffect, useMemo, useState } from "react";
import { demoKeyForVolunteerFair, loadDemoFair } from "../../demoFair";
import { api } from "../../api";
import { useOnline } from "../../hooks";
import { VOL, volunteerError } from "./i18n";
import { Step1ProfileForm } from "./Step1ProfileForm";
import { Step2MissionMatch } from "./Step2MissionMatch";
import { Step3VolunteerPass } from "./Step3VolunteerPass";

export const VOLUNTEER_PASS_STORAGE_KEY = "fierelink_volunteer_pass";

type Step = 1 | 2 | 3;

interface Props {
  fairId: string;
  onBackToFair: (siteId?: string) => void;
  lang: Lang;
  onLang: (lang: Lang) => void;
}

function loadSavedPass(): VolunteerPass | null {
  try {
    const raw = localStorage.getItem(VOLUNTEER_PASS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as VolunteerPass;
    if (!parsed?.volunteer?.firstName || !parsed?.shift?.title || !parsed?.accessToken) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function savePass(pass: VolunteerPass): void {
  try {
    localStorage.setItem(VOLUNTEER_PASS_STORAGE_KEY, JSON.stringify(pass));
  } catch {
    // Stockage plein ou bloqué : on continue en mémoire
  }
}

export function clearSavedVolunteerPass(): void {
  try {
    localStorage.removeItem(VOLUNTEER_PASS_STORAGE_KEY);
  } catch {
    // Ignorer
  }
}

export function VolunteerJoinFlow({ fairId, onBackToFair, lang, onLang }: Props) {
  const t = VOL[lang];
  const fair = useMemo(() => loadDemoFair(demoKeyForVolunteerFair(fairId)), [fairId]);
  const online = useOnline();
  const [savedPass, setSavedPass] = useState<VolunteerPass | null>(() => loadSavedPass());
  const [step, setStep] = useState<Step>(() => (loadSavedPass() ? 3 : 1));
  const [draftInput, setDraftInput] = useState<VolunteerProfileInput | undefined>(undefined);
  const [volunteer, setVolunteer] = useState<VolunteerProfile | null>(null);
  const [matches, setMatches] = useState<ShiftMatch[]>([]);
  const [loading, setLoading] = useState(false);
  const [acceptingShiftId, setAcceptingShiftId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");
    if (!token || !online) return;

    api
      .getVolunteerPass(token)
      .then((pass) => {
        savePass(pass);
        setSavedPass(pass);
        setStep(3);
      })
      .catch(() => {
        // Si le pass n'existe plus côté API (redémarrage mémoire), on garde le pass localStorage si dispo
      });
  }, [online]);

  const handleProfileSubmit = async (input: VolunteerProfileInput) => {
    setDraftInput(input);
    setError(null);
    setLoading(true);
    try {
      const res = await api.registerAndMatch(input);
      setVolunteer(res.volunteer);
      setMatches(res.matches);
      setStep(2);
    } catch (err) {
      setError(volunteerError(err, lang));
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptMission = async (match: ShiftMatch) => {
    if (!volunteer) return;
    setError(null);
    setAcceptingShiftId(match.shift.id);
    try {
      const pass = await api.acceptMission({
        fairId: volunteer.fairId,
        volunteerId: volunteer.id,
        accessToken: volunteer.accessToken,
        shiftId: match.shift.id,
        matchScore: match.score,
        matchReason: match.matchReason,
      });
      savePass(pass);
      setSavedPass(pass);
      setStep(3);
    } catch (err) {
      setError(volunteerError(err, lang));
    } finally {
      setAcceptingShiftId(null);
    }
  };

  const handleReset = () => {
    clearSavedVolunteerPass();
    setSavedPass(null);
    setVolunteer(null);
    setMatches([]);
    setDraftInput(undefined);
    setError(null);
    setStep(1);
  };

  return (
    <div className="app">
      <header className="top topo">
        <div className="brand">
          <img src="/emblem.png" alt="FiereLink" width={44} height={44} />
          <div>
            <h1>{t.title}</h1>
            <p className="muted small">{fair.name} · {fair.sites.map((s) => s.name.split(" — ")[0].split(" (")[0]).join(" & ")}</p>
          </div>
        </div>
        <div className="top-actions">
          <button type="button" className="back-btn" onClick={() => onBackToFair()}>
            {t.back}
          </button>
          <div className="langs" role="group" aria-label="Langue">
            {LANGS.map((l) => (
              <button key={l} type="button" className={l === lang ? "on" : ""} onClick={() => onLang(l)}>{l.toUpperCase()}</button>
            ))}
          </div>
        </div>
      </header>

      {!online && (
        <div className="offline" role="status">
          {t.offline}
        </div>
      )}

      <div className="step-bar" aria-label={t.progress}>
        <div className={`step-pill ${step === 1 ? "on" : "done"}`}>{t.stepProfile}</div>
        <div className={`step-pill ${step === 2 ? "on" : step > 2 ? "done" : ""}`}>{t.stepMissions}</div>
        <div className={`step-pill ${step === 3 ? "on" : ""}`}>{t.stepPass}</div>
      </div>

      <main className="volunteer-scroll">
        {step === 1 && (
          <Step1ProfileForm
            fairId={fairId}
            lang={lang}
            initialValues={draftInput}
            submitting={loading}
            serverError={error}
            onSubmit={handleProfileSubmit}
          />
        )}

        {step === 2 && volunteer && (
          <Step2MissionMatch
            volunteer={volunteer}
            lang={lang}
            matches={matches}
            acceptingShiftId={acceptingShiftId}
            error={error}
            onAccept={handleAcceptMission}
            onBack={() => {
              setError(null);
              setStep(1);
            }}
          />
        )}

        {step === 3 && savedPass && (
          <Step3VolunteerPass
            pass={savedPass}
            lang={lang}
            onOpenMap={(siteId) => onBackToFair(siteId)}
            onReset={handleReset}
          />
        )}
      </main>
    </div>
  );
}
