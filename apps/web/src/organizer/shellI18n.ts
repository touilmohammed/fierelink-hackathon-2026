/** Textes du centre de contrôle organisateur (navigation, tableau de bord, foires, équipe). */
import type { Lang } from "@fierelink/shared";

const fr = {
  control: "Centre de contrôle", committee: "Comité", navDashboard: "Tableau de bord", navMap: "Carte", navFairs: "Mes foires", navTeam: "Équipe & communication",
  tabVolunteers: "Bénévoles", menu: "Menu", menuTitle: "Espace organisateur", closeMenu: "Fermer le menu", navDashboardShort: "Accueil", navMapShort: "Carte", navFairsShort: "Foires", navTeamShort: "Équipe",
  alerts: "Alertes", noAlerts: "Rien d'urgent : tout est prêt sur ce site.", noActiveAlerts: "Aucune alerte active sur ce site.",
  severityWarning: "À traiter", severityInfo: "Information", openAlert: "Ouvrir la section", closeAlerts: "Fermer", seeAll: "Tout voir sur la carte",
  hello: "Bonghjornu", daysLeft: (n: number) => n > 1 ? `J-${n}` : n === 1 ? "Demain" : n === 0 ? "Aujourd'hui" : "Terminée",
  openMap: "Ouvrir la carte", inviteVolunteers: "Inviter des bénévoles",
  statAudience: "Public potentiel", statAudienceHint: "touristes hébergés autour, ce mois-là (estimation)", statAudienceNone: "non suivi",
  statVolunteers: "Bénévoles", statVolunteersHint: (missing: number) => `places pourvues · ${missing} à pourvoir`,
  statTasks: "À vérifier", statTasksHint: "sécurité, accès, météo, postes",
  statusUpcoming: "À venir", statusLive: "En cours", statusPast: "Terminée",
  stands: "stands", events: "rendez-vous", sites: "sites",
  fairsTitle: "La foire",
  practical: "Infos pratiques", program: "Programme", manageProgram: "Gérer le programme", noProgram: "Aucun rendez-vous pour l'instant.",
  showOnMap: "Voir sur la carte", supports: "Supports à diffuser", supportsHint: "QR code du plan visiteur, affiche et agenda pour les réseaux et la mairie.",
  team: "Équipe", teamPrivacy: "Prénoms seulement : les coordonnées des bénévoles ne sont pas affichées ici.",
  communication: "Communication", generated: "Texte généré à partir de vos données (programme, planning). Modifiez-le avant l'envoi.",
  site: "Site",
};
type ShellDict = typeof fr;

const en: ShellDict = {
  control: "Control centre", committee: "Committee", navDashboard: "Dashboard", navMap: "Map", navFairs: "My fairs", navTeam: "Team & communication",
  tabVolunteers: "Volunteers", menu: "Menu", menuTitle: "Organiser area", closeMenu: "Close menu", navDashboardShort: "Home", navMapShort: "Map", navFairsShort: "Fairs", navTeamShort: "Team",
  alerts: "Alerts", noAlerts: "Nothing urgent: this site is ready.", noActiveAlerts: "No active alerts for this site.",
  severityWarning: "Needs attention", severityInfo: "Information", openAlert: "Open section", closeAlerts: "Close", seeAll: "See everything on the map",
  hello: "Hello", daysLeft: (n: number) => n > 1 ? `D-${n}` : n === 1 ? "Tomorrow" : n === 0 ? "Today" : "Over",
  openMap: "Open the map", inviteVolunteers: "Invite volunteers",
  statAudience: "Potential audience", statAudienceHint: "tourists staying nearby that month (estimate)", statAudienceNone: "not tracked",
  statVolunteers: "Volunteers", statVolunteersHint: (missing: number) => `spots filled · ${missing} to fill`,
  statTasks: "To check", statTasksHint: "safety, access, weather, posts",
  statusUpcoming: "Upcoming", statusLive: "On now", statusPast: "Over",
  stands: "stalls", events: "events", sites: "sites",
  fairsTitle: "The fair",
  practical: "Practical info", program: "Programme", manageProgram: "Manage the programme", noProgram: "No events yet.",
  showOnMap: "Show on the map", supports: "Materials to share", supportsHint: "Visitor map QR code, poster and calendar for social media and the town hall.",
  team: "Team", teamPrivacy: "First names only: volunteers' contact details are not shown here.",
  communication: "Communication", generated: "Text generated from your data (programme, schedule). Edit it before sending.",
  site: "Site",
};

