/**
 * Écran 2 (M2) — Top 3 des missions matchées avec score et explication naturelle.
 */
import type { Lang, ShiftMatch, VolunteerProfile } from "@fierelink/shared";
import { SKILL_LABELS, VOL, slotLabel } from "./i18n";

interface Props {
  volunteer: VolunteerProfile;
  lang: Lang;
  matches: ShiftMatch[];
  acceptingShiftId: string | null;
  error?: string | null;
  onAccept: (match: ShiftMatch) => void;
  onBack: () => void;
}

export function Step2MissionMatch({ volunteer, lang, matches, acceptingShiftId, error, onAccept, onBack }: Props) {
  const t = VOL[lang];
  return (
    <div className="volunteer-form">
      <div>
        <h2>{t.missionsFor(volunteer.firstName)}</h2>
        <p className="muted small">
          {matches.length > 0
            ? t.missionsIntro
            : t.noMatch}
        </p>
      </div>

      {error && (
        <div className="error-box" role="alert">
          ⚠️ {error}
        </div>
      )}

      {matches.length === 0 ? (
        <div className="card">
          <p>{t.noMatchHint}</p>
          <button type="button" className="btn-secondary" onClick={onBack}>
            {t.editSlots}
          </button>
        </div>
      ) : (
        matches.slice(0, 3).map((match) => {
          const { shift, score, matchReason } = match;
          const isAccepting = acceptingShiftId === shift.id;

          return (
            <article key={shift.id} className="card match-card" style={{ margin: 0 }}>
              <div className="match-head">
                <span className="score-badge">{t.compatible(score)}</span>
                <span className="slot-badge">{slotLabel(shift.timeSlot, lang)}</span>
              </div>

              <h3 style={{ margin: 0 }}>{shift.title}</h3>

              <div className="muted small">
                📍 {shift.zone} · {SKILL_LABELS[shift.requiredSkill][lang]} · <strong>{t.spotsLeft(shift.spotsRemaining)}</strong>
              </div>

              <p className="match-reason">💡 {matchReason}</p>

              <button
                type="button"
                className="btn-primary"
                disabled={acceptingShiftId !== null}
                onClick={() => onAccept(match)}
              >
                {isAccepting ? t.accepting : t.accept}
              </button>
            </article>
          );
        })
      )}

      <button type="button" className="btn-ghost" disabled={acceptingShiftId !== null} onClick={onBack}>
        {t.editProfile}
      </button>
    </div>
  );
}
