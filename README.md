# FiereLink

Application web de gestion et de consultation pour les foires rurales. Le bureau organisateur est conçu pour ordinateur, avec une PWA pour la consultation sur le terrain. Les démonstrations couvrent la **Festa di u Legnu è di a Furesta** à Vezzani et Padula, et la **Sagra dei Sapori di Barbagia** à Fonni.

---

## Fonctionnalités principales

### Espace organisateur
Le tableau de bord présente l’avancement de la foire. Le bureau ouvre directement les foires, le programme, les zones et stands, les postes, le planning et l’équipe. Les actions disponibles, les liens historiques et les limites sont décrits dans [la documentation de la refonte](docs/refonte-desktop.md).

### 1. Plan interactif, offre locale & météo (Module M3)
- **Plan multi-sites (Leaflet / OpenStreetMap)** : affichage des stands numérotés, zones fonctionnelles (accueil, buvette, concerts, parking, secours…) et filtrage par catégorie avec fiche détaillée.
- **Points d'intérêt à proximité** : les points OpenStreetMap et `data.corsica` s'affichent sur la carte avec le filtre « Autour ».
- **Météo & informations pratiques** : prévisions ou repère climatique sur les dates de la foire, consignes de l'organisateur et interface multilingue (`FR`, `CO`, `EN`, `IT`).
- **Mode PWA** : mise en cache des ressources et des tuiles consultées pour une consultation allégée sur le terrain.

### 2. Inscription des bénévoles & dispatch WhatsApp (Module M2)
Parcours rapide accessible via le bouton **Bénévole** en haut de l'écran ou directement sur `/join/:fairId` (ex. `/join/festa-legnu-demo`) :

- **Formulaire d'inscription rapide** : nom, prénom, âge (**18 ans minimum — bénévoles majeurs uniquement**), numéro de téléphone et sélection des créneaux de disponibilité.
- **Confirmation locale** : récapitulatif enregistré dans `localStorage` (`fierelink_volunteer_registration`).
- **Espace organisateur** : liste des bénévoles inscrits avec leurs disponibilités et boutons directs pour les appeler (`tel:`) ou les contacter sur **WhatsApp** afin de les ajouter au groupe de dispatch de la foire.

### 3. Niveaux d'accès & espace pro
| Niveau | Compte | Ce qu'il fait |
|---|---|---|
| **Public** | aucun | plan, programme, points d'intérêt sur la carte, météo |
| **Bénévole** | aucun | s'inscrit sur `/join/:fairId` |
| **Artisan** | e-mail + mot de passe, créé par l'artisan, **validé par l'admin** | reçoit les formulaires de l'organisateur (dans son espace et par e-mail) et y répond |
| **Admin / organisateur** | e-mail + mot de passe | centre de contrôle : plan, programme, bénévoles, communication, section **Artisans** (validation des comptes, formulaires, réponses) |

Bouton **🔐 Espace pro** en haut de l'écran (ou `/#pro`). Comptes de démonstration : `admin@fierelink.demo` / `FiereLink2027` et `artisan@fierelink.demo` / `Artisan2027`. Hors démo, définir `ADMIN_EMAIL` et `ADMIN_PASSWORD`.

Sécurité : mots de passe hachés (scrypt salé) ; session dans un cookie `HttpOnly` `SameSite=Strict` (illisible par la page, jamais envoyé par un autre site) ; 10 essais de connexion par IP et par 10 minutes ; compte suspendu = sessions fermées. Les e-mails ne partent pas du serveur : l'admin clique sur « Envoyer par e-mail » et sa messagerie s'ouvre avec les artisans en copie cachée. Comptes, sessions, formulaires, inscriptions bénévoles et plan de la foire sont enregistrés dans Supabase quand il est configuré (voir « Base de données Supabase »), sinon en mémoire (ils repartent alors de zéro au redémarrage de l'API).


### 4. Générateur de visuels

Écran organisateur **Communiquer** (`/#organiser/communiquer`) : un visuel prêt à publier et sa légende, à partir des données de la foire.

- **Réglages** : format carré 1080 × 1080 ou story 1080 × 1920, langue (français, corse, anglais, italien), cible du QR code (inscription bénévole ou page publique), 1 à 3 temps forts du programme (par défaut : les 3 premiers rendez-vous).
- **Visuel** : PNG dessiné côté serveur, aux couleurs du projet (papier, encre, terre cuite, olive, bandeau châtaigne), polices Bitter et Atkinson Hyperlegible, logo actuel, nom, dates, lieux, temps forts (heure et lieu) et QR code.
- **Légende** : 2 à 4 phrases rédigées par une IA, modifiables, suivies du lien. Fournisseurs essayés dans l'ordre : **Mistral** (`MISTRAL_API_KEY`, modèle `mistral-small-latest` ou `MISTRAL_MODEL`), puis **Claude** en option (`ANTHROPIC_API_KEY`). Sans clé, ou si tous échouent, une légende de repli (modèle fixe, sans IA) est proposée et l'écran le signale. La réponse indique la source (`captionSource` : `mistral`, `claude` ou `repli`).
- **Actions** : « Télécharger l'image », « Copier la légende », « Partager » (feuille de partage du téléphone avec l'image ; sinon téléchargement).
- **Corse** : la réponse porte `relecture_humaine_requise: true` ; l'écran affiche « À relire avant de publier » et bloque les trois actions tant que « J'ai relu » n'est pas coché.

