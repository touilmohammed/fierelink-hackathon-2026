/**
 * Stockage en mémoire des inscriptions bénévoles par foire
 * (en attendant le branchement sur Supabase après le merge M1).
 */
import type { VolunteerRegistration } from "@fierelink/shared";
import type { Shift } from "@fierelink/shared";
import seedData from "../../../../../supabase/seed/demo-volunteers-shifts.json" with { type: "json" };

export interface VolunteerStore {
  volunteersByFair: Map<string, VolunteerRegistration[]>;
  shiftsByFair: Map<string, Shift[]>;
}

const SEED_SHIFTS = seedData.shifts as Shift[];
const BASE_DEMO_SHIFTS = SEED_SHIFTS.filter((shift) => shift.fairId === "festa-legnu-demo");

export function createVolunteerStore(): VolunteerStore {
  return {
    volunteersByFair: new Map(),
    shiftsByFair: new Map(),
  };
}

export function resetVolunteerStore(store: VolunteerStore): void {
  store.volunteersByFair.clear();
  store.shiftsByFair.clear();
}

export function getOrInitFairShifts(store: VolunteerStore, fairId: string): Shift[] {
  const existing = store.shiftsByFair.get(fairId);
  if (existing) return existing;

  const ownShifts = SEED_SHIFTS.filter((shift) => shift.fairId === fairId);
  const shifts = (ownShifts.length > 0 ? ownShifts : BASE_DEMO_SHIFTS).map((shift) => ({
    ...shift,
    fairId,
    tags: [...shift.tags],
  }));
  store.shiftsByFair.set(fairId, shifts);
  return shifts;
}
