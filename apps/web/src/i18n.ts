/**
 * Textes de l'interface carte (M3). Provisoire : à fusionner dans l'i18n globale du bloc D.
 * Les textes corses (co) et italiens (it) sont à faire relire par un locuteur avant la démo.
 */
import type { AccessKind, Lang, PoiCategory, ZoneType, ProgramKind } from "@fierelink/shared";

const fr = {
  plan: "Plan", around: "Autour", weather: "Météo", all: "Tout",
  offline: "Hors ligne : vous consultez la dernière version enregistrée.",
  slot: "Emplacement", demonstration: "Démonstration", call: "Appeler", directions: "Itinéraire", website: "Site web",
  loading: "Chargement…", unavailable: "Informations indisponibles pour le moment.", noNearby: "Aucune adresse recensée à moins de 10 km.",
  forecast: "Prévisions", climate: "Pas encore de prévision : voici le temps aux mêmes dates l'an dernier.",
  close: "Fermer", partner: "Partenaire", showOnMap: "Voir sur la carte", nearby: "Bonnes adresses autour de la foire",
  stands: "stands", rules: "Bon à savoir", measured: "relevé", gettingThere: "Venir à la foire", plannedParking: "Parking de la foire",
  searchPh: "Chercher un stand (fromage, 35…)", noResult: "Aucun stand trouvé.",
  program: "Programme", happeningNow: "En ce moment", upNext: "À suivre", seeOnMap: "Voir sur le plan", noProgram: "Pas encore de programme pour ce jour.", addToCalendar: "Agenda", addAllToCalendar: "Tout le programme dans mon agenda", myPass: "Mon inscription", volunteerCta: "Bénévole",
};
type Dict = typeof fr;

const en: Dict = {
  plan: "Map", around: "Nearby", weather: "Weather", all: "All",
  offline: "Offline: you are viewing the last saved version.",
  slot: "Pitch", demonstration: "Demonstration", call: "Call", directions: "Directions", website: "Website",
  loading: "Loading…", unavailable: "Information unavailable right now.", noNearby: "No places listed within 10 km.",
  forecast: "Forecast", climate: "No forecast yet: here is the weather on the same dates last year.",
  close: "Close", partner: "Partner", showOnMap: "Show on map", nearby: "Good places around the fair",
  stands: "stands", rules: "Good to know", measured: "recorded", gettingThere: "Getting to the fair", plannedParking: "Fair car park",
  searchPh: "Find a stall (cheese, 35…)", noResult: "No stall found.",
  program: "Programme", happeningNow: "Happening now", upNext: "Up next", seeOnMap: "See on the map", noProgram: "No programme for this day yet.", addToCalendar: "Calendar", addAllToCalendar: "Add the whole programme to my calendar", myPass: "My registration", volunteerCta: "Volunteer",
};

const co: Dict = {
  plan: "Pianu", around: "Intornu", weather: "Tempu", all: "Tuttu",
  offline: "Senza reta : fighjate l'ultima versione arregistrata.",
  slot: "Piazza", demonstration: "Dimustrazione", call: "Chjamà", directions: "Itinerariu", website: "Situ web",
  loading: "Caricamentu…", unavailable: "Infurmazioni micca dispunibule per avà.", noNearby: "Nisun indirizzu arregistratu à menu di 10 km.",
  forecast: "Privisioni", climate: "Ancu nisuna privisione : eccu u tempu à e listesse date l'annu scorsu.",
  close: "Chjode", partner: "Partenariu", showOnMap: "Vede nant'à a carta", nearby: "Bone indirizze intornu à a fiera",
  stands: "banchi", rules: "Bonu à sapè", measured: "rilevatu", gettingThere: "Vene à a fiera", plannedParking: "Parcheghju di a fiera",
  searchPh: "Circà un bancu (casgiu, 35…)", noResult: "Nisun bancu trovu.",
  program: "Prugramma", happeningNow: "Avà", upNext: "Dopu", seeOnMap: "Vede nant'à u pianu", noProgram: "Ancu nisun prugramma per stu ghjornu.", addToCalendar: "Agenda", addAllToCalendar: "Tuttu u prugramma in a mo agenda", myPass: "A mo iscrizzione", volunteerCta: "Vuluntariu",
};

