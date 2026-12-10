# FiereLink

Plateforme web mobile-first (**PWA**) dédiée à l'organisation et à la vie terrain des foires rurales (démonstration basée sur la **Festa di u Legnu è di a Furesta** à Vezzani et en forêt de Padula).

---

## Fonctionnalités principales

### 1. Plan interactif, offre locale & météo (Module M3)
- **Plan multi-sites (Leaflet / OpenStreetMap)** : affichage des stands numérotés, zones fonctionnelles (accueil, buvette, concerts, parking, secours…) et filtrage par catégorie avec fiche détaillée.
- **Bonnes adresses autour de la foire** : agrégation et déduplication de points d'intérêt depuis OpenStreetMap (Overpass) et `data.corsica`, triés par distance.
- **Météo & informations pratiques** : prévisions ou repère climatique sur les dates de la foire, consignes de l'organisateur et interface multilingue (`FR`, `CO`, `EN`).
- **Mode PWA** : mise en cache des ressources et des tuiles consultées pour une consultation allégée sur le terrain.

### 2. Parcours Bénévoles & Matching (Module M2)
Parcours rapide en **3 écrans** (< 90 s), accessible via le bouton **🤝 Bénévole** en haut de l'écran ou directement sur `/join/:fairId` (ex. `/join/festa-legnu-demo`) :

1. **Profil rapide** : nom, prénom, téléphone, âge (**18 ans minimum — bénévoles majeurs uniquement**), sélection tactile des compétences, créneaux de disponibilité et langues parlées.
2. **Recommandations Top 3 (Matching)** : classement des 3 meilleures missions compatibles sur **100 points** :
   - Filtre bloquant sur les créneaux disponibles et les places restantes ;
   - Compétence exacte (`+45 pts`) ;
   - Urgence du poste selon le taux de places vacantes (jusqu'à `+35 pts`) ;
   - Atout linguistique (`co` / `en` sur les postes au contact du public) ou centres d'intérêt (`+20 pts`) ;
   - Explication générée en français naturel pour chaque mission proposée.
3. **Pass Bénévole hors-ligne** : acceptation en un geste, décrémentation des places disponibles, affichage des consignes terrain, aperçu du plan M3 + lien d'itinéraire GPS, et sauvegarde automatique dans `localStorage` (`fierelink_volunteer_pass`) pour rester consultable sans réseau.

> **Côté organisateur :** la section Équipe liste les inscrits (nom, téléphone, disponibilités, mission acceptée) avec un bouton **Appeler** et un bouton **WhatsApp** pour les ajouter au groupe de dispatch. Le téléphone n'apparaît ni dans le planning ni dans le service de matching.

> **Résilience du matching :** L'API Node/Express interroge le microservice Python FastAPI (`services/matching/`). En cas d'indisponibilité ou de délai supérieur à 2 s, elle bascule automatiquement sur un calcul de fallback TypeScript appliquant exactement les mêmes règles de scoring.

---

## Architecture du monorepo

```
├── apps/
│   ├── web/                 # Frontend React 19 + Vite + PWA + Leaflet
│   └── api/                 # Backend Node.js / Express + validation Zod (/api/geo, /api/volunteers)
├── packages/
│   └── shared/              # Schémas Zod et types TypeScript partagés (@fierelink/shared)
├── services/
│   └── matching/            # Microservice Python FastAPI de matching bénévoles + tests pytest
├── supabase/
│   ├── migrations/          # Schémas SQL (M3 plan/POI et M2 bénévoles/affectations)
│   └── seed/                # Jeux de données de démonstration anonymisés
└── docs/                    # Documentation API M3 et sources open data
```

---

## Prérequis

- **Node.js** `>= 22` et **npm** `>= 10`
- **Python** `>= 3.11` et `pip` (pour le microservice de matching)

---

## Installation

### 1. Dépendances Node.js (workspaces)
À la racine du dépôt :

```bash
npm ci
```

### 2. Dépendances Python (microservice de matching)

```bash
python -m venv services/matching/.venv
```

**Windows (PowerShell) :**
```powershell
services/matching/.venv/Scripts/pip install -r services/matching/requirements.txt
```

**Linux / macOS :**
```bash
services/matching/.venv/bin/pip install -r services/matching/requirements.txt
```

### 3. Configuration (optionnel en mode démo)
Un fichier `.env.example` est fourni à la racine. En local sans Supabase, l'application démarre directement avec les données de démo en mémoire (`Festa di u Legnu`).

```env
PORT=3000
MATCHING_SERVICE_URL=http://localhost:8000
```

---

## Lancer le projet en local

Ouvrir **3 terminaux** (ou 2 si vous utilisez uniquement le fallback TypeScript sans le service Python) :

### Terminal 1 — Microservice Python de matching (`http://localhost:8000`)
**Windows (PowerShell) :**
```powershell
cd services/matching
.\.venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000
```
**Linux / macOS :**
```bash
cd services/matching
./.venv/bin/uvicorn main:app --reload --port 8000
```

### Terminal 2 — API Express (`http://localhost:3000`)
```bash
npm run dev -w @fierelink/api
```

### Terminal 3 — Frontend Vite (`http://localhost:5173`)
```bash
npm run dev -w @fierelink/web
```

Accéder ensuite à :
- **Application visiteur (plan, autour, météo) :** http://localhost:5173/
- **Parcours bénévole (démo) :** http://localhost:5173/join/festa-legnu-demo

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

### Tests unitaires Python (`pytest`)
**Windows (PowerShell) :**
```powershell
cd services/matching
.\.venv\Scripts\pytest -v
```
**Linux / macOS :**
```bash
cd services/matching
./.venv/bin/pytest -v
```

### Build de production du frontend PWA
```bash
npm run build -w @fierelink/web
```

---

## Endpoints API principaux

### Module Bénévoles (`/api/volunteers`)
| Méthode | Route | Description |
|---|---|---|
| `POST` | `/api/volunteers/register-and-match` | Valide le profil bénévole (majeur ≥ 18 ans) et renvoie le Top 3 des missions |
| `POST` | `/api/volunteers/accept` | Enregistre l'affectation, décrémente les places et retourne le Pass Bénévole |
| `GET` | `/api/volunteers/pass/:accessToken` | Recharge le profil et la mission acceptée via le jeton unique |
| `GET` | `/api/volunteers/shifts/:fairId` | Liste les créneaux ouverts de la foire |
| `GET` | `/api/volunteers/planning/:fairId` | Planning par poste (prénoms seulement) — PIN organisateur |
| `GET` | `/api/volunteers/:fairId` | Inscrits avec téléphone et mission acceptée, pour les appeler ou les ajouter au groupe WhatsApp — PIN organisateur |
| `POST` | `/api/volunteers/demo/reset` | Remet la démo à zéro — PIN organisateur |

### Module Géo (`/api/geo`)
Voir la documentation détaillée dans [`docs/api-m3.md`](docs/api-m3.md) et [`docs/datasets.md`](docs/datasets.md).