const co: ShellDict = {
  control: "Centru di cuntrollu", committee: "Cumitatu", navDashboard: "Tavulinu di bordu", navMap: "Carta", navFairs: "E mo fiere", navTeam: "Squadra è cumunicazione",
  tabVolunteers: "Vuluntarii", menu: "Menu", menuTitle: "Spaziu urganizatore", closeMenu: "Chjode u menu", navDashboardShort: "Accolta", navMapShort: "Carta", navFairsShort: "Fiere", navTeamShort: "Squadra",
  alerts: "Alerte", noAlerts: "Nunda d'urgente : tuttu hè prontu nant'à stu situ.", noActiveAlerts: "Nisuna alerta attiva nant'à stu situ.",
  severityWarning: "Da trattà", severityInfo: "Infurmazione", openAlert: "Apre a sezzione", closeAlerts: "Chjode", seeAll: "Vede tuttu nant'à a carta",
  hello: "Bonghjornu", daysLeft: (n: number) => n > 1 ? `J-${n}` : n === 1 ? "Dumane" : n === 0 ? "Oghje" : "Finita",
  openMap: "Apre a carta", inviteVolunteers: "Invità vuluntarii",
  statAudience: "Publicu putenziale", statAudienceHint: "turisti alloghjati intornu, quellu mese (stima)", statAudienceNone: "micca seguitu",
  statVolunteers: "Vuluntarii", statVolunteersHint: (missing: number) => `piazze pruviste · ${missing} da empie`,
  statTasks: "Da verificà", statTasksHint: "sicurità, accessu, tempu, posti",
  statusUpcoming: "À vene", statusLive: "In corsu", statusPast: "Finita",
  stands: "banchi", events: "appuntamenti", sites: "siti",
  fairsTitle: "A fiera",
  practical: "Infurmazioni pratiche", program: "Prugramma", manageProgram: "Gestisce u prugramma", noProgram: "Nisun appuntamentu per avà.",
  showOnMap: "Vede nant'à a carta", supports: "Supporti à sparghje", supportsHint: "Codice QR di u pianu, affissu è agenda per e rete è a merria.",
  team: "Squadra", teamPrivacy: "Nomi solu : i cuntatti di i vuluntarii ùn sò micca affissati quì.",
  communication: "Cumunicazione", generated: "Testu generatu da i vostri dati (prugramma, pianificazione). Mudificatelu nanzu à mandallu.",
  site: "Situ",
};

const it: ShellDict = {
  control: "Centro di controllo", committee: "Comitato", navDashboard: "Cruscotto", navMap: "Mappa", navFairs: "Fiere", navTeam: "Squadra e comunicazione",
  tabVolunteers: "Volontari", menu: "Menu", menuTitle: "Area organizzatori", closeMenu: "Chiudi il menu", navDashboardShort: "Home", navMapShort: "Mappa", navFairsShort: "Fiere", navTeamShort: "Squadra",
  alerts: "Allerte", noAlerts: "Niente di urgente: tutto è pronto su questo sito.", noActiveAlerts: "Nessun avviso attivo per questo sito.",
  severityWarning: "Da gestire", severityInfo: "Informazione", openAlert: "Apri sezione", closeAlerts: "Chiudi", seeAll: "Vedi tutto sulla mappa",
  hello: "Buongiorno", daysLeft: (n: number) => n > 1 ? `G-${n}` : n === 1 ? "Domani" : n === 0 ? "Oggi" : "Terminata",
  openMap: "Apri la mappa", inviteVolunteers: "Invita volontari",
  statAudience: "Pubblico potenziale", statAudienceHint: "turisti alloggiati nei dintorni quel mese (stima)", statAudienceNone: "non monitorato",
  statVolunteers: "Volontari", statVolunteersHint: (missing: number) => `posti coperti · ${missing} da coprire`,
  statTasks: "Da verificare", statTasksHint: "sicurezza, accesso, meteo, posti",
  statusUpcoming: "In arrivo", statusLive: "In corso", statusPast: "Terminata",
  stands: "banchi", events: "appuntamenti", sites: "siti",
  fairsTitle: "La fiera",
  practical: "Informazioni pratiche", program: "Programma", manageProgram: "Gestisci il programma sulla mappa", noProgram: "Ancora nessun appuntamento.",
  showOnMap: "Vedi sulla mappa", supports: "Materiali da diffondere", supportsHint: "Codice QR della pianta per i visitatori, locandina e calendario per i social e il comune.",
  team: "Squadra", teamPrivacy: "Solo i nomi: i recapiti dei volontari non sono mostrati qui.",
  communication: "Comunicazione", generated: "Testo generato dai tuoi dati (programma, pianificazione). Modificalo prima dell'invio.",
  site: "Sito",
};

export const SHELL: Record<Lang, ShellDict> = { fr, en, co, it };
