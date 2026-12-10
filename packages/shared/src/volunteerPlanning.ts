/**
 * Planning des bénévoles vu par l'organisateur (module 2) : pour chaque poste, qui est inscrit
 * (prénom seulement) et combien de places restent à pourvoir.
 */
import { VOLUNTEER_TIME_SLOTS, type Shift } from "./volunteers";

export interface PlanningVolunteer { firstName: string; acceptedAt: string }

export interface PlanningRow {
  shift: Shift;
  /** Bénévoles inscrits par l'application (prénom seulement). */
  volunteers: PlanningVolunteer[];
  /** Places pourvues (spotsTotal − spotsRemaining). */
  filled: number;
  /** Places pourvues hors application (inscriptions déjà connues avant, au téléphone, sur papier). */
  offApp: number;
  /** Places restant à pourvoir. */
  missing: number;
}

export interface VolunteerPlanning { fairId: string; rows: PlanningRow[] }

/** Construit le planning à partir des postes et des affectations acceptées. */
export function buildPlanning(
  shifts: Shift[],
  accepted: { shiftId: string; firstName: string; acceptedAt: string }[],
): PlanningRow[] {
  return [...shifts]
    .sort((a, b) => VOLUNTEER_TIME_SLOTS.indexOf(a.timeSlot) - VOLUNTEER_TIME_SLOTS.indexOf(b.timeSlot) || a.title.localeCompare(b.title, "fr"))
    .map((shift) => {
      const volunteers = accepted
        .filter((a) => a.shiftId === shift.id)
        .sort((a, b) => a.acceptedAt.localeCompare(b.acceptedAt))
        .map(({ firstName, acceptedAt }) => ({ firstName, acceptedAt }));
      const filled = shift.spotsTotal - shift.spotsRemaining;
      return { shift, volunteers, filled, offApp: Math.max(0, filled - volunteers.length), missing: shift.spotsRemaining };
    });
}

/** Totaux d'un ensemble de postes. */
export function planningTotals(rows: PlanningRow[]) {
  return rows.reduce(
    (t, r) => ({ total: t.total + r.shift.spotsTotal, filled: t.filled + r.filled, missing: t.missing + r.missing }),
    { total: 0, filled: 0, missing: 0 },
  );
}
