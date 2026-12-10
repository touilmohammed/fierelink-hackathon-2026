# FiereLink

Application web de gestion et de consultation pour les foires rurales. Le bureau organisateur est conçu pour ordinateur, avec une PWA pour la consultation sur le terrain. Les démonstrations couvrent la **Festa di u Legnu è di a Furesta** à Vezzani et Padula, et la **Sagra dei Sapori di Barbagia** à Fonni.

---

## Fonctionnalités principales

### Espace organisateur
Le tableau de bord présente l’avancement de la foire. Le bureau ouvre directement les foires, le programme, les zones et stands, les postes, le planning et l’équipe. Les actions disponibles, les liens historiques et les limites sont décrits dans [la documentation de la refonte](docs/refonte-desktop.md).

### 1. Plan interactif, offre locale & météo (Module M3)
- **Plan multi-sites (Leaflet / OpenStreetMap)** : affichage des stands numérotés, zones fonctionnelles (accueil, buvette, concerts, parking, secours…) et filtrage par catégorie avec fiche détaillée.
- **Bonnes adresses autour de la foire** : agrégation et déduplication de points d'intérêt depuis OpenStreetMap (Overpass) et `data.corsica`, triés par distance.
- **Météo & informations pratiques** : prévisions ou repère climatique sur les dates de la foire, consignes de l'organisateur et interface multilingue (`FR`, `CO`, `EN`).
- **Mode PWA** : mise en cache des ressources et des tuiles consultées pour une consultation allégée sur le terrain.

### 2. Inscription des bénévoles & dispatch WhatsApp (Module M2)
Parcours rapide accessible via le bouton **Bénévole** en haut de l'écran ou directement sur `/join/:fairId` (ex. `/join/festa-legnu-demo`) :

- **Formulaire d'inscription rapide** : nom, prénom, âge (**18 ans minimum — bénévoles majeurs uniquement**), numéro de téléphone et sélection des créneaux de disponibilité.
- **Confirmation locale** : récapitulatif enregistré dans `localStorage` (`fierelink_volunteer_registration`).
- **Espace organisateur** : liste des bénévoles inscrits avec leurs disponibilités et boutons directs pour les appeler (`tel:`) ou les contacter sur **WhatsApp** afin de les ajouter au groupe de dispatch de la foire.

---

## Architecture du monorepo

```
├── apps/
│   ├── web/                 # Frontend React 19 + Vite + PWA + Leaflet
│   └── api/                 # Backend Node.js / Express + validation Zod (/api/geo, /api/volunteers)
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
- **Application visiteur (plan, programme, alentours, météo)** http://localhost:5173/
- **Bureau organisateur** http://localhost:5173/#organiser
- **Seconde démonstration** http://localhost:5173/?demo=sagra
- **Formulaire d'inscription bénévole (démo) :** http://localhost:5173/join/festa-legnu-demo

---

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
| `GET` | `/api/volunteers/:fairId` | Liste les bénévoles inscrits de la foire pour les organisateurs |

### Module Géo (`/api/geo`)
Voir la documentation détaillée dans [`docs/api-m3.md`](docs/api-m3.md) et [`docs/datasets.md`](docs/datasets.md).
