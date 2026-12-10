# Sources open data (bloc C) : relevé du jour 1

## OpenStreetMap (Overpass) : relevé du 10/12/2026

| Foire | Rayon | POI | Détail | Critère ≥ 15 |
|---|---|---|---|---|
| Bocognano | 5 km | 11 | restauration 6, activité 3, hébergement 1, producteur 1 | KO |
| Bocognano | 10 km | 41 | hébergement 21, restauration 11, activité 9 | OK |
| Venaco | 5 km | 21 | hébergement 9, restauration 6, activité 6 | OK |
| Porto-Vecchio | n/a | n/a | instances Overpass saturées, à relancer | n/a |

Constats :
- Le rayon par défaut passe à 8 km : les villages de montagne ont peu de POI dans les 5 km.
- `overpass-api.de` renvoie souvent 502 ou timeout, et certains miroirs répondent en HTML d'erreur. D'où le repli sur plusieurs instances (`OVERPASS_URLS`), le cache, et un jeu de démo figé (`seed:demo`, à faire au jour 3).
- Relancer : `npm run check:poi -w @fierelink/api`

## data.corsica

**La plateforme a changé.** data.corsica tourne maintenant sous Data Fair (Koumoul) et non plus sous Opendatasoft. L'ancienne API `explore/v2.1` renvoie « couche de compatibilité… ne supporte pas cette requête ».

- Catalogue : `https://data.corsica/data-fair/api/v1/datasets?q=...`
- Lignes : `https://data.corsica/data-fair/api/v1/datasets/{id}/lines`
- Filtres utiles :
  - `geo_distance=lng,lat,distance` (rayon en mètres)
  - `qs=champ:"valeur"`
  - `{champ}_gte=...`
  - `sort`, `select`, `size`

| Usage | Jeu | Identifiant | Lignes | Licence |
|---|---|---|---|---|
| POI hébergement (géolocalisés, tél., site) | Hébergements collectifs classés | `ghtwns803tm5tleerlhqnwdx` | 411 | Licence Ouverte 2.0 |
| Événements autour de la foire | Public events - OpenAgenda - Corse | `vbaa25h7sfs56fvx4xvr6z8w` | 2 466 | Licence Ouverte |
| Estimation de la fréquentation | Capacité des communes en hébergement touristique (hôtels et campings 2015) | `qhxgomn6in90ikrjlii4z6ol` | 360 (toutes les communes) | Licence Ouverte 2.0 |
| Noms des communes en corse (i18n, affichage) | Noms des communes de Corse en corse et en français | `t3-solfdok9x84aomim45ce6` | 360 | Licence Ouverte 2.0 |
| Pistes non exploitées | POI touristiques 2A/2B (`3c2d52zb8b5brd3pt-7el2cu`, 22) ; AOC/AOP par commune (`yrpf-rqvt4q1g0ncn13-ow43`) ; Panorama des festivals (`k38j6y40xybggvm5cosddyq1`) ; Contours des communes (`959b00bodx64p7qtdv-lo8up`) | | | |

Constats :
- **Agenda :** l'export date de juillet 2026, avec seulement 2 événements après octobre 2026. C'est utile pour une foire au printemps ou en été, mais maigre pour des dates lointaines. Il contient des foires (« Foire artisanale de Ciamannacce », « Festa di u legnu » à Vezzani).
- **Capacité d'hébergement :** la base 2015 couvre toutes les communes. Les bases 2024 (`8vy4klprcq-5xl9yqfecof9g`, `aqaf30bnqkbc6umqck45bfqq`) ne listent que les communes qui ont des établissements.
- **Indice touristique :** lits = 2 × chambres d'hôtel + 3 × emplacements de camping de passage + 60 × (villages vacances + résidences). Ce total est multiplié par un taux d'occupation mensuel (`MONTHLY_OCCUPANCY`). C'est une hypothèse indicative, l'organisateur ajuste.

| Commune | Lits touristiques | Touristes potentiels en août |
|---|---|---|
| Bocognano (Bucugnà) | 34 | n/a (3 en décembre) |
| Venaco (Venacu) | 171 | 162 |
| Porto-Vecchio (Portivechju) | 14 038 | 13 336 |

## POI fusionnés via `/api/geo/poi` (OSM et data.corsica)

| Foire | Rayon | Total | OSM | data.corsica |
|---|---|---|---|---|
| Bocognano | 10 km | 47 | 45 | 2 |
| Porto-Vecchio | 5 km | 224 | 185 | 39 |
| Venaco | 8 km | 2 | n/a | 2 |

À Venaco, Overpass était indisponible : l'API a servi data.corsica seul au lieu de renvoyer une erreur.

## Foire de démo : Festa di u Legnu è di a Furesta (Vezzani, 10 et 11 juillet 2027)

| Mesure | Résultat |
|---|---|
| POI à 8 km de Vezzani | 33 (OSM 32, data.corsica 1) ; 86 à 12 km |
| Indice touristique à 15 km en juillet | 634 lits, soit environ 539 touristes potentiels. Vezzani seul ne compte aucun lit : d'où le calcul sur un rayon. Le jeu des noms de communes liste aussi des hameaux sous le code INSEE de leur commune (Tattone et Vivario, 2B354) : on agrège par code INSEE pour ne pas compter les lits deux fois (797 avant correction). |
| Agenda | L'édition 2023 de la foire figure dans OpenAgenda (data.corsica) |
| Site de Padula | Coordonnées approximatives (vers la Funtana di Padula, D343). À confirmer avec l'organisatrice. |

## À faire
- [ ] DATAtourisme : compte et flux JSON filtré sur la Corse, puis script d'import vers la table `poi`
- [ ] Valider avec l'équipe la foire de démo : Festa di u Legnu (Vezzani et Padula), dont l'organisatrice est coach foires