const it: Dict = {
  plan: "Pianta", around: "Dintorni", weather: "Meteo", all: "Tutto",
  offline: "Offline: stai consultando l'ultima versione salvata.",
  slot: "Posto", demonstration: "Dimostrazione", call: "Chiama", directions: "Indicazioni", website: "Sito web",
  loading: "Caricamento…", unavailable: "Informazioni non disponibili al momento.", noNearby: "Nessun indirizzo censito entro 10 km.",
  forecast: "Previsioni", climate: "Ancora nessuna previsione: ecco il tempo nelle stesse date dell'anno scorso.",
  close: "Chiudi", partner: "Partner", showOnMap: "Vedi sulla mappa", nearby: "Buoni indirizzi intorno alla fiera",
  stands: "banchi", rules: "Buono a sapersi", measured: "rilevato", gettingThere: "Come arrivare alla fiera", plannedParking: "Parcheggio della fiera",
  searchPh: "Cerca un banco (formaggio, 35…)", noResult: "Nessun banco trovato.",
  program: "Programma", happeningNow: "In questo momento", upNext: "A seguire", seeOnMap: "Vedi sulla pianta", noProgram: "Ancora nessun programma per questo giorno.", addToCalendar: "Calendario", addAllToCalendar: "Tutto il programma nel mio calendario", myPass: "La mia iscrizione", volunteerCta: "Volontario",
};

export const STRINGS: Record<Lang, Dict> = { fr, en, co, it };

export const POI_LABELS: Record<PoiCategory, Record<Lang, string>> = {
  hebergement: { fr: "Hébergement", en: "Accommodation", co: "Alloghju", it: "Alloggi" },
  restauration: { fr: "Restauration", en: "Food & drinks", co: "Manghjà", it: "Ristorazione" },
  activite: { fr: "À voir, à faire", en: "Things to do", co: "Da vede, da fà", it: "Da vedere, da fare" },
  producteur: { fr: "Producteurs", en: "Producers", co: "Pruduttori", it: "Produttori" },
  service: { fr: "Services", en: "Services", co: "Servizii", it: "Servizi" },
};

export const ACCESS_LABELS: Record<AccessKind, Record<Lang, string>> = {
  parking: { fr: "Parking", en: "Car park", co: "Parcheghju", it: "Parcheggio" },
  bus_stop: { fr: "Arrêt de bus", en: "Bus stop", co: "Fermata di bus", it: "Fermata del bus" },
  train_station: { fr: "Gare", en: "Train station", co: "Gara", it: "Stazione" },
  toilets: { fr: "Toilettes", en: "Toilets", co: "Toilette", it: "Bagni" },
  defibrillator: { fr: "Défibrillateur", en: "Defibrillator", co: "Defibrillatore", it: "Defibrillatore" },
  drinking_water: { fr: "Fontaine", en: "Drinking water", co: "Funtana", it: "Fontana" },
  pharmacy: { fr: "Pharmacie", en: "Pharmacy", co: "Farmacia", it: "Farmacia" },
  fuel: { fr: "Carburant", en: "Fuel", co: "Carburante", it: "Carburante" },
};

export const PROGRAM_KIND_LABELS: Record<ProgramKind, { icon: string } & Record<Lang, string>> = {
  demonstration: { icon: "🪚", fr: "Démonstration", en: "Demonstration", co: "Dimustrazione", it: "Dimostrazione" },
  concert: { icon: "🎶", fr: "Concert", en: "Concert", co: "Cuncertu", it: "Concerto" },
  animation: { icon: "🎈", fr: "Animation", en: "Activity", co: "Animazione", it: "Animazione" },
  repas: { icon: "🍽️", fr: "Repas", en: "Meal", co: "Pastu", it: "Pasto" },
  ceremonie: { icon: "🎉", fr: "Cérémonie", en: "Ceremony", co: "Ceremunia", it: "Cerimonia" },
};

