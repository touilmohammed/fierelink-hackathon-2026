/**
 * Écran 2 (M2) — Top 3 des missions matchées avec score et explication naturelle.
 */
import {
  VOLUNTEER_SKILL_LABELS,
  VOLUNTEER_TIME_SLOT_LABELS,
  type ShiftMatch,
  type VolunteerProfile,
} from "@fierelink/shared";

interface Props {
  volunteer: VolunteerProfile;
  matches: ShiftMatch[];
  acceptingShiftId: string | null;
  error?: string | null;
  onAccept: (match: ShiftMatch) => void;
  onBack: () => void;
}

export function Step2MissionMatch({ volunteer, matches, acceptingShiftId, error, onAccept, onBack }: Props) {
  return (
    <div className="volunteer-form">
      <div>
        <h2>Missions pour {volunteer.firstName}</h2>
        <p className="muted small">
          {matches.length > 0
            ? "Voici les créneaux qui te correspondent le mieux. Choisis-en un en un geste :"
            : "Aucun créneau ouvert ne correspond encore à ces disponibilités."}
        </p>
      </div>

      {error && (
        <div className="error-box" role="alert">
          ⚠️ {error}
        </div>
      )}

      {matches.length === 0 ? (
        <div className="card">
          <p>Essaie d'ajouter un créneau horaire supplémentaire pour voir les postes disponibles.</p>
          <button type="button" className="btn-secondary" onClick={onBack}>
            ← Modifier mes disponibilités
          </button>
        </div>
      ) : (
        matches.slice(0, 3).map((match) => {
          const { shift, score, matchReason } = match;
          const isAccepting = acceptingShiftId === shift.id;

          return (
            <article key={shift.id} className="card match-card" style={{ margin: 0 }}>
              <div className="match-head">
                <span className="score-badge">{score} % compatible</span>
                <span className="slot-badge">{VOLUNTEER_TIME_SLOT_LABELS[shift.timeSlot]}</span>
              </div>

              <h3 style={{ margin: 0 }}>{shift.title}</h3>

              <div className="muted small">
                📍 {shift.zone} · {VOLUNTEER_SKILL_LABELS[shift.requiredSkill]} ·{" "}
                <strong>
                  {shift.spotsRemaining} place{shift.spotsRemaining > 1 ? "s" : ""} restante
                  {shift.spotsRemaining > 1 ? "s" : ""}
                </strong>
              </div>

              <p className="match-reason">💡 {matchReason}</p>

              <button
                type="button"
                className="btn-primary"
                disabled={acceptingShiftId !== null}
                onClick={() => onAccept(match)}
              >
                {isAccepting ? "Validation en cours…" : "Accepter cette mission"}
              </button>
            </article>
          );
        })
      )}

      <button type="button" className="btn-ghost" disabled={acceptingShiftId !== null} onClick={onBack}>
        ← Modifier mon profil
      </button>
    </div>
  );
}
