/**
 * Textes du parcours bénévole en français, anglais et corse. Les données (intitulés de postes,
 * consignes) restent dans la langue de l'organisateur ; l'explication du matching est rédigée
 * en français par le serveur.
 */
import type { Lang, VolunteerLanguage, VolunteerSkill, VolunteerTimeSlot } from "@fierelink/shared";
import { SLOT_LABELS } from "../../planning";

export const SKILL_LABELS: Record<VolunteerSkill, Record<Lang, string>> = {
  accueil_badges: { fr: "Accueil & badges", en: "Welcome desk & badges", co: "Accolta & badges" },
  bar_buvette: { fr: "Bar & buvette", en: "Bar & refreshments", co: "Bar & buvetta" },
  cuisine: { fr: "Cuisine & restauration", en: "Kitchen & catering", co: "Cucina & ristorazione" },
  montage_barnums: { fr: "Montage & barnums", en: "Set-up & gazebos", co: "Muntaghju & tende" },
  parking_securite: { fr: "Parking & sécurité", en: "Parking & safety", co: "Parcheghju & sicurità" },
  animation: { fr: "Animation", en: "Activities", co: "Animazione" },
};

export const SPOKEN_LABELS: Record<VolunteerLanguage, Record<Lang, string>> = {
  fr: { fr: "Français", en: "French", co: "Francese" },
  co: { fr: "Corse", en: "Corsican", co: "Corsu" },
  en: { fr: "Anglais", en: "English", co: "Inglese" },
  it: { fr: "Italien", en: "Italian", co: "Talianu" },
};

export const slotLabel = (s: VolunteerTimeSlot, lang: Lang) => SLOT_LABELS[s][lang];

const fr = {
  title: "FiereLink · Bénévoles", back: "← Foire", offline: "📴 Hors ligne : ton pass enregistré reste consultable.",
  stepProfile: "1. Profil", stepMissions: "2. Missions", stepPass: "3. Mon Pass", progress: "Progression",
  joinTitle: "Rejoindre l'équipe bénévole", joinIntro: "Moins de 90 secondes : dis-nous qui tu es et quand tu es libre (18 ans min.).",
  firstName: "Prénom", firstNamePh: "Ex : Ghjulia", age: "Âge",
  lastName: "Nom", lastNamePh: "Ex : Albertini", phone: "Téléphone", phoneHint: "Pour que l'équipe t'appelle ou t'ajoute au groupe WhatsApp des bénévoles.",
  ageMinTitle: "Âge minimum : 18 ans", ageMinText: "L'inscription bénévole est réservée aux personnes majeures.",
  skills: "Ce que tu sais ou aimes faire", slots: "Tes disponibilités", spoken: "Langues parlées (optionnel)",
  submit: "Voir mes 3 missions recommandées →", submitting: "Recherche des meilleures missions…",
  errFirstName: "Le prénom doit contenir au moins 2 caractères.", errAge: "Indique ton âge (18 ans minimum).",
  errLastName: "Le nom doit contenir au moins 2 caractères.", errPhone: "Numéro de téléphone invalide (ex : 06 12 34 56 78).",
  errSkills: "Sélectionne au moins une compétence.", errSlots: "Sélectionne au moins un créneau.",
  errNetwork: "Pas de connexion au serveur. Vérifie le réseau et réessaie.", errFull: "Plus aucune place sur ce créneau : choisis-en un autre.",
  errTooMany: "Trop de demandes depuis ce réseau. Réessaie dans quelques minutes.", errGeneric: "Une erreur est survenue. Réessaie.",
  errNotProposed: "Cette mission ne t'a pas été proposée : refais la recherche.",
  missionsFor: (n: string) => `Missions pour ${n}`, missionsIntro: "Voici les créneaux qui te correspondent le mieux. Choisis-en un en un geste :",
  noMatch: "Aucun créneau ouvert ne correspond encore à ces disponibilités.", noMatchHint: "Essaie d'ajouter un créneau horaire supplémentaire pour voir les postes disponibles.",
  editSlots: "← Modifier mes disponibilités", editProfile: "← Modifier mon profil",
  compatible: (s: number) => `${s} % compatible`, spotsLeft: (n: number) => `${n} place${n > 1 ? "s" : ""} restante${n > 1 ? "s" : ""}`,
  accept: "Accepter cette mission", accepting: "Validation en cours…",
  passSaved: "📴 Pass enregistré hors-ligne sur cet appareil", passOf: "Pass Bénévole", confirmed: "Bénévole confirmé",
  compat: (s: number) => `Compatibilité : ${s} %`, role: "Rôle", instructions: "📋 Consignes terrain :", mapPreview: "Aperçu du plan de la foire",
  openMap: "🗺️ Ouvrir le plan complet", directions: "🧭 Itinéraire GPS", passCode: "Code pass", newSignup: "Nouvelle inscription (démo)",
};
type VolDict = typeof fr;

