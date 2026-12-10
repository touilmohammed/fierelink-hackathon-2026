# Démo du bloc M3 (carte et offre locale)

## Lancer

Deux terminaux :

```
npm run dev -w @fierelink/api
npm run dev -w @fierelink/web
```

Puis ouvrir http://localhost:5173.

| Lien | Écran |
|---|---|
| `/#plan` | Plan visiteur |
| `/#autour` | Bonnes adresses |
| `/#meteo` | Météo et infos pratiques |
| `/#organiser` | Mode organisateur |

## Scénario A : l'organisatrice prépare le plan (mode simplifié)

1. Cliquer sur **🔧 Organiser**. Le résumé affiche ce qu'elle suit aujourd'hui dans ses tableurs : stands, électricité, barnums à prêter, mètres linéaires.
2. **Plan papier** : prendre en photo le plan papier, puis faire glisser les 3 coins pour le poser sur la carte.
3. **Ajouter un stand** :
   - choisir le type (gros boutons) ;
   - toucher la carte, puis valider avec « C'est le bon endroit » ;
   - saisir le nom et le numéro du plan papier ;
   - remplir les détails si besoin (mètres, électricité, barnum) ;
   - enregistrer.

   Le résumé se met à jour.
4. Toucher un stand pour le **Modifier**, le **Déplacer** ou le **Supprimer** (avec confirmation). On peut aussi le faire glisser.
5. **Ajouter une zone** : choisir le type (parking, secours…), toucher la carte, puis choisir la taille.
6. **Sécurité, accès et météo** : sur le site de Padula, la liste affiche « 3 à vérifier » (pas de poste de secours, pas de défibrillateur recensé à moins de 6 km, pas de toilettes). Toucher **Ajouter** à côté de « poste de secours », placer la zone : le compteur passe à 2. Les équipements viennent d'OSM (route `/api/geo/access`).
   La même liste reprend la météo : rafales (barnums), chaleur, pluie et, pour un site en forêt l'été, le rappel « risque incendie » ; l'alerte devient rouge si chaleur, air sec et vent se cumulent. Tant que la foire est à plus de 15 jours, ce sont des repères de l'an dernier, signalés comme tels et jamais en rouge.
7. **Exporter (Excel)** : télécharge la liste des stands du site (`stands-vezzani-village.csv`), triée par numéro du plan papier, avec électricité, barnums et mètres linéaires. Elle s'ouvre directement dans Excel. **Imprimer le plan** : une page A4 avec le plan et la liste des stands, à afficher à l'accueil le jour J.
8. **📱 QR code du plan** : affiche le QR code du site sélectionné ; il est aussi imprimé sur la feuille A4. Le visiteur le scanne et arrive directement sur le plan de ce site (`/?site=…#plan`). Le QR code reprend l'adresse de la page : **pour le pitch, ouvrir l'application par son adresse publique** (ou l'adresse IP du PC sur le Wi-Fi), sinon un téléphone ne pourra pas joindre `localhost`.

Pour montrer la mise à jour en direct, garder un second onglet ouvert sur `/#plan` : il se met à jour à chaque modification. En production, ce rôle sera tenu par Supabase Realtime.

## Scénario C : le visiteur prépare sa venue

1. Basculer entre les sites **Vezzani** et **Forêt de Padula**, filtrer par catégorie, toucher un stand pour voir sa fiche (démonstrations).
   **Rechercher** : taper « fromage », « sciage » ou un numéro du plan (« 35 »). Les accents et le pluriel sont ignorés. Un résultat situé sur l'autre site est signalé par 📍 : le toucher bascule sur ce site et centre le plan sur le stand, au-dessus de sa fiche.
2. **Autour** : la section « Venir à la foire » (parkings prévus, gares, carburant, pharmacies), puis hébergements, restauration et activités à proximité (OSM et data.corsica), avec les boutons Appeler et Itinéraire.
3. **Météo** : prévision, ou relevé des mêmes dates l'an dernier si la foire est à plus de 16 jours. Puis les règles pratiques.
4. **Hors ligne** : consulter une fois, passer en mode avion, recharger. Le plan, les adresses et la météo restent consultables, avec un bandeau qui signale l'absence de réseau.

## Fiabilité le jour du pitch

- **La veille de la démo**, lancer `npm run snapshot:demo -w @fierelink/api`. La commande enregistre les réponses d'Overpass, data.corsica et Open-Meteo pour les deux sites dans `apps/api/data/demo-snapshot.json`. Si une API tombe pendant le pitch, l'API sert cet instantané au lieu d'une erreur. C'est la parade au risque « dépendance aux APIs externes » du PRD. Testé avec toutes les connexions sortantes de l'API coupées : le plan, les adresses et la météo de Vezzani restent servis.
- **Hors ligne côté téléphone** : testé sur la version de production (`npm run build` puis `vite preview`). Après une visite en ligne, réseau coupé et rechargement, on retrouve les 26 stands, les tuiles déjà vues, 36 adresses, la météo et le bandeau « Hors ligne ». **Avant le pitch**, ouvrir une fois les trois onglets sur le téléphone de démo, avec du réseau.

## Limites du prototype
- Les modifications sont stockées dans le navigateur (`localStorage`). Elles passeront par l'API et Supabase quand la table `fairs` (bloc A) sera prête.
- Les textes corses sont à faire relire.
