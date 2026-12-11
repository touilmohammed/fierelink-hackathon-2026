# FiereLink

Application web de gestion et de consultation pour les foires rurales, utilisable sur ordinateur et sur téléphone. La foire de démonstration est la **Festa di u Legnu è di a Furesta**, sur les deux sites corses de Vezzani et de la forêt de Padula.

---

## Fonctionnalités principales

### Espace organisateur

- Le **tableau de bord** affiche les stands, les rendez-vous, les inscrits, les places de bénévoles pourvues et les alertes du site sélectionné.
- Dans **Mes foires → Nouvelle foire**, l'organisateur saisit un nom, des dates et un lieu, avec une description facultative. La foire s'ouvre sur un tableau de bord avec un site principal, un plan et un programme vides. **Mes foires** permet de rouvrir la Festa ou une foire créée.
- Dans **Zones et stands** et **Programme**, il peut placer des stands et zones, superposer une photo du plan papier alignée sur trois coins, et situer les rendez-vous sur la carte.
- Le **Planning des bénévoles** affiche les places prévues, pourvues et à pourvoir par site et par créneau, avec des barres de progression et un filtre pour les postes incomplets. **Équipe et communication** regroupe le registre, le QR code d'inscription et les messages modifiables. Les exports comprennent les listes de stands et le planning en CSV, des supports A4 à imprimer et le programme au format `.ics`.
- **Statistiques**, après **Artisans**, présente le bilan par site et les besoins matériels. Le classeur Excel (`.xlsx`) regroupe la synthèse, le listing des stands par site, le programme, les bénévoles, l'annuaire et les réponses aux formulaires artisans. Il contient un onglet à compléter pour le suivi du livret et, sur demande, un exemple de sponsoring fictif dans un onglet distinct.

Sur téléphone, toucher le logo **FiereLink** pour ouvrir le menu complet. La barre du bas donne accès au tableau de bord, aux bénévoles et aux **Visuels**. [Guide des écrans organisateur](docs/refonte-desktop.md)

La foire ouverte est mémorisée dans le navigateur. Sur un nouvel appareil, l'accueil ouvre la Festa. Pour une foire créée, le lien d'inscription bénévole s'ouvre lorsque cette foire a déjà été sélectionnée sur l'appareil.

### 1. Plan interactif, programme et météo (module M3)

- Le **plan multi-sites** utilise Leaflet et OpenStreetMap. Les visiteurs peuvent rechercher un stand sur les deux sites, filtrer par catégorie et ouvrir la fiche d'un stand.
- Le **programme** permet d'afficher le lieu d'un rendez-vous sur le plan et d'exporter un rendez-vous ou le programme entier au format `.ics`.
- Le filtre **Autour** affiche les points d'intérêt d'OpenStreetMap et de `data.corsica`. L'onglet **Infos** présente la météo d'Open-Meteo, sous forme de prévisions ou de repères historiques selon la date, ainsi que les consignes de la foire.
- L'interface est disponible en français, corse, anglais et italien. La **PWA** conserve les ressources de l'application et met en cache les tuiles de carte et les données géographiques déjà consultées.

### 2. Inscription et contact des bénévoles (module M2)

Le formulaire s'ouvre depuis **Bénévole** dans l'en-tête sur ordinateur, depuis **Plus** dans la vue publique sur téléphone, ou depuis le lien ou le QR code d'inscription de la Festa (`/join/festa-legnu-demo`).

- Le bénévole renseigne ses nom, prénom, âge (18 ans minimum), numéro de téléphone et disponibilités. L'envoi nécessite une connexion.
- Après l'envoi, **Mon inscription** permet de revoir le récapitulatif sur le même appareil.
- L'organisateur retrouve l'inscription et les disponibilités dans son registre. Il peut appeler le bénévole ou ouvrir une conversation individuelle sur WhatsApp. Le planning présente les besoins et les places prévues par poste. L'organisateur coordonne les affectations à partir du registre et du planning.

