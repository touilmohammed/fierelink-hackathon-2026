# API du module M3 (carte, offre locale, météo)

Responsable : personne C. Types partagés dans `packages/shared/src/geo.ts`.

## Routes disponibles (sans état)

| Méthode | Route | Paramètres | Réponse |
|---|---|---|---|
| GET | `/api/geo/poi` | `lat`, `lng` (Corse), `radius` (500 à 20000 m, défaut 8000) | `Poi[]` OSM et data.corsica dédupliqués, triés par distance. Une source en panne n'empêche pas les autres de répondre. |
| GET | `/api/geo/events` | `lat`, `lng`, `radius` (défaut 15 km), `from` (défaut aujourd'hui) | `LocalEvent[]` (OpenAgenda via data.corsica) |
| GET | `/api/geo/tourist-index` | `insee` (ex. `2A040`), `month` (1 à 12) | `TouristIndex` : lits touristiques, touristes potentiels, nom corse |
| GET | `/api/geo/geocode` | `q` (3 à 200 caractères) | `GeocodeResult[]` (BAN, repli Nominatim) |
| GET | `/api/geo/weather` | `lat`, `lng`, `start`, `end` (YYYY-MM-DD) | `FairWeather` (`forecast` ≤ 15 j, sinon `climate`) |

Erreurs : `400 invalid_input` (zod), `502 upstream_unavailable` (API externe en panne).

## Routes prévues (après la table `fairs` du bloc A)

| Méthode | Route | Rôle |
|---|---|---|
| GET | `/api/fairs/:id/map` | `FairMap` : centre, stands, zones |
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

Le cache est en mémoire pour l'instant. La table `api_cache` prendra le relais en production.