const en: VolDict = {
  title: "FiereLink · Volunteers", back: "← Fair", offline: "📴 Offline: your saved pass is still available.",
  stepProfile: "1. Profile", stepMissions: "2. Tasks", stepPass: "3. My pass", progress: "Progress",
  joinTitle: "Join the volunteer team", joinIntro: "Less than 90 seconds: tell us who you are and when you are free (18+).",
  firstName: "First name", firstNamePh: "E.g. Ghjulia", age: "Age",
  lastName: "Last name", lastNamePh: "E.g. Albertini", phone: "Phone", phoneHint: "So the team can call you or add you to the volunteers' WhatsApp group.",
  ageMinTitle: "Minimum age: 18", ageMinText: "Volunteering is open to adults only.",
  skills: "What you can or like to do", slots: "When you are free", spoken: "Languages spoken (optional)",
  submit: "See my 3 recommended tasks →", submitting: "Finding the best tasks…",
  errFirstName: "First name must be at least 2 characters.", errAge: "Enter your age (18 minimum).",
  errLastName: "Last name must be at least 2 characters.", errPhone: "Invalid phone number (e.g. 06 12 34 56 78).",
  errSkills: "Select at least one skill.", errSlots: "Select at least one time slot.",
  errNetwork: "Cannot reach the server. Check the connection and try again.", errFull: "No spots left on this slot: pick another one.",
  errTooMany: "Too many requests from this network. Try again in a few minutes.", errGeneric: "Something went wrong. Please try again.",
  errNotProposed: "This task was not offered to you: search again.",
  missionsFor: (n: string) => `Tasks for ${n}`, missionsIntro: "These slots suit you best. Pick one in a single tap:",
  noMatch: "No open slot matches these times yet.", noMatchHint: "Try adding another time slot to see available posts.",
  editSlots: "← Change my availability", editProfile: "← Edit my profile",
  compatible: (s: number) => `${s}% match`, spotsLeft: (n: number) => `${n} spot${n > 1 ? "s" : ""} left`,
  accept: "Accept this task", accepting: "Confirming…",
  passSaved: "📴 Pass saved offline on this device", passOf: "Volunteer pass", confirmed: "Confirmed volunteer",
  compat: (s: number) => `Match: ${s}%`, role: "Role", instructions: "📋 On-site instructions:", mapPreview: "Fair map preview",
  openMap: "🗺️ Open the full map", directions: "🧭 Directions", passCode: "Pass code", newSignup: "New sign-up (demo)",
};

const co: VolDict = {
  title: "FiereLink · Vuluntarii", back: "← Fiera", offline: "📴 Fora di reta : u to pass arregistratu ferma cunsultevule.",
  stepProfile: "1. Prufilu", stepMissions: "2. Missioni", stepPass: "3. U mo pass", progress: "Avanzata",
  joinTitle: "Raghjunghje a squadra di i vuluntarii", joinIntro: "Menu di 90 secondi : dicci quale sì è quandu sì liberu (18 anni minimu).",
  firstName: "Nome", firstNamePh: "Per esempiu : Ghjulia", age: "Età",
  lastName: "Casata", lastNamePh: "Per esempiu : Albertini", phone: "Telefunu", phoneHint: "Per chì a squadra ti chjami o t'aghjunghji à u gruppu WhatsApp di i vuluntarii.",
  ageMinTitle: "Età minima : 18 anni", ageMinText: "L'iscrizzione di i vuluntarii hè riservata à e persone maiori.",
  skills: "Ciò chì sai o ti piace à fà", slots: "E to dispunibilità", spoken: "Lingue parlate (facultativu)",
  submit: "Vede e mo 3 missioni cunsigliate →", submitting: "Ricerca di e più belle missioni…",
  errFirstName: "U nome deve avè almenu 2 caratteri.", errAge: "Indica a to età (18 anni minimu).",
  errLastName: "A casata deve avè almenu 2 caratteri.", errPhone: "Numaru di telefunu micca validu (per esempiu : 06 12 34 56 78).",
  errSkills: "Sceglie almenu una cumpetenza.", errSlots: "Sceglie almenu una fascia.",
  errNetwork: "Impussibule di ghjunghje u servitore. Verifica a reta è torna à pruvà.", errFull: "Più nisuna piazza nant'à sta fascia : sceglie ne un'altra.",
  errTooMany: "Troppu dumande da sta reta. Torna à pruvà da quì à qualchì minutu.", errGeneric: "Ci hè statu un sbagliu. Torna à pruvà.",
  errNotProposed: "Sta missione ùn t'hè micca stata pruposta : torna à circà.",
  missionsFor: (n: string) => `Missioni per ${n}`, missionsIntro: "Eccu e fasce chì ti currispondenu u più. Sceglie ne una d'un colpu :",
  noMatch: "Nisuna fascia aperta currisponde ancu à ste dispunibilità.", noMatchHint: "Prova d'aghjunghje un'altra fascia per vede i posti dispunibili.",
  editSlots: "← Mudificà e mo dispunibilità", editProfile: "← Mudificà u mo prufilu",
  compatible: (s: number) => `${s} % cumpatibile`, spotsLeft: (n: number) => (n > 1 ? `${n} piazze libere` : `${n} piazza libera`),
  accept: "Accettà sta missione", accepting: "Cunvalidazione…",
  passSaved: "📴 Pass arregistratu fora di reta nant'à st'apparechju", passOf: "Pass di vuluntariu", confirmed: "Vuluntariu cunfirmatu",
  compat: (s: number) => `Cumpatibilità : ${s} %`, role: "Rollu", instructions: "📋 Cunsegne nant'à u terrenu :", mapPreview: "Anteprima di u pianu di a fiera",
  openMap: "🗺️ Apre u pianu sanu", directions: "🧭 Itinerariu GPS", passCode: "Codice di u pass", newSignup: "Nova iscrizzione (dimustrazione)",
};

export const VOL: Record<Lang, VolDict> = { fr, en, co };

/** Message d'erreur API → texte dans la langue du bénévole. */
export function volunteerError(err: unknown, lang: Lang): string {
  const t = VOL[lang];
  const status = (err as { status?: number })?.status;
  if (status === undefined) return t.errNetwork;
  if (status === 409) return t.errFull;
  if (status === 429) return t.errTooMany;
  if (status === 400 && (err as { code?: string }).code === "not_proposed") return t.errNotProposed;
  return t.errGeneric;
}