### 3. Niveaux d'accès & espace pro
| Niveau | Compte | Ce qu'il fait |
|---|---|---|
| **Public** | aucun | plan, programme, points d'intérêt sur la carte, météo |
| **Bénévole** | aucun | s'inscrit sur `/join/:fairId` |
| **Artisan** | e-mail et mot de passe, compte créé par l'artisan puis validé par l'admin | consulte les formulaires qui lui sont destinés et y répond |
| **Admin / organisateur** | e-mail et mot de passe | crée des foires, gère le plan et le programme, consulte le registre et le planning, valide les artisans et suit leurs réponses |

Ouvrir **Espace pro** depuis l'en-tête sur ordinateur ou l'onglet public **Plus** sur téléphone. Le lien direct est `/#pro`. Les comptes de démo sont `admin@fierelink.demo` / `FiereLink2027` et `artisan@fierelink.demo` / `Artisan2027`. Pour le compte admin de production, définir `ADMIN_EMAIL` et `ADMIN_PASSWORD`.

Dans **Artisans**, **Créer et envoyer** enregistre le formulaire dans l'espace des destinataires, puis le serveur envoie les invitations individuelles via Gmail API avec OAuth si le service et l'URL publique sont configurés. En cas d'échec, l'organisateur peut ouvrir sa messagerie pour envoyer le lien aux destinataires concernés. Le formulaire reste disponible dans l'espace artisan. [Configuration Gmail sur Render](docs/deploiement-render.md)

L'API hache les mots de passe avec scrypt et un sel aléatoire. La session utilise un cookie `HttpOnly` et `SameSite=Strict`. La connexion est limitée à 10 essais par IP et par période de 10 minutes. La suspension d'un compte ferme ses sessions.

### 4. Générateur de visuels

L'écran organisateur **Visuels de la foire** (`/#organiser/communiquer`) génère un visuel et une légende pour la Festa di u Legnu.

- **Réglages** : format carré 1080 × 1080 ou story 1080 × 1920, langue (français, corse, anglais, italien), cible du QR code (inscription bénévole ou page publique), 1 à 3 temps forts du programme (par défaut : les 3 premiers rendez-vous).
- **Visuel** : PNG dessiné côté serveur, aux couleurs du projet (papier, encre, terre cuite, olive, bandeau châtaigne), polices Bitter et Atkinson Hyperlegible, logo actuel, nom, dates, lieux, temps forts (heure et lieu) et QR code.
- **Légende** : 2 à 4 phrases rédigées par une IA, modifiables, suivies du lien. Fournisseurs essayés dans l'ordre : **Mistral** (`MISTRAL_API_KEY`, modèle `mistral-small-latest` ou `MISTRAL_MODEL`), puis **Claude** en option (`ANTHROPIC_API_KEY`). Sans clé, ou si tous échouent, une légende de repli (modèle fixe, sans IA) est proposée et l'écran le signale. La réponse indique la source (`captionSource` : `mistral`, `claude` ou `repli`).
- **Actions** : « Télécharger l'image », « Copier la légende », « Partager » (feuille de partage du téléphone avec l'image ; sinon téléchargement).
- **Corse** : la réponse porte `relecture_humaine_requise: true` ; l'écran affiche « À relire avant de publier » et bloque les trois actions tant que « J'ai relu » n'est pas coché.

```
Écran « Visuels de la foire »  ──POST /api/fairs/festa/visuals──▶  API (admin, 10/min par compte, Zod strict)
                                                              ├─ données : jeu de démo + programme enregistré (fair_plans)
                                                              ├─ image  : Satori (arbre d'éléments) → SVG → resvg → PNG
                                                              │           polices TTF et logo lus sur le disque, QR code local
                                                              └─ légende : Mistral (mistral-small-latest)
                                                                           └─ sinon Claude en option (claude-opus-5-5, effort low)
                                                                              └─ sinon modèle fixe (pas de clé, échec, refus)
◀── { image (PNG data URI), caption, captionSource, relecture_humaine_requise, link, timings }
```

**Rendu.** Satori compose le SVG à partir d'un arbre d'éléments et resvg le convertit en PNG. Le déploiement utilise le binaire de resvg installé par npm.

