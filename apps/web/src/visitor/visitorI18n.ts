/** Textes des pages visiteur de la maquette : accueil, espace pro, espace exposant. */
import type { Lang } from "@fierelink/shared";

const fr = {
  home: "Accueil", pro: "Espace pro",
  explore: "Explorer", discover: "Découvrir le programme", exploreMap: "Explorer la carte",
  nowLabel: "En ce moment", nextLabel: "À suivre", noneNow: "Le programme commence bientôt.",
  aroundTitle: "Autour de la foire", aroundSub: "Bonnes adresses, accès, parkings",
  weatherTitle: "Météo et infos pratiques", weatherSub: "Prévisions et règles de la foire",
  volunteerTitle: "Devenir bénévole", volunteerSub: "Choisissez une mission en 1 minute", passTitle: "Mon pass bénévole", passSub: "Ma mission et mon créneau",
  proLink: "Organisateur, bénévole ou exposant ?",
  proTitle: "Espace pro", proSub: "Organisateurs, bénévoles et exposants : accédez à votre espace.",
  asOrganizer: "Je suis organisateur", asOrganizerSub: "Plan, programme, équipe et communication",
  asVolunteer: "Je suis bénévole", asVolunteerSub: "Missions et créneaux",
  asExhibitor: "Je suis exposant", asExhibitorSub: "Ma fiche et mon emplacement",
  proNote: "Accès de démonstration. Organisateur : code 2027.",
  myStand: "Mon stand", pickStandSub: "Retrouvez votre stand pour voir votre emplacement et compléter votre fiche.",
  standSub: "Gérez les informations visibles par le public.",
  editStand: "Modifier ma fiche", myPlace: "Mon emplacement", myEvents: "Mes rendez-vous au programme", noEvents: "Aucun rendez-vous à votre stand.",
  practical: "Infos pratiques de la foire", changeStand: "Ce n'est pas mon stand",
  standName: "Nom du stand", standDemo: "Démonstration (facultatif)", standDesc: "Description", save: "Enregistrer les modifications", saved: "Fiche enregistrée",
  cancel: "Annuler", close: "Fermer", slot: "Stand", seeOnMap: "Voir sur la carte",
  quitTitle: "Quitter l'espace organisateur ?", quitSub: "Vous reviendrez sur le site public.", quit: "Revenir au site public",
};
type Dict = typeof fr;

const en: Dict = {
  home: "Home", pro: "Pro space",
  explore: "Explore", discover: "Discover the programme", exploreMap: "Explore the map",
  nowLabel: "Happening now", nextLabel: "Up next", noneNow: "The programme starts soon.",
  aroundTitle: "Around the fair", aroundSub: "Good addresses, access, parking",
  weatherTitle: "Weather & practical info", weatherSub: "Forecast and fair rules",
  volunteerTitle: "Become a volunteer", volunteerSub: "Pick a mission in 1 minute", passTitle: "My volunteer pass", passSub: "My mission and time slot",
  proLink: "Organiser, volunteer or exhibitor?",
  proTitle: "Pro space", proSub: "Organisers, volunteers and exhibitors: open your space.",
  asOrganizer: "I'm an organiser", asOrganizerSub: "Map, programme, team and communication",
  asVolunteer: "I'm a volunteer", asVolunteerSub: "Missions and time slots",
  asExhibitor: "I'm an exhibitor", asExhibitorSub: "My listing and my spot",
  proNote: "Demo access. Organiser: code 2027.",
  myStand: "My stall", pickStandSub: "Find your stall to see your spot and complete your listing.",
  standSub: "Manage the information visitors see.",
  editStand: "Edit my listing", myPlace: "My spot", myEvents: "My events in the programme", noEvents: "No events at your stall.",
  practical: "Fair practical info", changeStand: "This is not my stall",
  standName: "Stall name", standDemo: "Demonstration (optional)", standDesc: "Description", save: "Save changes", saved: "Listing saved",
  cancel: "Cancel", close: "Close", slot: "Stall", seeOnMap: "See on the map",
  quitTitle: "Leave the organiser space?", quitSub: "You will go back to the public site.", quit: "Back to the public site",
};

const co: Dict = {
  home: "Accolta", pro: "Spaziu pro",
  explore: "Scopre", discover: "Scopre u prugramma", exploreMap: "Esplurà a carta",
  nowLabel: "Avà", nextLabel: "Dopu", noneNow: "U prugramma principia prestu.",
  aroundTitle: "Intornu à a fiera", aroundSub: "Bon indirizzi, accessi, parcheghji",
  weatherTitle: "Tempu è infurmazioni pratiche", weatherSub: "Previsioni è regule di a fiera",
  volunteerTitle: "Diventà vuluntariu", volunteerSub: "Sceglite una missione in 1 minutu", passTitle: "U mo pass di vuluntariu", passSub: "A mo missione è u mo orariu",
  proLink: "Urganizatore, vuluntariu o espusitore ?",
  proTitle: "Spaziu pro", proSub: "Urganizatori, vuluntarii è espusitori : entrite in u vostru spaziu.",
  asOrganizer: "Sò urganizatore", asOrganizerSub: "Pianu, prugramma, squadra è cumunicazione",
  asVolunteer: "Sò vuluntariu", asVolunteerSub: "Missioni è orarii",
  asExhibitor: "Sò espusitore", asExhibitorSub: "A mo scheda è u mo locu",
  proNote: "Accessu di dimustrazione. Urganizatore : codice 2027.",
  myStand: "U mo bancu", pickStandSub: "Truvate u vostru bancu per vede u vostru locu è cumplettà a vostra scheda.",
  standSub: "Gestite l'infurmazioni chì vede u publicu.",
  editStand: "Mudificà a mo scheda", myPlace: "U mo locu", myEvents: "I mo appuntamenti in u prugramma", noEvents: "Nisun appuntamentu à u vostru bancu.",
  practical: "Infurmazioni pratiche di a fiera", changeStand: "Ùn hè micca u mo bancu",
  standName: "Nome di u bancu", standDemo: "Dimustrazione (facultativa)", standDesc: "Discrizzione", save: "Arregistrà", saved: "Scheda arregistrata",
  cancel: "Abbandunà", close: "Chjode", slot: "Bancu", seeOnMap: "Vede nant'à a carta",
  quitTitle: "Esce da u spaziu urganizatore ?", quitSub: "Turnarete à u situ publicu.", quit: "Turnà à u situ publicu",
};

export const VIS: Record<Lang, Dict> = { fr, en, co };
