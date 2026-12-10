import type { Lang, VolunteerTimeSlot } from "@fierelink/shared";
import { SLOT_LABELS } from "../../planning";

const fr = {
  title: "FiereLink · Bénévoles",
  back: "← Foire",
  offline: "Hors ligne : une connexion est nécessaire pour envoyer une inscription.",
  joinTitle: "Devenir bénévole",
  joinIntro: "Laisse tes coordonnées et tes disponibilités. L'équipe organisatrice te recontactera.",
  firstName: "Prénom",
  firstNamePh: "Ex. : Ghjulia",
  lastName: "Nom",
  age: "Âge",
  phone: "Téléphone",
  availabilities: "Tes horaires de disponibilité",
  ageMinTitle: "Âge minimum : 18 ans",
  ageMinText: "L'inscription bénévole est réservée aux personnes majeures.",
  submit: "Valider mon inscription →",
  submitting: "Envoi en cours…",
  saved: "Inscription enregistrée",
  confirmed: "Inscription confirmée",
  next: "Les organisateurs ont reçu tes coordonnées et tes disponibilités. Ils te contacteront pour la suite.",
  returnToFair: "Retour au plan de la foire",
  edit: "Nouvelle inscription",
  resetHelp: "Cette action efface le récapitulatif de cet appareil. Pour corriger une inscription envoyée, contacte l’équipe organisatrice.",
  errName: "Saisis entre 2 et 80 caractères.", errAge: "Saisis un âge entre 18 et 99 ans.",
  errPhone: "Saisis un numéro valide, par exemple 06 12 34 56 78.", errAvailability: "Choisis au moins un créneau.",
  errNetwork: "Impossible de joindre le serveur. Vérifie ta connexion et réessaie.",
  errTooMany: "Trop de demandes. Réessaie dans quelques minutes.",
  errGeneric: "Une erreur est survenue. Vérifie les informations et réessaie.",
};

type VolunteerStrings = typeof fr;

const en: VolunteerStrings = {
  title: "FiereLink · Volunteers",
  back: "← Fair",
  offline: "Offline: an internet connection is required to submit a registration.",
  joinTitle: "Become a volunteer",
  joinIntro: "Leave your contact details and availability. The organizers will get back to you.",
  firstName: "First name",
  firstNamePh: "E.g. Ghjulia",
  lastName: "Last name",
  age: "Age",
  phone: "Phone",
  availabilities: "When are you available?",
  ageMinTitle: "Minimum age: 18",
  ageMinText: "Volunteer registration is for adults only.",
  submit: "Submit my registration →",
  submitting: "Submitting…",
  saved: "Registration saved",
  confirmed: "Registration confirmed",
  next: "The organizers have received your contact details and availability. They will contact you with next steps.",
  returnToFair: "Back to the fair map",
  edit: "New registration",
  resetHelp: "This clears the confirmation on this device. Contact the organisers to correct a submitted registration.",
  errName: "Enter between 2 and 80 characters.", errAge: "Enter an age between 18 and 99.",
  errPhone: "Enter a valid phone number, for example +33 6 12 34 56 78.", errAvailability: "Choose at least one time slot.",
  errNetwork: "Could not reach the server. Check your connection and try again.",
  errTooMany: "Too many requests. Try again in a few minutes.",
  errGeneric: "Something went wrong. Check your details and try again.",
};

const co: VolunteerStrings = {
  title: "FiereLink · Vuluntarii",
  back: "← Fiera",
  offline: "Fora di reta : ci vole una cunnessione per mandà una iscrizzione.",
  joinTitle: "Diventà vuluntariu",
  joinIntro: "Lascia e to infurmazione è e to dispunibilità. L'urganizatori ti cuntatteranu.",
  firstName: "Nome",
  firstNamePh: "Per esempiu : Ghjulia",
  lastName: "Casata",
  age: "Età",
  phone: "Telefunu",
  availabilities: "E to dispunibilità",
  ageMinTitle: "Età minima : 18 anni",
  ageMinText: "L'iscrizzione hè riservata à e persone maiori.",
  submit: "Cunfirmà l'iscrizzione →",
  submitting: "Mandendu…",
  saved: "Iscrizzione arregistrata",
  confirmed: "Iscrizzione cunfirmata",
  next: "L'urganizatori anu ricevutu e to infurmazione è e to dispunibilità. Ti cuntatteranu per a seguita.",
  returnToFair: "Riturnà à u pianu di a fiera",
  edit: "Nova iscrizzione",
  resetHelp: "St’azzione sguassa a cunfirmazione nant’à st’apparechju. Cuntatta l’urganizatori per currege un’iscrizzione mandata.",
  errName: "Scrivi trà 2 è 80 caratteri.", errAge: "Scrivi un’età trà 18 è 99 anni.",
  errPhone: "Scrivi un numeru di telefunu validu.", errAvailability: "Scegli almenu un urariu.",
  errNetwork: "Impussibule di ghjunghje u servitore. Verifica a reta è torna à pruvà.",
  errTooMany: "Troppu dumande. Torna à pruvà da quì à qualchì minutu.",
  errGeneric: "Ci hè statu un sbagliu. Verifica l'infurmazione è torna à pruvà.",
};

const it: VolunteerStrings = {
  title: "FiereLink · Volontari",
  back: "← Fiera",
  offline: "📴 Offline: serve una connessione per inviare un'iscrizione.",
  joinTitle: "Diventa volontario",
  joinIntro: "Lascia i tuoi recapiti e le tue disponibilità. Gli organizzatori ti ricontatteranno.",
  firstName: "Nome",
  firstNamePh: "Es.: Giulia",
  lastName: "Cognome",
  age: "Età",
  phone: "Telefono",
  availabilities: "Le tue disponibilità",
  ageMinTitle: "Età minima: 18 anni",
  ageMinText: "L'iscrizione come volontario è riservata ai maggiorenni.",
  submit: "Conferma la mia iscrizione →",
  submitting: "Invio in corso…",
  saved: "Iscrizione registrata",
  confirmed: "✅ Iscrizione confermata",
  next: "Gli organizzatori hanno ricevuto i tuoi recapiti e le tue disponibilità. Ti contatteranno per i prossimi passi.",
  returnToFair: "🗺️ Torna alla pianta della fiera",
  edit: "Modifica la mia iscrizione",
  resetHelp: "Questa azione cancella il riepilogo su questo dispositivo. Contatta gli organizzatori per correggere un'iscrizione inviata.",
  errName: "Inserisci da 2 a 80 caratteri.",
  errAge: "Inserisci un'età tra 18 e 99 anni.",
  errPhone: "Inserisci un numero di telefono valido.",
  errAvailability: "Scegli almeno una fascia oraria.",
  errNetwork: "Impossibile raggiungere il server. Controlla la connessione e riprova.",
  errTooMany: "Troppe richieste. Riprova tra qualche minuto.",
  errGeneric: "Si è verificato un errore. Controlla i dati e riprova.",
};

export const VOL: Record<Lang, VolunteerStrings> = { fr, en, co, it };
export const slotLabel = (slot: VolunteerTimeSlot, lang: Lang) => SLOT_LABELS[slot][lang];

export function volunteerError(err: unknown, lang: Lang): string {
  const status = (err as { status?: number } | null)?.status;
  if (status === undefined) return VOL[lang].errNetwork;
  if (status === 429) return VOL[lang].errTooMany;
  return VOL[lang].errGeneric;
}
