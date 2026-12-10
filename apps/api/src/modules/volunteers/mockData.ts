/**
 * Données de démo (Festa di u Legnu — Vezzani / Padula) et stockage en mémoire
 * tant que les tables M1 (fairs, shifts) ne sont pas mergées.
 */
import type { Shift, VolunteerAssignment, VolunteerProfile } from "@fierelink/shared";
import seedData from "../../../../../supabase/seed/demo-volunteers-shifts.json" with { type: "json" };

export interface VolunteerStore {
  volunteersByToken: Map<string, VolunteerProfile>;
  assignmentsByVolunteerId: Map<string, VolunteerAssignment>;
  shiftsByFair: Map<string, Shift[]>;
}

export const BASE_DEMO_SHIFTS: Shift[] = seedData.shifts as Shift[];

export function createVolunteerStore(): VolunteerStore {
  return {
    volunteersByToken: new Map(),
    assignmentsByVolunteerId: new Map(),
    shiftsByFair: new Map(),
  };
}

/** Remet la démo à zéro : inscriptions, affectations et places restantes reviennent à l'état du seed. */
export function resetVolunteerStore(store: VolunteerStore): void {
  store.volunteersByToken.clear();
  store.assignmentsByVolunteerId.clear();
  store.shiftsByFair.clear();
}

/** Retourne les créneaux d'une foire (clone les créneaux démo Festa di u Legnu si inconnue). */
export function getOrInitFairShifts(store: VolunteerStore, fairId: string): Shift[] {
  const existing = store.shiftsByFair.get(fairId);
  if (existing) return existing;

  const cloned: Shift[] = BASE_DEMO_SHIFTS.map((s) => ({
    ...s,
    fairId,
    tags: [...s.tags],
  }));
  store.shiftsByFair.set(fairId, cloned);
  return cloned;
}
