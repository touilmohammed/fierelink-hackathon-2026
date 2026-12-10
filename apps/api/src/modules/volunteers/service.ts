/**
 * Service métier M2 (inscription des bénévoles).
 * Enregistre les coordonnées et disponibilités afin que les organisateurs
 * puissent contacter les bénévoles et les ajouter au groupe WhatsApp de dispatch.
 */
import type { VolunteerRegistration, VolunteerRegistrationInput } from "@fierelink/shared";
import { randomUUID } from "node:crypto";
import type { VolunteerStore } from "./mockData";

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
