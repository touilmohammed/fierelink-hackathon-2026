/**
 * Service métier M2 (inscription des bénévoles).
 * Enregistre les coordonnées et disponibilités afin que les organisateurs
 * puissent contacter les bénévoles et les ajouter au groupe WhatsApp de dispatch.
 */
import { buildPlanning, type Shift, type VolunteerPlanning, type VolunteerRegistration, type VolunteerRegistrationInput } from "@fierelink/shared";
import { randomUUID } from "node:crypto";
import { getOrInitFairShifts, type VolunteerStore } from "./mockData";

export function registerVolunteer(
  store: VolunteerStore,
  input: VolunteerRegistrationInput,
): VolunteerRegistration {
  const volunteer: VolunteerRegistration = {
    ...input,
    id: randomUUID(),
    createdAt: new Date().toISOString(),
  };

  const list = store.volunteersByFair.get(input.fairId) ?? [];
  list.unshift(volunteer);
  store.volunteersByFair.set(input.fairId, list);

  return volunteer;
}

export function listVolunteers(store: VolunteerStore, fairId: string): VolunteerRegistration[] {
  return [...(store.volunteersByFair.get(fairId) ?? [])];
}

/** Le planning garde les créneaux et les places prévus; les inscriptions ne sont pas affectées automatiquement. */
export function getPlanning(store: VolunteerStore, fairId: string): VolunteerPlanning {
  const shifts: Shift[] = getOrInitFairShifts(store, fairId);
  return { fairId, rows: buildPlanning(shifts, []) };
}
