/** Textes des interactions visiteur (boussoles, dialogues), en français, corse, anglais et italien. */
import type { Lang } from "@fierelink/shared";

export const MOTION_TEXT: Record<Lang, { home: (fair: string) => string; compass: string }> = {
  fr: { home: (fair) => `FiereLink, ${fair} : revenir au plan`, compass: "Boussole : faire un tour" },
  co: { home: (fair) => `FiereLink, ${fair} : vultà à u pianu`, compass: "Bussula : fà un giru" },
  en: { home: (fair) => `FiereLink, ${fair}: back to the map`, compass: "Compass: spin it" },
  it: { home: (fair) => `FiereLink, ${fair}: torna alla mappa`, compass: "Bussola: falla girare" },
};

/** Textes des dialogues visiteur (agenda, accueil bénévole) et de la fiche stand. */
export interface DialogText {
  cancel: string; later: string; start: string; asked: string;
  agendaAdd: string; agendaHint: string; date: string; place: string; exhibitor: string;
}
export const DIALOG_TEXT: Record<Lang, DialogText> = {
  fr: { cancel: "Annuler", later: "Plus tard", start: "Commencer", asked: "Informations demandées",
    agendaAdd: "Ajouter à mon agenda", agendaHint: "Le téléphone propose ensuite d'ajouter le rendez-vous à son agenda.",
    date: "Date", place: "Lieu", exhibitor: "Exposant" },
  co: { cancel: "Annullà", later: "Più tardi", start: "Cumincià", asked: "Infurmazioni dumandate",
    agendaAdd: "Aghjunghje à a mo agenda", agendaHint: "U telefunu prupone dopu d'aghjunghje l'appuntamentu à a so agenda.",
    date: "Data", place: "Locu", exhibitor: "Espositore" },
  en: { cancel: "Cancel", later: "Later", start: "Start", asked: "Information requested",
    agendaAdd: "Add to my calendar", agendaHint: "Your phone will then offer to add the event to its calendar.",
    date: "Date", place: "Place", exhibitor: "Exhibitor" },
  it: { cancel: "Annulla", later: "Più tardi", start: "Inizia", asked: "Dati richiesti",
    agendaAdd: "Aggiungi alla mia agenda", agendaHint: "Il telefono proporrà poi di aggiungere l'appuntamento all'agenda.",
    date: "Data", place: "Luogo", exhibitor: "Espositore" },
};
