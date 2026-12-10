import type { VolunteerRegistration } from "@fierelink/shared";

const STORAGE_KEY = "fierelink_volunteer_registration";

export function loadSavedRegistration(fairId: string): VolunteerRegistration | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as VolunteerRegistration | null;
    return saved?.fairId === fairId && saved.firstName && saved.lastName && saved.phone ? saved : null;
  } catch {
    return null;
  }
}

export function saveRegistration(registration: VolunteerRegistration): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(registration));
  } catch {
    // Le récapitulatif reste visible tant que la page est ouverte.
  }
}

export function clearSavedRegistration(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Le stockage peut être indisponible en navigation privée.
  }
}