**Validation.** Les clés Mistral et Claude sont configurées côté serveur. L'API vérifie le rôle admin, valide les paramètres avec Zod et limite la longueur des textes transmis. Le modèle reçoit le nom, les dates, les lieux et les temps forts de la foire. L'API retire certains caractères de contrôle et vérifie la longueur et l'absence de lien avant d'utiliser la légende.

**Mesures de développement.** Sous Windows avec Node 24 et la légende de repli, le script `npx tsx scripts/measure-visuals.ts` dans `apps/api` a mesuré environ 60 ms par requête pour un carré, 90 ms pour une story et 160 ms au premier appel avec le chargement des polices. La génération de la légende par IA s'exécute en parallèle du rendu et dépend du temps de réponse du fournisseur.

Captures et exemples : [`docs/screenshots/generateur-visuels/`](docs/screenshots/generateur-visuels/) (`exemple-carre.png`, `exemple-story.png`, écran avant/après en 375 et 1280 px).

### 5. Interactions et animations

Les écrans visiteur (Plan, Programme, Infos et Plus) utilisent des transitions courtes en CSS et SVG.

- **Boussole du logo** : un clic, Entrée ou Espace sur le logo lui fait faire un tour (600 ms) et ramène toujours au plan. Le bouton est nommé (« FiereLink, … : revenir au plan »).
- **Petite boussole** (48 px, papier sur châtaigne) dans le bandeau de titre de Programme, Infos et Plan (sur ordinateur ; le bandeau du plan est masqué sur téléphone pour laisser la place à la carte). C'est un bouton : un tour par clic, jamais posé sur la carte.
- **Onglets** : le soulignement glisse vers l'onglet choisi (transform seulement).
- **Boutons encadrés** : au survol (souris), l'ombre décalée se rapproche ; à l'appui, le bouton s'enfonce de 2 px et l'ombre disparaît. Pas d'effet de soulèvement.
- **Filtres** (légende de la carte, jours du programme) : fond et couleur en transition.
- **Repères de stand** : agrandis à 110 % au survol, sur l'élément intérieur (le placement Leaflet n'est pas touché).
- **Changement d'écran** : fondu de 150 ms ; la page « Plus » monte de 8 px.

