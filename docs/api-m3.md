# API du module M3 (carte, offre locale, météo)

Responsable : personne C. Types partagés dans `packages/shared/src/geo.ts`.

## Routes disponibles (sans état)

| Méthode | Route | Paramètres | Réponse |
|---|---|---|---|
| GET | `/api/geo/poi` | `lat`, `lng` (partout ; data.corsica seulement en Corse), `radius` (500 à 20000 m, défaut 8000) | `Poi[]` OSM et data.corsica dédupliqués, triés par distance. Une source en panne n'empêche pas les autres de répondre. |
| GET | `/api/geo/events` | `lat`, `lng`, `radius` (défaut 15 km), `from` (défaut aujourd'hui) | `LocalEvent[]` (OpenAgenda via data.corsica) |
| GET | `/api/geo/tourist-index` | `lat`, `lng`, `radius` (défaut 15 km), `month` (1 à 12) | `TouristIndex` : lits et touristes potentiels cumulés sur toutes les communes du rayon, avec leur nom corse (Corse seulement, sinon 404) |
| GET | `/api/geo/access` | `lat`, `lng` | `AccessPoint[]` : les 3 plus proches par type (parking, arrêt de bus, gare, toilettes, défibrillateur, fontaine, pharmacie, carburant), chacun dans son rayon (`ACCESS_RADIUS_M`) |
| GET | `/api/geo/geocode` | `q` (3 à 200 caractères) | `GeocodeResult[]` : BAN si le score est d'au moins 0,7, sinon Nominatim, valable dans le monde entier |
| GET | `/api/geo/weather` | `lat`, `lng`, `start`, `end` (YYYY-MM-DD) | `FairWeather` (`forecast` ≤ 15 j, sinon `climate`) ; chaque jour inclut `windGustMax` (km/h) et `humidityMin` (%) pour les alertes organisateur |

Erreurs : `400 invalid_input` (zod), `502 upstream_unavailable` (API externe en panne).

Instantané de démo (`apps/api/data/demo-snapshot.json`) : pour les données stables (`/poi`, `/access`, `/tourist-index`), il est servi **tout de suite** et rafraîchi en arrière-plan (Overpass peut mettre plus de 20 s). Pour la météo et l'agenda, il ne sert qu'en cas de panne.

## Ouverture à d'autres contextes

Le cahier des charges demande un outil paramétrable (taille, durée, thématique, langue), réutilisable hors de Corse.

- **Aucune limite géographique dans l'API.** Les sources régionales (data.corsica) ne s'activent que si le point est en Corse (`isInCorsica`).
- **Modèles de foire** dans `packages/shared/src/templates.ts` :
  - `foire-rurale-corse` (par défaut), construit à partir des codes d'activité réels d'une foire FFRAAC ;
  - `marche-de-noel` ;
  - `sagra` ;
  - `county-fair`.

  Un modèle fixe les catégories de stands (libellés fr, en et co, couleurs, icônes), les zones utiles et le rayon de recherche de l'offre locale.
- **À la création d'une foire**, l'application charge les catégories du modèle par défaut `foire-rurale-corse`. Le formulaire enregistre le nom, les dates, le lieu et la description dans le registre `app_fairs` lorsque Supabase est configuré. Le [README décrit les routes utilisées par l'application](../README.md#foires-et-plans-partagés-apifairs).

## Données de démo

`supabase/seed/demo-festa-legnu.json` contient la Festa di u Legnu è di a Furesta sur deux sites (Vezzani et la forêt de Padula), avec 39 stands et 10 zones. Le jeu est anonymisé : on garde les types d'activité, les emplacements, les mètres linéaires, l'électricité, les barnums et les démonstrations, mais aucun nom d'exposant ni contact. Le test `seed.test.ts` vérifie sa cohérence et l'absence de données personnelles.

## Routes envisagées dans la conception du module M3

L'API actuelle partage le plan et le programme via `/api/fairs/:foire/plan`. Le tableau ci-dessous présente les routes détaillées envisagées pour le module.

| Méthode | Route | Rôle |
|---|---|---|
| GET | `/api/fairs/:id/map` | `FairMap` : sites, catégories, stands, zones, calques de plan papier |
| POST/PATCH/DELETE | `/api/fairs/:id/sites`, `/api/sites/:id` | Organisateur (`FairSiteInputSchema`) |
| POST/DELETE | `/api/fairs/:id/overlays` | Photo du plan papier (bucket `plans`) calée par 3 coins (`PlanOverlayInputSchema`) |
| POST/PATCH/DELETE | `/api/fairs/:id/stands`, `/api/stands/:id` | Organisateur (corps validé par `StandInputSchema`) |
| POST/PATCH/DELETE | `/api/fairs/:id/zones`, `/api/zones/:id` | Organisateur (`ZoneInputSchema`) |
| GET | `/api/fairs/:id/poi` | OSM et table `poi` (DATAtourisme, data.corsica, saisie) fusionnés |
| GET | `/api/fairs/:id/weather` | Météo aux dates de la foire |
| GET | `/api/fairs/:id/tourist-index` | Indice touristique au mois de la foire, à afficher dans l'assistant de A |

## Cache
| Donnée | TTL |
|---|---|
| POI OSM | 24 h |
| Géocodage | 7 jours |
| Météo | 1 h |

L'API utilise un cache en mémoire et l'instantané de la Festa décrit plus haut.
