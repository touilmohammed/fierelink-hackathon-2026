/** Textes de l'écran des visuels de la foire, en français, anglais, corse et italien. */
import type { Lang } from "@fierelink/shared";

const fr = {
  nav: "Visuels de la foire", navShort: "Visuels", settings: "Réglages du visuel",
  intro: "Un visuel prêt à publier (réseaux sociaux, affichage) et sa légende, à partir du programme de la foire.",
  format: "Format", square: "Carré 1080 × 1080", story: "Story 1080 × 1920",
  lang: "Langue du visuel",
  target: "Le QR code mène vers", targetVolunteer: "L'inscription bénévole", targetPublic: "La page publique",
  highlights: "Temps forts (3 au plus)", highlightsHint: "Par défaut : les 3 premiers rendez-vous du programme.", noProgram: "Aucun rendez-vous au programme : ajoutez-en dans « Programme ».",
  generate: "Générer le visuel", generating: "Génération…", regenerate: "Générer à nouveau",
  preview: "Aperçu du visuel", previewAlt: (format: string) => `Visuel ${format} de la foire`,
  caption: "Légende proposée", captionHint: "Modifiez-la librement avant de publier.",
  fallback: "Légende de secours : la rédaction automatique n'est pas disponible, ce texte vient d'un modèle fixe.",
  review: "À relire avant de publier", reviewHint: "Le corse demande la relecture d'une personne qui parle la langue (visuel et légende).",
  reviewed: "J'ai relu",
  download: "Télécharger l'image", copy: "Copier la légende", share: "Partager",
  copied: "Légende copiée", copyFailed: "Copie impossible : sélectionnez le texte", downloaded: "Image téléchargée", shared: "Partagé",
  measured: (ms: number) => `Image générée en ${ms} ms`,
  errors: { login: "Session expirée : reconnectez-vous.", rate: "Trop de visuels d'affilée : réessayez dans une minute.", offline: "Génération impossible pour le moment (réseau ou serveur)." },
};
type Dict = typeof fr;

const en: Dict = {
  nav: "Fair visuals", navShort: "Visuals", settings: "Visual settings",
  intro: "A ready-to-post visual (social media, posters) and its caption, built from the fair programme.",
  format: "Format", square: "Square 1080 × 1080", story: "Story 1080 × 1920",
  lang: "Visual language",
  target: "The QR code leads to", targetVolunteer: "Volunteer sign-up", targetPublic: "The public page",
  highlights: "Highlights (3 at most)", highlightsHint: "By default: the first 3 events of the programme.", noProgram: "No events in the programme yet: add some in “Programme”.",
  generate: "Generate the visual", generating: "Generating…", regenerate: "Generate again",
  preview: "Visual preview", previewAlt: (format: string) => `${format} visual of the fair`,
  caption: "Suggested caption", captionHint: "Edit it freely before posting.",
  fallback: "Backup caption: automatic writing is unavailable, this text comes from a fixed template.",
  review: "Check before posting", reviewHint: "Corsican needs a review by someone who speaks the language (visual and caption).",
  reviewed: "I have checked it",
  download: "Download the image", copy: "Copy the caption", share: "Share",
  copied: "Caption copied", copyFailed: "Copy failed: select the text", downloaded: "Image downloaded", shared: "Shared",
  measured: (ms: number) => `Image generated in ${ms} ms`,
  errors: { login: "Session expired: please sign in again.", rate: "Too many visuals in a row: try again in a minute.", offline: "Cannot generate right now (network or server)." },
};

const co: Dict = {
  nav: "Visuali di a fiera", navShort: "Visuali", settings: "Parametri di u visuale",
  intro: "Un visuale prontu à publicà (reti suciale, affissione) è a so legenda, da u prugramma di a fiera.",
  format: "Furmatu", square: "Quadratu 1080 × 1080", story: "Story 1080 × 1920",
  lang: "Lingua di u visuale",
  target: "U codice QR porta à", targetVolunteer: "L'iscrizzione di i vuluntarii", targetPublic: "A pagina publica",
  highlights: "Mumenti forti (3 à u più)", highlightsHint: "Per difettu : i primi 3 appuntamenti di u prugramma.", noProgram: "Nisun appuntamentu à u prugramma : aghjunghjitene in « Prugramma ».",
  generate: "Generà u visuale", generating: "Generazione…", regenerate: "Generà torna",
  preview: "Anteprima di u visuale", previewAlt: (format: string) => `Visuale ${format} di a fiera`,
  caption: "Legenda pruposta", captionHint: "Mudificatela liberamente nanzu di publicà.",
  fallback: "Legenda di succorsu : a redazzione autumatica ùn hè micca dispunibule, stu testu vene da un mudellu fissu.",
  review: "À rilegge nanzu di publicà", reviewHint: "U corsu dumanda a rilettura d'una persona chì parla a lingua (visuale è legenda).",
  reviewed: "L'aghju rilettu",
  download: "Scaricà l'imagine", copy: "Cupià a legenda", share: "Sparte",
  copied: "Legenda cupiata", copyFailed: "Copia impussibule : selezziunate u testu", downloaded: "Imagine scaricata", shared: "Spartutu",
  measured: (ms: number) => `Imagine generata in ${ms} ms`,
  errors: { login: "Sessione scaduta : ricunnettitevi.", rate: "Troppu visuali di fila : pruvate torna trà un minutu.", offline: "Generazione impussibule per avà (rete o servitore)." },
};

const it: Dict = {
  nav: "Grafiche della fiera", navShort: "Grafiche", settings: "Impostazioni del visual",
  intro: "Un visual pronto da pubblicare (social, affissione) e la sua didascalia, dal programma della fiera.",
  format: "Formato", square: "Quadrato 1080 × 1080", story: "Story 1080 × 1920",
  lang: "Lingua del visual",
  target: "Il codice QR porta a", targetVolunteer: "L'iscrizione dei volontari", targetPublic: "La pagina pubblica",
  highlights: "Momenti salienti (massimo 3)", highlightsHint: "Di default: i primi 3 appuntamenti del programma.", noProgram: "Nessun appuntamento in programma: aggiungine in « Programma ».",
  generate: "Genera il visual", generating: "Generazione…", regenerate: "Genera di nuovo",
  preview: "Anteprima del visual", previewAlt: (format: string) => `Visual ${format} della fiera`,
  caption: "Didascalia proposta", captionHint: "Modificala liberamente prima di pubblicare.",
  fallback: "Didascalia di riserva: la scrittura automatica non è disponibile, questo testo viene da un modello fisso.",
  review: "Da rileggere prima di pubblicare", reviewHint: "Il corso richiede la rilettura di una persona che parla la lingua (visual e didascalia).",
  reviewed: "L'ho riletto",
  download: "Scarica l'immagine", copy: "Copia la didascalia", share: "Condividi",
  copied: "Didascalia copiata", copyFailed: "Copia non riuscita: seleziona il testo", downloaded: "Immagine scaricata", shared: "Condiviso",
  measured: (ms: number) => `Immagine generata in ${ms} ms`,
  errors: { login: "Sessione scaduta: accedi di nuovo.", rate: "Troppi visual di fila: riprova tra un minuto.", offline: "Generazione impossibile per ora (rete o server)." },
};

export const COMM: Record<Lang, Dict> = { fr, en, co, it };