```
Écran « Communiquer »  ──POST /api/fairs/:foire/visuals──▶  API (admin, 10/min par compte, zod strict)
                                                              ├─ données : jeu de démo + programme enregistré (fair_plans)
                                                              ├─ image  : Satori (arbre d'éléments) → SVG → resvg → PNG
                                                              │           polices TTF et logo lus sur le disque, QR code local
                                                              └─ légende : Mistral (mistral-small-latest)
                                                                           └─ sinon Claude en option (claude-opus-5-5, effort low)
                                                                              └─ sinon modèle fixe (pas de clé, échec, refus)
◀── { image (PNG data URI), caption, captionSource, relecture_humaine_requise, link, timings }
```

**Choix du rendu** : Satori + resvg plutôt que Playwright. Render installe le binaire précompilé de resvg (`@resvg/resvg-js-linux-x64-gnu`) avec un simple `npm ci`, alors qu'un navigateur sans interface (Playwright) demande de télécharger Chromium (~150 Mo) et ses bibliothèques système à chaque build. Satori reçoit un arbre d'éléments, pas du HTML : les textes saisis par les organisateurs restent des valeurs, sans injection possible.

**Sécurité** : clés Mistral et Claude uniquement dans les variables d'environnement du serveur (`.env`, tableau de bord Render), jamais dans le front ni dans le dépôt ; rôle admin vérifié par l'API ; liste blanche stricte des paramètres (aucun texte libre accepté) ; textes de la foire coupés à une longueur maximale ; données de la foire transmises à l'IA comme données balisées, avec consigne d'ignorer toute instruction qu'elles contiendraient ; légende sans lien ni caractère de contrôle, sinon repli ; aucune clé ni requête dans les journaux.

**Mesures** (poste de développement Windows, Node 24, légende de repli ; `npx tsx scripts/measure-visuals.ts` dans `apps/api`) : carré ≈ 60 ms par requête (image ≈ 55 ms, PNG ≈ 100 Ko), story ≈ 90 ms (image ≈ 80 ms, PNG ≈ 150 Ko) ; premier appel ≈ 160 ms (chargement des polices). La légende par IA s'exécute en parallèle de l'image et ajoute le temps de l'appel réseau. Les données envoyées à l'IA sont publiques (nom, dates, lieux, programme), sans donnée personnelle ; vérifier les conditions d'utilisation de l'offre choisie (offre gratuite de Mistral notamment).

Captures et exemples : [`docs/screenshots/generateur-visuels/`](docs/screenshots/generateur-visuels/) (`exemple-carre.png`, `exemple-story.png`, écran avant/après en 375 et 1280 px).

### 5. Interactions et animations

Écrans visiteur seulement (Plan, Programme, Infos, Plus) : des mouvements courts, en CSS et SVG, sans nouvelle dépendance.

- **Boussole du logo** : un clic, Entrée ou Espace sur le logo lui fait faire un tour (600 ms) et ramène toujours au plan. Le bouton est nommé (« FiereLink, … : revenir au plan »).
- **Petite boussole** (48 px, papier sur châtaigne) dans le bandeau de titre de Programme, Infos et Plan (sur ordinateur ; le bandeau du plan est masqué sur téléphone pour laisser la place à la carte). C'est un bouton : un tour par clic, jamais posé sur la carte.
- **Onglets** : le soulignement glisse vers l'onglet choisi (transform seulement).
- **Boutons encadrés** : au survol (souris), l'ombre décalée se rapproche ; à l'appui, le bouton s'enfonce de 2 px et l'ombre disparaît. Pas d'effet de soulèvement.
- **Filtres** (légende de la carte, jours du programme) : fond et couleur en transition.
- **Repères de stand** : agrandis à 110 % au survol, sur l'élément intérieur (le placement Leaflet n'est pas touché).
- **Changement d'écran** : fondu de 150 ms ; la page « Plus » monte de 8 px.

