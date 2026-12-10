/** Textes du centre de contrôle organisateur (navigation, tableau de bord, foires, équipe). */
import type { Lang } from "@fierelink/shared";

const fr = {
  control: "Centre de contrôle", committee: "Comité", navDashboard: "Tableau de bord", navMap: "Carte", navFairs: "Foires", navTeam: "Équipe & communication",
  navDashboardShort: "Accueil", navMapShort: "Carte", navFairsShort: "Foires", navTeamShort: "Équipe",
  alerts: "Alertes", noAlerts: "Rien d'urgent : tout est prêt sur ce site.", seeAll: "Tout voir sur la carte",
  hello: "Bonghjornu", daysLeft: (n: number) => n > 1 ? `J-${n}` : n === 1 ? "Demain" : n === 0 ? "Aujourd'hui" : "Terminée",
  openMap: "Ouvrir la carte", inviteVolunteers: "Inviter des bénévoles",
  statAudience: "Public potentiel", statAudienceHint: "touristes hébergés autour, ce mois-là (estimation)", statAudienceNone: "non suivi",
  statFairs: "Foires à venir", statFairsHint: "dans votre espace",
  statVolunteers: "Bénévoles", statVolunteersHint: (missing: number) => `places pourvues · ${missing} à pourvoir`,
  statTasks: "À vérifier", statTasksHint: "sécurité, accès, météo, postes",
  upcoming: "Foires à venir", territory: "Territoire", territoryHint: "Les foires de votre espace sur la carte.",
  statusUpcoming: "À venir", statusLive: "En cours", statusPast: "Terminée", current: "Foire ouverte", open: "Gérer cette foire",
  stands: "stands", events: "rendez-vous", sites: "sites",
  fairsTitle: "Foires", fairsIntro: "Chaque foire a son plan, son programme, ses bénévoles et ses messages.",
  practical: "Infos pratiques", program: "Programme", manageProgram: "Gérer le programme sur la carte", noProgram: "Aucun rendez-vous pour l'instant.",
  showOnMap: "Voir sur la carte", supports: "Supports à diffuser", supportsHint: "QR code du plan visiteur, affiche et agenda pour les réseaux et la mairie.",
  team: "Équipe", teamPrivacy: "Prénoms seulement : les coordonnées des bénévoles ne sont pas affichées ici.",
  communication: "Communication", generated: "Texte généré à partir de vos données (programme, planning). Modifiez-le avant l'envoi.",
  site: "Site",
};
type ShellDict = typeof fr;

const en: ShellDict = {
  control: "Control centre", committee: "Committee", navDashboard: "Dashboard", navMap: "Map", navFairs: "Fairs", navTeam: "Team & communication",
  navDashboardShort: "Home", navMapShort: "Map", navFairsShort: "Fairs", navTeamShort: "Team",
  alerts: "Alerts", noAlerts: "Nothing urgent: this site is ready.", seeAll: "See everything on the map",
  hello: "Hello", daysLeft: (n: number) => n > 1 ? `D-${n}` : n === 1 ? "Tomorrow" : n === 0 ? "Today" : "Over",
  openMap: "Open the map", inviteVolunteers: "Invite volunteers",
  statAudience: "Potential audience", statAudienceHint: "tourists staying nearby that month (estimate)", statAudienceNone: "not tracked",
  statFairs: "Upcoming fairs", statFairsHint: "in your space",
  statVolunteers: "Volunteers", statVolunteersHint: (missing: number) => `spots filled · ${missing} to fill`,
  statTasks: "To check", statTasksHint: "safety, access, weather, posts",
  upcoming: "Upcoming fairs", territory: "Territory", territoryHint: "The fairs in your space on the map.",
  statusUpcoming: "Upcoming", statusLive: "On now", statusPast: "Over", current: "Open fair", open: "Manage this fair",
  stands: "stalls", events: "events", sites: "sites",
  fairsTitle: "Fairs", fairsIntro: "Each fair has its own map, programme, volunteers and messages.",
  practical: "Practical info", program: "Programme", manageProgram: "Manage the programme on the map", noProgram: "No events yet.",
  showOnMap: "Show on the map", supports: "Materials to share", supportsHint: "Visitor map QR code, poster and calendar for social media and the town hall.",
  team: "Team", teamPrivacy: "First names only: volunteers' contact details are not shown here.",
  communication: "Communication", generated: "Text generated from your data (programme, schedule). Edit it before sending.",
  site: "Site",
};