export const ZONE_LABELS: Record<ZoneType, Record<Lang, string>> = {
  cuisine: { fr: "Cuisine", en: "Kitchen", co: "Cucina", it: "Cucina" },
  bar: { fr: "Buvette", en: "Bar", co: "Bar", it: "Bar" },
  concerts: { fr: "Concerts", en: "Concerts", co: "Cuncerti", it: "Concerti" },
  accueil: { fr: "Accueil", en: "Welcome desk", co: "Accolta", it: "Accoglienza" },
  parking: { fr: "Parking", en: "Parking", co: "Parcheghju", it: "Parcheggio" },
  securite: { fr: "Sécurité", en: "Safety", co: "Sicurità", it: "Sicurezza" },
  secours: { fr: "Secours", en: "First aid", co: "Succorsu", it: "Primo soccorso" },
  toilettes: { fr: "Toilettes", en: "Toilets", co: "Toilette", it: "Bagni" },
  installation: { fr: "Installation", en: "Set-up area", co: "Stallazione", it: "Allestimento" },
};

/** Textes du mode organisateur (mode simplifié : phrases courtes, sans jargon). */
const orgFr = {
  organizer: "Organiser", visitorView: "Vue visiteur", addStand: "Ajouter un stand", addZone: "Ajouter une zone", planPhoto: "Plan papier",
  stepWhat: "Quel type de stand ?", stepZoneType: "Quel type de zone ?",
  tapMap: "Touchez la carte à l'endroit du stand.", tapMapZone: "Touchez la carte au centre de la zone.", tapAgain: "Touchez à nouveau pour corriger.",
  confirmPlace: "C'est le bon endroit", name: "Nom du stand", namePh: "Ex. : Fromages de la vallée", slot: "Numéro sur le plan papier (facultatif)",
  more: "Plus de détails", less: "Moins de détails", meters: "Mètres linéaires", electricity: "Électricité", none: "Non",
  barnum: "Barnum", barnumOwn: "Il a le sien", barnumNeeded: "À prêter", demo: "Démonstration (facultatif)",
  save: "Enregistrer", cancel: "Annuler", back: "Retour", saved: "C'est enregistré ✓", deleted: "Supprimé",
  edit: "Modifier", move: "Déplacer", delete: "Supprimer", confirmDelete: "Supprimer ce stand ?", confirmDeleteZone: "Supprimer cette zone ?",
  yes: "Oui, supprimer", no: "Non, garder", size: "Quelle taille ?", small: "Petite", medium: "Moyenne", large: "Grande",
  photoIntro: "Prenez en photo votre plan papier, puis posez-le sur la carte.", takePhoto: "Prendre une photo", pickImage: "Choisir une image",
  adjust: "Faites glisser les 3 coins ↖ ↗ ↙ pour poser le plan sur la carte.", transparency: "Transparence", removePhoto: "Retirer la photo",
  sumStands: "stands", sumElec: "avec électricité", sumBarnum: "barnums à prêter", sumMeters: "m linéaires",
  resetDemo: "Réinitialiser la démo", confirmResetDemo: "Tout remettre comme au départ ? Stands, zones, photo du plan et inscriptions bénévoles seront effacés.", yesReset: "Oui, tout remettre", demoReset: "Démo remise à zéro ✓", storageFull: "Mémoire pleine : la photo ne sera pas gardée après fermeture.",
  required: "Indiquez un nom.", zoneLabel: "Nom de la zone (facultatif)", dragHint: "Astuce : faites glisser un stand pour le déplacer.",
  checkTitle: "Sécurité, accès et météo", toCheck: "à vérifier", add: "Ajouter",
  exportCsv: "Exporter (Excel)", print: "Imprimer le plan", exported: "Fichier téléchargé ✓",
  audience: (n: number, km: number, month: string) => `Public potentiel : environ ${n.toLocaleString("fr-FR")} touristes hébergés à moins de ${km} km en ${month}.`,
  audienceDetail: (beds: number, pct: number, top: string) => `${beds.toLocaleString("fr-FR")} lits touristiques, occupés à ${pct} % en moyenne ce mois-là (surtout ${top}). Source : data.corsica, INSEE 2015.`,
  qr: "QR code du plan", qrHint: "Les visiteurs scannent ce code pour ouvrir le plan de ce site sur leur téléphone.", qrPrint: "Scannez pour avoir le plan sur votre téléphone. Une fois ouvert, il reste consultable sans réseau.",
  programBtn: "Programme", addProgram: "Ajouter au programme", stepProgramKind: "Quel type de rendez-vous ?",
  tapMapProgram: "Touchez la carte à l'endroit du rendez-vous (sur un stand pour le lier).", progTitle: "Titre du rendez-vous", progDay: "Jour", progHour: "Heure",
  progMinute: "Minutes", progDuration: "Durée", confirmDeleteProgram: "Retirer ce rendez-vous du programme ?", noProgramSite: "Aucun rendez-vous sur ce site pour l'instant.",
  progRequired: "Indiquez un titre.", progAt: "Lieu", progFree: "Sur la carte",
  volunteersBtn: "Bénévoles", volunteersTitle: "Planning des bénévoles", spotsFilled: "places pourvues", toFill: "à pourvoir",
  offApp: "inscrit(s) hors appli", shareJoin: "Partager le lien d'inscription", share: "Partager", linkCopied: "Lien copié ✓",
  shareJoinTitle: "Appel aux bénévoles", shareJoinText: "Devenez bénévole à la foire : choisissez votre mission en 1 minute.",
  refresh: "Actualiser", printPlanning: "Imprimer le planning", planningOffline: "Planning indisponible : il est tenu par le serveur, vérifiez la connexion.",
  noShifts: "Aucun poste de bénévole sur ce site.", printVolunteers: "Bénévoles", printSlot: "Créneau", printPost: "Poste", freeSpot: "place libre", exportPlanning: "Planning (Excel)", pinTitle: "Espace organisateur", pinIntro: "Entrez le code à 4 chiffres du comité.", pinWrong: "Code incorrect.", pinLimited: "Trop d'essais : réessayez dans 10 minutes.", pinOffline: "Serveur injoignable : le plan reste modifiable, mais le planning des bénévoles ne sera pas disponible.", pinOk: "Valider", pinErase: "Effacer",
  communicate: "Communiquer", msgKind: "Quel message ?", msgProgram: "Programme", msgVolunteers: "Appel aux bénévoles", msgExhibitors: "Appel aux exposants",
  msgLang: "Langue du message", msgHint: "Vous pouvez modifier le texte avant de l'envoyer.", copy: "Copier", copied: "Copié ✓", copyFailed: "Copie impossible : sélectionnez le texte à la main.",
  poster: "Affiche A4", icsExport: "Agenda (.ics)", posterScan: "Scannez : programme, plan des stands et bonnes adresses sur votre téléphone, même sans réseau.", posterProgram: "Au programme",
};
type OrgDict = typeof orgFr;