**Règles.** Les durées et la courbe utilisent les variables `--motion-fast`, `--motion-base`, `--motion-screen`, `--motion-spin` et `--motion-ease`. Les animations déclenchées par une interaction sont ponctuelles. La boussole réutilise le composant `Compass` et le crochet `useSpin`.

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
│   └── api/                 # API Node.js / Express, validation Zod, auth et intégrations
├── packages/
│   └── shared/              # Schémas Zod et types TypeScript partagés (@fierelink/shared)
├── supabase/
│   ├── migrations/          # Stockage de l'API et registre des foires créées
│   └── seed/                # Jeu de données de démonstration anonymisé (Festa di u Legnu)
└── docs/                    # Documentation API M3 et sources open data
```

---

## Prérequis

- **Node.js 22.12 ou ultérieur dans la branche 22**, ou **Node.js 24**, et **npm 10 ou ultérieur**.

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

Supabase conserve les comptes, les sessions, les formulaires et leurs réponses, les inscriptions, les foires créées et les plans modifiés. Le mode mémoire repart des données de démonstration au redémarrage de l'API.

1. Créer un projet sur [supabase.com](https://supabase.com) (région Europe).
2. Dans **SQL Editor**, exécuter ces deux migrations dans l'ordre. Sur une installation existante qui utilise déjà la première, appliquer la seconde.
   1. [`20261211000000_prototype_api_store.sql`](supabase/migrations/20261211000000_prototype_api_store.sql)
   2. [`20261211180000_app_fairs.sql`](supabase/migrations/20261211180000_app_fairs.sql)
3. Dans **Project Settings → API**, copier l'URL du projet et la clé `service_role` dans le fichier `.env` **à la racine du dépôt**.

```env
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=...
```

4. Relancer l'API. `GET /health` indique le mode de stockage choisi (`"supabase"` ou `"memory"`). Vérifier que `GET /api/fairs` répond avec le statut 200 et le registre des foires (`{"fairs":[]}` sur une base neuve).

Les tables utilisent RLS et l'API y accède avec la clé `service_role`. Garder cette clé dans l'environnement du serveur. Au premier démarrage, l'API crée le compte admin si `ADMIN_EMAIL` et `ADMIN_PASSWORD` sont renseignés. `SEED_DEMO=0` désactive les comptes de démo. Les tests de bout en bout utilisent `STORAGE=memory` pour forcer le mode mémoire.

Pour la foire ouverte, l'API enregistre le plan et le programme sur `/api/fairs/:foire/plan`. Le navigateur relit les données à l'ouverture, au retour sur l'onglet et toutes les 30 secondes tant que la page est visible. Il garde une copie hors ligne et réessaie les envois en attente au retour de la connexion.

---

## Lancer le projet en local

Pour la démo, exécuter à la racine du projet.

```bash
npm run demo
```

Cette commande construit le front et lance l'application et l'API sur [http://localhost:3000](http://localhost:3000) par défaut. `STORAGE=memory` permet d'utiliser des données temporaires.

Pour le développement avec rechargement, ouvrir **deux terminaux** à la racine du projet.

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
- **Formulaire d'inscription bénévole (démo) :** http://localhost:5173/join/festa-legnu-demo

---

## Tests et vérifications

### Vérification TypeScript (tous les workspaces)
```bash
npm run typecheck
```

### Tests Vitest (`@fierelink/api` et `@fierelink/web`)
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
| `GET` | `/api/volunteers/shifts/:fairId` | Liste publique des créneaux configurés pour la foire |
| `GET` | `/api/volunteers/:fairId` | Liste les bénévoles inscrits de la foire — admin connecté |
| `GET` | `/api/volunteers/planning/:fairId` | Planning des postes — admin connecté |
| `POST` | `/api/volunteers/demo/reset` | Réinitialise les données bénévoles de démo — admin connecté |

### Comptes & artisans (`/api`)
| Méthode | Route | Description |
|---|---|---|
| `POST` | `/api/auth/login` | Connexion (admin, artisan) : pose le cookie de session |
| `POST` | `/api/auth/signup` | Création d'un compte artisan (en attente de validation) |
| `GET` / `POST` | `/api/auth/me`, `/api/auth/logout` | Compte connecté, déconnexion |
| `GET` / `PATCH` | `/api/admin/artisans`, `/api/admin/artisans/:id` | Liste des artisans, validation / suspension — admin |
| `GET` / `POST` | `/api/admin/forms` | Formulaires envoyés et réponses, création — admin |
| `GET` / `PUT` | `/api/artisan/forms`, `/api/artisan/forms/:id/response` | Formulaires reçus, réponse — artisan validé |

### Foires et plans partagés (`/api/fairs`)
| Méthode | Route | Description |
|---|---|---|
| `GET` | `/api/fairs` | Liste publique des foires créées par les organisateurs. La Festa de démonstration est chargée à part. |
| `POST` | `/api/fairs` | Crée une foire à partir d'un nom, de dates, d'un lieu et d'une description facultative (admin connecté) |
| `GET` | `/api/fairs/:foire/plan` | Plan et programme enregistrés (public). `404 no_plan` signifie que la foire connue utilise son plan de départ. |
| `PUT` / `DELETE` | `/api/fairs/:foire/plan` | Enregistrement, remise à zéro — admin connecté |
| `POST` | `/api/fairs/festa/visuals` | Génère un PNG et une légende pour la Festa. Le corps accepte `format` (`carre` ou `story`), `lang` (`fr`, `co`, `en`, `it`), `highlights` (1 à 3 identifiants, facultatif) et `target` (`benevole` ou `public`, facultatif). Admin connecté, 10 requêtes par minute et par compte. |
| `GET` | `/health` | État de l'API et stockage utilisé (`supabase` ou `memory`) |

### Module Géo (`/api/geo`)
Voir la documentation détaillée dans [`docs/api-m3.md`](docs/api-m3.md) et [`docs/datasets.md`](docs/datasets.md).