**Règles** : durées et courbe dans les jetons (`--motion-fast` 120 ms, `--motion-base` 200 ms, `--motion-screen` 150 ms, `--motion-spin` 600 ms, `--motion-ease`), couleurs des jetons uniquement, seulement `transform` et `opacity` (le fond des filtres excepté), aucune boucle. Composants réutilisables : `Compass` (`components/Compass.tsx`) et le crochet `useSpin` (`motion.ts`).

**Mouvement réduit** : avec `prefers-reduced-motion: reduce`, tout est coupé (`document.getAnimations()` reste vide) ; l'aiguille de la boussole change de position d'un quart de tour, sans rotation. Les tests de bout en bout émulent ce réglage par défaut ; `newPage({ motion: true })` les active (scénario `17-animations`).

**Contrastes** : papier sur châtaigne 7,1:1 ; focus bleu 3 px sur papier 7,0:1, doublé d'un anneau papier sur le bandeau (le bleu seul sur châtaigne ferait 1,0:1) ; soulignement terre cuite sur papier 5,0:1.

**Mesures** (Edge sans interface, 375 px, processeur ralenti ×4) : tour de la boussole sans image au-delà de 33 ms (p95 7 ms) ; changement d'onglet p95 7 ms, une seule image lente au montage de l'écran ; aucune animation active au repos. Détail dans [`docs/screenshots/interactions/perf.json`](docs/screenshots/interactions/perf.json), captures avant/après en 375 et 1280 px dans [`docs/screenshots/interactions/`](docs/screenshots/interactions/).

**Dialogues** (`components/Dialog.tsx`, base commune) : `<dialog>` natif ouvert en modal, `aria-modal`, titre relié, Échap et clic sur le fond pour fermer, Tab qui reste dans la boîte, focus initial sur l'action principale puis rendu au bouton d'origine ; cadre 2 px, ombre décalée, fond sombre sans flou ; ouverture et fermeture animées (opacity et transform).