const orgEn: OrgDict = {
  organizer: "Organise", visitorView: "Visitor view", addStand: "Add a stall", addZone: "Add an area", planPhoto: "Paper map",
  stepWhat: "What kind of stall?", stepZoneType: "What kind of area?",
  tapMap: "Tap the map where the stall is.", tapMapZone: "Tap the map at the centre of the area.", tapAgain: "Tap again to correct.",
  confirmPlace: "This is the right spot", name: "Stall name", namePh: "e.g. Valley cheeses", slot: "Number on the paper map (optional)",
  more: "More details", less: "Fewer details", meters: "Frontage (metres)", electricity: "Electricity", none: "No",
  barnum: "Gazebo", barnumOwn: "Brings own", barnumNeeded: "To lend", demo: "Demonstration (optional)",
  save: "Save", cancel: "Cancel", back: "Back", saved: "Saved ✓", deleted: "Deleted",
  edit: "Edit", move: "Move", delete: "Delete", confirmDelete: "Delete this stall?", confirmDeleteZone: "Delete this area?",
  yes: "Yes, delete", no: "No, keep", size: "What size?", small: "Small", medium: "Medium", large: "Large",
  photoIntro: "Take a photo of your paper map, then lay it on the map.", takePhoto: "Take a photo", pickImage: "Choose an image",
  adjust: "Drag the 3 corners ↖ ↗ ↙ to lay the paper map on the map.", transparency: "Transparency", removePhoto: "Remove photo",
  sumStands: "stalls", sumElec: "with electricity", sumBarnum: "gazebos to lend", sumMeters: "m frontage",
  resetDemo: "Reset demo", confirmResetDemo: "Reset everything? Stalls, areas, map photo and volunteer sign-ups will be erased.", yesReset: "Yes, reset", demoReset: "Demo reset ✓", storageFull: "Storage full: the photo will not be kept after closing.",
  required: "Please enter a name.", zoneLabel: "Area name (optional)", dragHint: "Tip: drag a stall to move it.",
  checkTitle: "Safety, access & weather", toCheck: "to check", add: "Add",
  exportCsv: "Export (Excel)", print: "Print the map", exported: "File downloaded ✓",
  audience: (n: number, km: number, month: string) => `Potential audience: about ${n.toLocaleString("en-GB")} tourists staying within ${km} km in ${month}.`,
  audienceDetail: (beds: number, pct: number, top: string) => `${beds.toLocaleString("en-GB")} tourist beds, ${pct}% occupied on average that month (mostly ${top}). Source: data.corsica, INSEE 2015.`,
  qr: "Map QR code", qrHint: "Visitors scan this code to open this site's map on their phone.", qrPrint: "Scan to get the map on your phone. Once opened, it works without signal.",
  programBtn: "Programme", addProgram: "Add to programme", stepProgramKind: "What kind of event?",
  tapMapProgram: "Tap the map where it takes place (on a stall to link it).", progTitle: "Event title", progDay: "Day", progHour: "Hour",
  progMinute: "Minutes", progDuration: "Duration", confirmDeleteProgram: "Remove this event from the programme?", noProgramSite: "No events on this site yet.",
  progRequired: "Enter a title.", progAt: "Place", progFree: "On the map",
  volunteersBtn: "Volunteers", volunteersTitle: "Volunteer schedule", spotsFilled: "spots filled", toFill: "to fill",
  offApp: "signed up outside the app", shareJoin: "Share the sign-up link", share: "Share", linkCopied: "Link copied ✓",
  shareJoinTitle: "Volunteers wanted", shareJoinText: "Volunteer at the fair: pick your task in 1 minute.",
  refresh: "Refresh", printPlanning: "Print the schedule", planningOffline: "Schedule unavailable: it is kept on the server, check the connection.",
  noShifts: "No volunteer posts on this site.", printVolunteers: "Volunteers", printSlot: "Time slot", printPost: "Post", freeSpot: "free spot", exportPlanning: "Schedule (Excel)", pinTitle: "Organiser area", pinIntro: "Enter the committee's 4-digit code.", pinWrong: "Wrong code.", pinLimited: "Too many attempts: try again in 10 minutes.", pinOffline: "Server unreachable: the map can still be edited, but the volunteer schedule will not be available.", pinOk: "Confirm", pinErase: "Delete",
  communicate: "Communicate", msgKind: "Which message?", msgProgram: "Programme", msgVolunteers: "Call for volunteers", msgExhibitors: "Call for exhibitors",
  msgLang: "Message language", msgHint: "You can edit the text before sending it.", copy: "Copy", copied: "Copied ✓", copyFailed: "Copy failed: select the text by hand.",
  poster: "A4 poster", icsExport: "Calendar (.ics)", posterScan: "Scan: programme, stall map and local tips on your phone, even without signal.", posterProgram: "Programme",
};

