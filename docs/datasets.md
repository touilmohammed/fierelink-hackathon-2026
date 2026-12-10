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

## À faire
- [ ] data.corsica : identifiants des jeux (foires et marchés, hébergements, restauration, fréquentation touristique), API `https://www.data.corsica/api/explore/v2.1/catalog/datasets/{id}/records`
- [ ] DATAtourisme : compte et flux JSON filtré sur la Corse, puis script d'import vers la table `poi`
- [ ] Choix final de la foire de démo