const co: ShellDict = {
  control: "Centru di cuntrollu", committee: "Cumitatu", navDashboard: "Tavulinu di bordu", navMap: "Carta", navFairs: "Fiere", navTeam: "Squadra è cumunicazione",
  navDashboardShort: "Accolta", navMapShort: "Carta", navFairsShort: "Fiere", navTeamShort: "Squadra",
  alerts: "Alerte", noAlerts: "Nunda d'urgente : tuttu hè prontu nant'à stu situ.", seeAll: "Vede tuttu nant'à a carta",
  hello: "Bonghjornu", daysLeft: (n: number) => n > 1 ? `J-${n}` : n === 1 ? "Dumane" : n === 0 ? "Oghje" : "Finita",
  openMap: "Apre a carta", inviteVolunteers: "Invità vuluntarii",
  statAudience: "Publicu putenziale", statAudienceHint: "turisti alloghjati intornu, quellu mese (stima)", statAudienceNone: "micca seguitu",
  statFairs: "Fiere à vene", statFairsHint: "in u vostru spaziu",
  statVolunteers: "Vuluntarii", statVolunteersHint: (missing: number) => `piazze pruviste · ${missing} da empie`,
  statTasks: "Da verificà", statTasksHint: "sicurità, accessu, tempu, posti",
  upcoming: "Fiere à vene", territory: "Territoriu", territoryHint: "E fiere di u vostru spaziu nant'à a carta.",
  statusUpcoming: "À vene", statusLive: "In corsu", statusPast: "Finita", current: "Fiera aperta", open: "Gestisce sta fiera",
  stands: "banchi", events: "appuntamenti", sites: "siti",
  fairsTitle: "Fiere", fairsIntro: "Ogni fiera hà u so pianu, u so prugramma, i so vuluntarii è i so messaghji.",
  practical: "Infurmazioni pratiche", program: "Prugramma", manageProgram: "Gestisce u prugramma nant'à a carta", noProgram: "Nisun appuntamentu per avà.",
  showOnMap: "Vede nant'à a carta", supports: "Supporti à sparghje", supportsHint: "Codice QR di u pianu, affissu è agenda per e rete è a merria.",
  team: "Squadra", teamPrivacy: "Nomi solu : i cuntatti di i vuluntarii ùn sò micca affissati quì.",
  communication: "Cumunicazione", generated: "Testu generatu da i vostri dati (prugramma, pianificazione). Mudificatelu nanzu à mandallu.",
  site: "Situ",
};

const it: ShellDict = {
  control: "Centro di controllo", committee: "Comitato", navDashboard: "Cruscotto", navMap: "Mappa", navFairs: "Fiere", navTeam: "Squadra e comunicazione",
  navDashboardShort: "Home", navMapShort: "Mappa", navFairsShort: "Fiere", navTeamShort: "Squadra",
  alerts: "Allerte", noAlerts: "Niente di urgente: tutto è pronto su questo sito.", seeAll: "Vedi tutto sulla mappa",
  hello: "Buongiorno", daysLeft: (n: number) => n > 1 ? `G-${n}` : n === 1 ? "Domani" : n === 0 ? "Oggi" : "Terminata",
  openMap: "Apri la mappa", inviteVolunteers: "Invita volontari",
  statAudience: "Pubblico potenziale", statAudienceHint: "turisti alloggiati nei dintorni quel mese (stima)", statAudienceNone: "non monitorato",
  statFairs: "Fiere in arrivo", statFairsHint: "nel tuo spazio",
  statVolunteers: "Volontari", statVolunteersHint: (missing: number) => `posti coperti · ${missing} da coprire`,
  statTasks: "Da verificare", statTasksHint: "sicurezza, accesso, meteo, posti",
  upcoming: "Fiere in arrivo", territory: "Territorio", territoryHint: "Le fiere del tuo spazio sulla mappa.",
  statusUpcoming: "In arrivo", statusLive: "In corso", statusPast: "Terminata", current: "Fiera aperta", open: "Gestisci questa fiera",
  stands: "banchi", events: "appuntamenti", sites: "siti",
  fairsTitle: "Fiere", fairsIntro: "Ogni fiera ha la sua pianta, il suo programma, i suoi volontari e i suoi messaggi.",
  practical: "Informazioni pratiche", program: "Programma", manageProgram: "Gestisci il programma sulla mappa", noProgram: "Ancora nessun appuntamento.",
  showOnMap: "Vedi sulla mappa", supports: "Materiali da diffondere", supportsHint: "Codice QR della pianta per i visitatori, locandina e calendario per i social e il comune.",
  team: "Squadra", teamPrivacy: "Solo i nomi: i recapiti dei volontari non sono mostrati qui.",
  communication: "Comunicazione", generated: "Testo generato dai tuoi dati (programma, pianificazione). Modificalo prima dell'invio.",
  site: "Sito",
};

export const SHELL: Record<Lang, ShellDict> = { fr, en, co, it };