- **Agenda** (Programme, « Agenda → ») : titre, date, lieu, puis « Ajouter à mon agenda » crée le même fichier `.ics` qu'avant. « Tout le programme dans mon agenda » reste direct.
- **Devenir bénévole** (« Bénévole » dans l'en-tête ou « Plus ») : âge minimum (18 ans), informations demandées, puis « Commencer » ouvre le parcours d'inscription existant. Si une inscription est déjà enregistrée sur l'appareil, « Mon inscription » y mène directement.
- **Fiche stand** : monte à l'ouverture, redescend à la fermeture ; affiche l'exposant (s'il est renseigné) et le lieu (site et emplacement). Elle reste non modale pour que la carte reste utilisable ; Échap la ferme et le focus revient à l'élément d'origine. L'étiquette des zones ne change pas.

**Tracé d'exploration** (`components/RouteDecoration.tsx`, monté une fois dans la mise en page visiteur) : un chemin pointillé courbe dans chaque marge latérale (terre cuite à gauche, olive à droite), parcouru par trois points en 24 s (`--route-cycle`). Décor seulement (`aria-hidden`, `pointer-events: none`), sous le contenu, jamais sur le plan. Il n'est dessiné que dans les marges vides à côté de la colonne de contenu (au moins `--route-min-gutter`, soit à partir d'environ 1 140 px de large) : aucun texte ne passe dessus, donc aucun contraste de texte ne baisse (le texte secondaire, à 7,5:1 sur papier, tomberait à environ 6:1 sous un trait même très léger). Sur téléphone et tablette, il n'apparaît donc pas ; il est aussi masqué sous 360 px. Les points sont des éléments HTML déplacés par `transform` (une animation de transform sur un élément SVG recalcule la mise en page à chaque image dans Chrome) ; pause quand l'onglet est caché ; immobiles en mouvement réduit.

Mesures (même méthode, processeur ralenti ×4) : au repos, 0 calcul de mise en page en 3 s, aucune image au-delà de 33 ms ; ouverture d'un dialogue : une seule mise en page, une image lente (≈ 45 ms, montage du dialogue) ; fermeture sans image lente. Détail dans [`docs/screenshots/interactions-2/perf.json`](docs/screenshots/interactions-2/perf.json), captures avant/après dans [`docs/screenshots/interactions-2/`](docs/screenshots/interactions-2/).

---

## Architecture du monorepo

```
├── apps/
│   ├── web/                 # Frontend React 19 + Vite + PWA + Leaflet
│   └── api/                 # Backend Node.js / Express + validation Zod (/api/geo, /api/volunteers, /api/fairs)
├── packages/
│   └── shared/              # Schémas Zod et types TypeScript partagés (@fierelink/shared)
├── supabase/
│   ├── migrations/          # Schémas SQL (M3 plan/POI et M2 inscriptions bénévoles)
│   └── seed/                # Jeu de données de démonstration anonymisé (Festa di u Legnu)
└── docs/                    # Documentation API M3 et sources open data
```

---

## Prérequis

- **Node.js** `>= 22` et **npm** `>= 10`

---

## Installation

À la racine du dépôt :

```bash
npm ci
```

Un fichier `.env.example` est fourni à la racine. En local sans Supabase, l'application démarre directement avec les données de démo en mémoire (`Festa di u Legnu`).

```env
PORT=3000
```

### Mise en ligne (Render)

Le fichier `render.yaml` décrit un service Render unique (API + PWA en HTTPS, région Frankfurt, données Supabase). Pas à pas : [`docs/deploiement-render.md`](docs/deploiement-render.md). En production, `SEED_DEMO=0` suspend les comptes de démo et `VITE_DEMO_ACCOUNTS=0` retire leurs identifiants du site.

### Base de données Supabase (optionnelle)

Sans clés Supabase, tout reste en mémoire. Pour garder les données (comptes, sessions, formulaires artisans, inscriptions bénévoles, plan modifié par l'organisateur) :

1. Créer un projet sur [supabase.com](https://supabase.com) (région Europe).
2. Dans **SQL Editor**, coller et exécuter `supabase/migrations/20261211000000_prototype_api_store.sql`.
3. Dans **Project Settings → API**, copier l'URL du projet et la clé `service_role` dans le `.env` **à la racine** (jamais commité, jamais dans le front) :

```env
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=...
```

4. Relancer l'API : `GET /health` répond `{"ok":true,"storage":"supabase"}` (sinon `"memory"`).

Les tables ont la sécurité RLS activée sans aucune règle : seule l'API (clé `service_role`) y accède, jamais le navigateur. Au premier démarrage, l'API crée le compte admin (`ADMIN_EMAIL` / `ADMIN_PASSWORD`) et les comptes de démo ; `SEED_DEMO=0` désactive les comptes de démo. `STORAGE=memory` force la mémoire même avec des clés (c'est ce que font les tests e2e, pour ne jamais toucher la vraie base).

Plan de la foire : l'organisateur modifie, l'API enregistre (`/api/fairs/:foire/plan`), et chaque visiteur relit le plan à l'ouverture, au retour sur l'onglet et toutes les 30 s. Le navigateur garde une copie hors ligne ; les modifications faites sans réseau partent au retour de la connexion.

---

## Lancer le projet en local

Ouvrir **2 terminaux** à la racine du projet :

### Terminal 1 — API Express (`http://localhost:3000`)
```bash
npm run dev -w @fierelink/api
```

### Terminal 2 — Frontend Vite (`http://localhost:5173`)
```bash
npm run dev -w @fierelink/web
```

Accéder ensuite à :
- **Accueil public et plan des stands** http://localhost:5173/
- **Lien direct vers le plan** http://localhost:5173/#plan
- **Bureau organisateur** http://localhost:5173/#organiser
- **Seconde démonstration** http://localhost:5173/?demo=sagra
- **Formulaire d'inscription bénévole (démo) :** http://localhost:5173/join/festa-legnu-demo

---

## Notifications push pour les demandes artisan

1. Appliquer la migration `supabase/migrations/20261211010000_artisan_web_push.sql` avec les autres migrations. Les abonnements sont réservés au serveur. En mode mémoire, ils sont perdus au redémarrage.
2. Générer une paire VAPID stable avec `npm exec --workspace=@fierelink/api -- web-push generate-vapid-keys`. Renseigner `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` et `VAPID_SUBJECT` côté API. Utiliser une adresse de contact comme `mailto:admin@example.org` comme sujet. Garder la clé privée hors de Git et du frontend. Un changement de paire nécessite un nouvel abonnement sur les appareils.
3. Servir le frontend construit en **HTTPS**. Si un proxy termine TLS, configurer `TRUST_PROXY` conformément au déploiement pour que l’API reconnaisse l’origine HTTPS. Sur ordinateur, `npm run demo` sur `localhost` permet aussi de vérifier la PWA. L’adresse IP locale en HTTP ne permet pas l’activation du push.
4. Se connecter comme organisateur et ouvrir **Alertes**, puis **Activer les notifications**. Autoriser les notifications. Sur un autre navigateur ou appareil, créer un compte artisan avec une adresse de test. L’organisateur peut laisser la PWA en arrière-plan ou fermée pour vérifier la réception système.

Sur iOS et iPadOS compatibles (16.4 ou ultérieur), ajouter la PWA à l’écran d’accueil et l’ouvrir depuis son icône avant de demander l’autorisation. Les actions natives dépendent du navigateur et du système. Le corps de la notification ouvre toujours la demande. Les boutons natifs, quand ils sont affichés, ouvrent la confirmation dans FiereLink. En cas de session expirée, la connexion est demandée avant toute décision. Hors ligne, aucune décision n’est confirmée par l’interface.

La notification contient un libellé générique et l’identifiant de la demande. Seuls les abonnements des organisateurs actifs sont utilisés. L’envoi commence après l’enregistrement du compte et reste indépendant de la réponse HTTP. Une réponse 404 ou 410 du fournisseur retire l’abonnement. Un envoi interrompu par l’arrêt de l’API ou par une panne temporaire du fournisseur n’est pas rejoué. Les demandes restent consultables dans **Comptes artisans**. Après un changement d’abonnement, rouvrir **Alertes** permet de vérifier l’état ou de réactiver cet appareil.

`npm run check` vérifie les transitions et la diffusion avec un fournisseur simulé. `npm run e2e` vérifie le parcours organisateur et le service worker de la version construite. La réception avec une PWA fermée et les actions système doivent aussi être testées sur des appareils réels.

## Tests et vérifications

### Vérification TypeScript (tous les workspaces)
```bash
npm run typecheck
```

### Tests unitaires Node / Vitest (`@fierelink/api` et `@fierelink/web`)
```bash
npm test
```

### Build de production du frontend PWA
```bash
npm run build -w @fierelink/web
```

`npm run check` enchaîne le typage, les tests unitaires et le build. `npm run e2e` lance les scénarios avec Edge ou Chrome. Les captures sont enregistrées dans `.e2e-out/`.

---

## Endpoints API principaux

### Module Bénévoles (`/api/volunteers`)
| Méthode | Route | Description |
|---|---|---|
| `POST` | `/api/volunteers/register` | Valide et enregistre l'inscription d'un bénévole (majeur ≥ 18 ans, téléphone, disponibilités) |
| `GET` | `/api/volunteers/:fairId` | Liste les bénévoles inscrits de la foire — admin connecté |
| `GET` | `/api/volunteers/planning/:fairId` | Planning des postes — admin connecté |
| `POST` | `/api/volunteers/demo/reset` | Remet la démo à zéro — admin connecté |

### Comptes & artisans (`/api`)
| Méthode | Route | Description |
|---|---|---|
| `POST` | `/api/auth/login` | Connexion (admin, artisan) : pose le cookie de session |
| `POST` | `/api/auth/signup` | Création d'un compte artisan (en attente de validation) |
| `GET` / `POST` | `/api/auth/me`, `/api/auth/logout` | Compte connecté, déconnexion |
| `GET` / `PATCH` | `/api/admin/artisans`, `/api/admin/artisans/:id` | Liste des artisans, validation / suspension — admin |
| `GET` / `POST` | `/api/admin/forms` | Formulaires envoyés et réponses, création — admin |
| `GET` / `PUT` | `/api/artisan/forms`, `/api/artisan/forms/:id/response` | Formulaires reçus, réponse — artisan validé |

### Plan partagé de la foire (`/api/fairs`)
| Méthode | Route | Description |
|---|---|---|
| `GET` | `/api/fairs/:foire/plan` | Plan modifié (stands, zones, photo du plan, programme) — public ; `404` = plan de départ |
| `PUT` / `DELETE` | `/api/fairs/:foire/plan` | Enregistrement, remise à zéro — admin connecté |
| `POST` | `/api/fairs/:foire/visuals` | Visuel de communication : `{ format: "carre" \| "story", lang: "fr" \| "co" \| "en" \| "it", highlights?: [id…] (1 à 3), target?: "benevole" \| "public" }` → PNG (data URI) et légende — admin connecté, 10 par minute |
| `GET` | `/health` | État de l'API et stockage utilisé (`supabase` ou `memory`) |

### Module Géo (`/api/geo`)
Voir la documentation détaillée dans [`docs/api-m3.md`](docs/api-m3.md) et [`docs/datasets.md`](docs/datasets.md).