const orgCo: OrgDict = {
  organizer: "Urganizà", visitorView: "Vista visitatore", addStand: "Aghjunghje un bancu", addZone: "Aghjunghje una zona", planPhoto: "Pianu di carta",
  stepWhat: "Chì tipu di bancu ?", stepZoneType: "Chì tipu di zona ?",
  tapMap: "Toccu a carta induve hè u bancu.", tapMapZone: "Toccu a carta à u centru di a zona.", tapAgain: "Toccu torna per currege.",
  confirmPlace: "Hè u bonu locu", name: "Nome di u bancu", namePh: "Es. : Casgi di a valle", slot: "Numeru nant'à u pianu di carta (facultativu)",
  more: "Più di detagli", less: "Menu di detagli", meters: "Metri lineari", electricity: "Elettricità", none: "Innò",
  barnum: "Tenda", barnumOwn: "Hà a soia", barnumNeeded: "Da prestà", demo: "Dimustrazione (facultativa)",
  save: "Arregistrà", cancel: "Abbandunà", back: "Ritornu", saved: "Hè arregistratu ✓", deleted: "Toltu",
  edit: "Mudificà", move: "Move", delete: "Caccià", confirmDelete: "Caccià stu bancu ?", confirmDeleteZone: "Caccià sta zona ?",
  yes: "Iè, caccià", no: "Innò, tene", size: "Chì grandezza ?", small: "Chjuca", medium: "Media", large: "Grande",
  photoIntro: "Fate una fotografia di u vostru pianu di carta, è pusatela nant'à a carta.", takePhoto: "Fà una foto", pickImage: "Sceglie una maghjina",
  adjust: "Fate sculiscià i 3 cantoni ↖ ↗ ↙ per pusà u pianu nant'à a carta.", transparency: "Trasparenza", removePhoto: "Caccià a foto",
  sumStands: "banchi", sumElec: "cù elettricità", sumBarnum: "tende da prestà", sumMeters: "m lineari",
  resetDemo: "Rimette a dimustrazione", confirmResetDemo: "Rimette tuttu cum'è à u principiu ? Banchi, zone, foto di u pianu è iscrizzioni di i vuluntarii seranu cancellati.", yesReset: "Iè, rimette tuttu", demoReset: "Dimustrazione rimessa à zeru ✓", storageFull: "Memoria piena : a foto ùn serà micca guardata.",
  required: "Indicate un nome.", zoneLabel: "Nome di a zona (facultativu)", dragHint: "Cunsigliu : fate sculiscià un bancu per movelu.",
  checkTitle: "Sicurità, accessu è tempu", toCheck: "da verificà", add: "Aghjunghje",
  exportCsv: "Espurtà (Excel)", print: "Stampà u pianu", exported: "Schedariu scaricatu ✓",
  audience: (n: number, km: number, month: string) => `Publicu putenziale : circa ${n.toLocaleString("fr-FR")} turisti alloghjati à menu di ${km} km in ${month}.`,
  audienceDetail: (beds: number, pct: number, top: string) => `${beds.toLocaleString("fr-FR")} letti turistichi, occupati à ${pct} % in media quellu mese (sopratuttu ${top}). Fonte : data.corsica, INSEE 2015.`,
  qr: "Codice QR di u pianu", qrHint: "I visitatori scanneghjanu stu codice per apre u pianu nant'à u telefuninu.", qrPrint: "Scannate per avè u pianu nant'à u vostru telefuninu. Una volta apertu, si pò cunsultà senza reta.",
  programBtn: "Prugramma", addProgram: "Aghjunghje à u prugramma", stepProgramKind: "Chì tipu d'appuntamentu ?",
  tapMapProgram: "Toccu a carta induve si face (nant'à un bancu per ligallu).", progTitle: "Titulu di l'appuntamentu", progDay: "Ghjornu", progHour: "Ora",
  progMinute: "Minuti", progDuration: "Durata", confirmDeleteProgram: "Caccià st'appuntamentu da u prugramma ?", noProgramSite: "Nisun appuntamentu nant'à stu situ per avà.",
  progRequired: "Indicate un titulu.", progAt: "Locu", progFree: "Nant'à a carta",
  volunteersBtn: "Vuluntarii", volunteersTitle: "Pianificazione di i vuluntarii", spotsFilled: "piazze pruviste", toFill: "da empie",
  offApp: "iscrittu(i) fora di l'appli", shareJoin: "Sparte u ligame d'iscrizzione", share: "Sparte", linkCopied: "Ligame cupiatu ✓",
  shareJoinTitle: "Chjama à i vuluntarii", shareJoinText: "Diventate vuluntariu à a fiera : sceglite a vostra missione in 1 minutu.",
  refresh: "Rinfriscà", printPlanning: "Stampà a pianificazione", planningOffline: "Pianificazione indispunibule : hè tenuta da u servitore, verificate a cunnessione.",
  noShifts: "Nisun postu di vuluntariu nant'à stu situ.", printVolunteers: "Vuluntarii", printSlot: "Fascia", printPost: "Postu", freeSpot: "piazza libera", exportPlanning: "Pianificazione (Excel)", pinTitle: "Spaziu urganizatore", pinIntro: "Scrivite u codice di 4 cifre di u cumitatu.", pinWrong: "Codice sbagliatu.", pinLimited: "Troppu prove : turnate à pruvà da quì à 10 minuti.", pinOffline: "Servitore inghjunghjibule : u pianu ferma mudificabile, ma a pianificazione di i vuluntarii ùn serà micca dispunibule.", pinOk: "Cunvalidà", pinErase: "Cancellà",
  communicate: "Cumunicà", msgKind: "Chì messaghju ?", msgProgram: "Prugramma", msgVolunteers: "Chjama à i vuluntarii", msgExhibitors: "Chjama à l'espusitori",
  msgLang: "Lingua di u messaghju", msgHint: "Pudete mudificà u testu nanzu di mandallu.", copy: "Cupià", copied: "Cupiatu ✓", copyFailed: "Copia impussibule : selezziunate u testu à a manu.",
  poster: "Affissu A4", icsExport: "Agenda (.ics)", posterScan: "Scannate : prugramma, pianu di i banchi è boni indirizzi nant'à u telefuninu, ancu senza reta.", posterProgram: "À u prugramma",
};

