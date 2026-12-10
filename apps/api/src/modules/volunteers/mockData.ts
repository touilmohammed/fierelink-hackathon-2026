/**
 * Stockage en mémoire des inscriptions bénévoles par foire
 * (en attendant le branchement sur Supabase après le merge M1).
 */
import type { VolunteerRegistration } from "@fierelink/shared";

export interface VolunteerStore {
  volunteersByFair: Map<string, VolunteerRegistration[]>;
}

export function createVolunteerStore(): VolunteerStore {
  return {
    volunteersByFair: new Map(),
  };
}
