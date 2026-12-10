/**
 * Données de démo (Festa di u Legnu — Vezzani / Padula) et stockage en mémoire
 * tant que les tables M1 (fairs, shifts) ne sont pas mergées.
 */
import type { Shift, ShiftMatch, VolunteerAssignment, VolunteerProfile } from "@fierelink/shared";
import seedData from "../../../../../supabase/seed/demo-volunteers-shifts.json" with { type: "json" };

export interface VolunteerStore {
  volunteersByToken: Map<string, VolunteerProfile>;
  assignmentsByVolunteerId: Map<string, VolunteerAssignment>;
  shiftsByFair: Map<string, Shift[]>;
  /** Missions proposées à chaque bénévole : seules celles-ci peuvent être acceptées, avec le score calculé ici. */
  matchesByVolunteerId: Map<string, ShiftMatch[]>;
}

const SEED_SHIFTS: Shift[] = seedData.shifts as Shift[];
/** Créneaux de la foire de démo principale (Festa di u Legnu), recopiés pour une foire inconnue. */
export const BASE_DEMO_SHIFTS: Shift[] = SEED_SHIFTS.filter((s) => s.fairId === "festa-legnu-demo");

export function createVolunteerStore(): VolunteerStore {
  return {
    volunteersByToken: new Map(),
    assignmentsByVolunteerId: new Map(),
    shiftsByFair: new Map(),
    matchesByVolunteerId: new Map(),
  };
}

/** Remet la démo à zéro : inscriptions, affectations et places restantes reviennent à l'état du seed. */
export function resetVolunteerStore(store: VolunteerStore): void {
  store.volunteersByToken.clear();
  store.assignmentsByVolunteerId.clear();
  store.shiftsByFair.clear();
  store.matchesByVolunteerId.clear();
}

/** Retourne les créneaux d'une foire : ceux du jeu de démo s'il en a, sinon une copie des créneaux de la Festa. */
export function getOrInitFairShifts(store: VolunteerStore, fairId: string): Shift[] {
  const existing = store.shiftsByFair.get(fairId);
  if (existing) return existing;

  // Foire du jeu de démo (Festa, Sagra…) : ses propres postes ; sinon, copie de ceux de la Festa.
  const own = SEED_SHIFTS.filter((s) => s.fairId === fairId);
  const cloned: Shift[] = (own.length > 0 ? own : BASE_DEMO_SHIFTS).map((s) => ({
    ...s,
    fairId,
    tags: [...s.tags],
  }));
  store.shiftsByFair.set(fairId, cloned);
  return cloned;
}