const orgIt: OrgDict = {
  organizer: "Organizza", visitorView: "Vista visitatore", addStand: "Aggiungi un banco", addZone: "Aggiungi un'area", planPhoto: "Pianta cartacea",
  stepWhat: "Che tipo di banco?", stepZoneType: "Che tipo di area?",
  tapMap: "Tocca la mappa dove si trova il banco.", tapMapZone: "Tocca la mappa al centro dell'area.", tapAgain: "Tocca di nuovo per correggere.",
  confirmPlace: "È il posto giusto", name: "Nome del banco", namePh: "Es.: Formaggi della valle", slot: "Numero sulla pianta cartacea (facoltativo)",
  more: "Più dettagli", less: "Meno dettagli", meters: "Metri lineari", electricity: "Elettricità", none: "No",
  barnum: "Gazebo", barnumOwn: "Ha il suo", barnumNeeded: "Da prestare", demo: "Dimostrazione (facoltativa)",
  save: "Salva", cancel: "Annulla", back: "Indietro", saved: "Salvato ✓", deleted: "Eliminato",
  edit: "Modifica", move: "Sposta", delete: "Elimina", confirmDelete: "Eliminare questo banco?", confirmDeleteZone: "Eliminare quest'area?",
  yes: "Sì, elimina", no: "No, tieni", size: "Che dimensione?", small: "Piccola", medium: "Media", large: "Grande",
  photoIntro: "Fotografa la tua pianta cartacea, poi posala sulla mappa.", takePhoto: "Scatta una foto", pickImage: "Scegli un'immagine",
  adjust: "Trascina i 3 angoli ↖ ↗ ↙ per posare la pianta sulla mappa.", transparency: "Trasparenza", removePhoto: "Rimuovi la foto",
  sumStands: "banchi", sumElec: "con elettricità", sumBarnum: "gazebo da prestare", sumMeters: "m lineari",
  resetDemo: "Reimposta la demo", confirmResetDemo: "Rimettere tutto come all'inizio? Banchi, aree, foto della pianta e iscrizioni dei volontari saranno cancellati.", yesReset: "Sì, reimposta tutto", demoReset: "Demo reimpostata ✓", storageFull: "Memoria piena: la foto non sarà conservata dopo la chiusura.",
  required: "Indica un nome.", zoneLabel: "Nome dell'area (facoltativo)", dragHint: "Suggerimento: trascina un banco per spostarlo.",
  checkTitle: "Sicurezza, accesso e meteo", toCheck: "da verificare", add: "Aggiungi",
  exportCsv: "Esporta (Excel)", print: "Stampa la pianta", exported: "File scaricato ✓",
  audience: (n: number, km: number, month: string) => `Pubblico potenziale: circa ${n.toLocaleString("it-IT")} turisti alloggiati entro ${km} km a ${month}.`,
  audienceDetail: (beds: number, pct: number, top: string) => `${beds.toLocaleString("it-IT")} posti letto turistici, occupati in media al ${pct}% quel mese (soprattutto ${top}). Fonte: data.corsica, INSEE 2015.`,
  qr: "Codice QR della pianta", qrHint: "I visitatori scansionano questo codice per aprire la pianta del sito sul telefono.", qrPrint: "Scansiona per avere la pianta sul telefono. Una volta aperta, resta consultabile senza rete.",
  programBtn: "Programma", addProgram: "Aggiungi al programma", stepProgramKind: "Che tipo di appuntamento?",
  tapMapProgram: "Tocca la mappa dove si svolge (su un banco per collegarlo).", progTitle: "Titolo dell'appuntamento", progDay: "Giorno", progHour: "Ora",
  progMinute: "Minuti", progDuration: "Durata", confirmDeleteProgram: "Togliere questo appuntamento dal programma?", noProgramSite: "Ancora nessun appuntamento su questo sito.",
  progRequired: "Indica un titolo.", progAt: "Luogo", progFree: "Sulla mappa",
  volunteersBtn: "Volontari", volunteersTitle: "Pianificazione dei volontari", spotsFilled: "posti coperti", toFill: "da coprire",
  offApp: "iscritto/i fuori dall'app", shareJoin: "Condividi il link di iscrizione", share: "Condividi", linkCopied: "Link copiato ✓",
  shareJoinTitle: "Cercasi volontari", shareJoinText: "Diventa volontario alla fiera: iscriviti in 1 minuto.",
  refresh: "Aggiorna", printPlanning: "Stampa la pianificazione", planningOffline: "Pianificazione non disponibile: è conservata sul server, verifica la connessione.",
  noShifts: "Nessun posto di volontario su questo sito.", printVolunteers: "Volontari", printSlot: "Fascia oraria", printPost: "Posto", freeSpot: "posto libero", exportPlanning: "Pianificazione (Excel)", pinTitle: "Area organizzatore", pinIntro: "Inserisci il codice a 4 cifre del comitato.", pinWrong: "Codice errato.", pinLimited: "Troppi tentativi: riprova tra 10 minuti.", pinOffline: "Server irraggiungibile: la pianta resta modificabile, ma la pianificazione dei volontari non sarà disponibile.", pinOk: "Conferma", pinErase: "Cancella",
  communicate: "Comunicare", msgKind: "Quale messaggio?", msgProgram: "Programma", msgVolunteers: "Cercasi volontari", msgExhibitors: "Cercasi espositori",
  msgLang: "Lingua del messaggio", msgHint: "Puoi modificare il testo prima di inviarlo.", copy: "Copia", copied: "Copiato ✓", copyFailed: "Copia impossibile: seleziona il testo a mano.",
  poster: "Locandina A4", icsExport: "Calendario (.ics)", posterScan: "Scansiona: programma, pianta dei banchi e buoni indirizzi sul telefono, anche senza rete.", posterProgram: "In programma",
};

export const ORG: Record<Lang, OrgDict> = { fr: orgFr, en: orgEn, co: orgCo, it: orgIt };
