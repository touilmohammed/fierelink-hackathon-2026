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
| `/` ou `/#accueil` | Accueil visiteur (foire, en ce moment, accès rapides) |
| `/#pro` | Espace pro : organisateur (code 2027), bénévole, exposant |
| `/#exposant` | Espace exposant « Mon stand » (fiche, emplacement, rendez-vous) |
| `/#plan` | Plan visiteur |
| `/#autour` | Bonnes adresses |
| `/#meteo` | Météo et infos pratiques |
| `/#programme` | Programme (`?now=2027-07-10T11:00` fixe l'heure pour la démo) |
| `/#organiser` | Centre de contrôle organisateur (code 2027) : tableau de bord |
| `/#organiser/carte` · `/#organiser/foires` · `/#organiser/equipe` | Sections Carte, Foires, Équipe & communication |
| `/join/festa-legnu-demo` | Inscription bénévole |
| `/?demo=sagra#plan` | Deuxième foire de démo : sagra en Sardaigne (fictive) |
| `/?site=<id>#plan` | Plan d'un site précis (lien du QR code) |

### Sur téléphone (démo devant le jury)

```
npm run demo
```

Construit le front puis lance **un seul serveur** (API + application) sur le port 3000, ouvert au réseau local. La console affiche l'adresse à utiliser depuis un téléphone sur le même Wi-Fi (`http://<IP du PC>:3000`). **Ouvrir le mode organisateur depuis cette adresse**, pas depuis `localhost`, pour que le QR code pointe vers une adresse que les téléphones peuvent joindre.

Limites en `http://` sur le réseau local :
- tout fonctionne (plan, programme, recherche, autour, météo, organisateur, bénévoles, copie des messages), mais **le mode hors ligne, l'installation sur l'écran d'accueil et la feuille de partage du téléphone sont désactivés** : les navigateurs ne les activent qu'en HTTPS (ou sur `localhost`). « Partager » copie alors le message ;
- vérifié le 10/12 depuis l'adresse IP du PC (contexte non sécurisé) : ajout de stand, de rendez-vous et copie fonctionnent (scénario e2e `10-finition`) ;
- le Wi-Fi du lieu peut isoler les appareils entre eux : prévoir le partage de connexion du téléphone de démo.

Pour montrer le hors ligne sur un vrai téléphone, il faut une adresse **HTTPS** : un hébergement (le serveur `npm run demo` se déploie tel quel, un seul processus Node) ou un tunnel HTTPS vers le PC. Choix à faire en équipe : cela rend la démo accessible publiquement.

## Scénario A : l'organisatrice prépare le plan (mode simplifié)

1. Cliquer sur **🔧 Organiser**, puis taper le code **2027** sur le pavé (code de démonstration, demandé une fois par onglet ; `ORGANIZER_PIN` le remplace). Le **centre de contrôle** s'ouvre sur le tableau de bord : la foire ouverte en grand (compte à rebours), 4 chiffres clés (public potentiel estimé d'après les hébergements touristiques, foires à venir, places de bénévoles pourvues, points à vérifier), les foires à venir, une carte du territoire et les alertes. Navigation : barre latérale sur ordinateur, onglets en bas sur téléphone (**Tableau de bord**, **Carte**, **Foires**, **Équipe & communication**). La fréquentation réelle n'est pas mesurée : le tableau de bord ne l'invente pas. Dans **Carte**, le résumé affiche ce qu'elle suit aujourd'hui dans ses tableurs : stands, électricité, barnums à prêter, mètres linéaires.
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
6. **Sécurité, accès et météo** : sur le site de Padula, la liste affiche « 4 à vérifier » (pas de poste de secours, pas de défibrillateur recensé à moins de 6 km, pas de toilettes, places de bénévoles à pourvoir). Toucher **Ajouter** à côté de « poste de secours », placer la zone : le compteur passe à 3. Les équipements viennent d'OSM (route `/api/geo/access`).
   Au-dessus de la liste, le **public potentiel** (data.corsica) : environ 539 touristes hébergés à moins de 15 km de Vezzani en juillet. La liste signale aussi les autres événements de l'agenda culturel de Corse aux mêmes dates, à moins de 15 km.
   La même liste reprend la météo : rafales (barnums), chaleur, pluie et, pour un site en forêt l'été, le rappel « risque incendie » ; l'alerte devient rouge si chaleur, air sec et vent se cumulent. Tant que la foire est à plus de 15 jours, ce sont des repères de l'an dernier, signalés comme tels et jamais en rouge.
7. **Exporter (Excel)** : télécharge la liste des stands du site (`stands-vezzani-village.csv`), triée par numéro du plan papier, avec électricité, barnums et mètres linéaires. Elle s'ouvre directement dans Excel. **Imprimer le plan** : une page A4 avec le plan et la liste des stands, à afficher à l'accueil le jour J.
8. **📱 QR code du plan** : affiche le QR code du site sélectionné ; il est aussi imprimé sur la feuille A4. Le visiteur le scanne et arrive directement sur le plan de ce site (`/?site=…#plan`). Le QR code reprend l'adresse de la page : **pour le pitch, ouvrir l'application par son adresse publique** (ou l'adresse IP du PC sur le Wi-Fi), sinon un téléphone ne pourra pas joindre `localhost`.
9. **🤝 Bénévoles (6/17)** (ou section **Équipe & communication**) : planning du site par créneau, à côté des messages. Pour chaque poste : places pourvues, prénoms des inscrits par l'application (rien d'autre : ni âge, ni contact), inscrits « hors appli » (places déjà prises dans les données de départ) et places à pourvoir en rouge. Une inscription faite sur un téléphone apparaît après « Actualiser » (ou à la réouverture). **Partager le lien d'inscription** ouvre la feuille de partage du téléphone (sinon copie le lien). **Planning (Excel)** exporte toute la foire ; **Imprimer le planning** sort une feuille A4 avec des cases vides à remplir à la main. La liste de vérification signale aussi les places à pourvoir, avec un bouton Partager.
10. **📣 Communiquer** (même section) : trois messages prêts à envoyer (programme, appel aux bénévoles, appel aux exposants), en français, corse ou anglais, modifiables avant envoi. **Partager** ouvre la feuille de partage du téléphone (SMS, WhatsApp, Facebook…), **Copier** met le texte dans le presse-papiers. L'appel aux bénévoles reprend les places à pourvoir du planning. L'appel aux exposants laisse « [contact à compléter] » : l'application n'invente pas de coordonnées. **Affiche A4** : programme des deux jours, QR code vers le programme et plan du site. **Agenda (.ics)** : tout le programme à importer dans un agenda. Les textes en corse sont à faire relire par un locuteur.

Pour montrer la mise à jour en direct, garder un second onglet ouvert sur `/#plan` : il se met à jour à chaque modification. En production, ce rôle sera tenu par Supabase Realtime.

## Scénario C : le visiteur prépare sa venue

1. Basculer entre les sites **Vezzani** et **Forêt de Padula**, filtrer par catégorie, toucher un stand pour voir sa fiche (démonstrations).
   **Rechercher** : taper « fromage », « sciage » ou un numéro du plan (« 35 »). Les accents et le pluriel sont ignorés. Un résultat situé sur l'autre site est signalé par 📍 : le toucher bascule sur ce site et centre le plan sur le stand, au-dessus de sa fiche.
2. **Programme** : ouvrir `/?now=2027-07-10T11:00#programme` pour se placer le samedi à 11 h : « En ce moment » (3 rendez-vous) puis « À suivre ». « 📅 Agenda » ajoute un rendez-vous (ou tout le programme) à l'agenda du téléphone. « Voir sur le plan » bascule sur le bon site et ouvre la fiche du stand, ou fait clignoter la zone (concert sur la place du village). Côté organisateur : « 🗓️ Programme » → « Ajouter au programme » → type → toucher la carte (sur un stand, il est rattaché) → titre, jour, heure, durée. Le programme de démo est fictif.
   Sans `?now=`, l'heure du téléphone est utilisée (en décembre, seul le programme jour par jour s'affiche).
3. **Autour** : la section « Venir à la foire » (parkings prévus, gares, carburant, pharmacies), puis hébergements, restauration et activités à proximité (OSM et data.corsica), avec les boutons Appeler et Itinéraire.
4. **Météo** : prévision, ou relevé des mêmes dates l'an dernier si la foire est à plus de 16 jours. Puis les règles pratiques.
5. **Hors ligne** : consulter une fois, passer en mode avion, recharger. Le plan, les adresses et la météo restent consultables, avec un bandeau qui signale l'absence de réseau.

## Scénario international : la même application sur une sagra en Sardaigne

`/?demo=sagra` ouvre une **deuxième foire de démonstration, fictive** : « Sagra dei Sapori di Barbagia », les 18 et 19 septembre 2027 dans le vrai village de Fonni (Sardaigne). Elle montre que FiereLink n'est pas écrit pour une seule foire :
- **autre modèle de foire** (`sagra` : plats typiques, vins, produits locaux, musique, artisanat) et données en italien ;
- 16 stands placés le long du Corso Vittorio Emanuele III, places et parkings réels (géométrie OpenStreetMap) ;
- bonnes adresses, accès et météo viennent des mêmes sources ouvertes (OSM, Open-Meteo) ; les sources propres à la Corse (data.corsica : public potentiel, agenda) ne s'affichent pas, sans rien affirmer à tort ;
- postes bénévoles propres (`/join/sagra-barbagia-demo`), programme, messages, affiche et `.ics` gardent `?demo=sagra` ;
- stockage séparé : modifier la sagra ne touche pas la Festa.

Idée de pitch : coopération Corse–Sardaigne (même langue de travail proche, mêmes foires rurales), ou une fédération qui équipe toutes ses foires avec le même outil.

## Fiabilité le jour du pitch

- **Juste avant de passer devant le jury**, mode organisateur → « Réinitialiser la démo » → « Oui, tout remettre » : plan, inscriptions bénévoles (places restantes) et pass de l'appareil reviennent à l'état de départ, sans redémarrer l'API.
- **Avant chaque démo**, `npm run e2e` rejoue en 1 minute les scénarios visiteur, organisateur, bénévole, programme, planning, communication, PIN, sagra et hors ligne dans un vrai navigateur (voir `docs/sprints-finaux.md`).

- **La veille de la démo**, lancer `npm run snapshot:demo -w @fierelink/api`. La commande enregistre les réponses d'Overpass, data.corsica et Open-Meteo pour les deux sites dans `apps/api/data/demo-snapshot.json`. Si une API tombe pendant le pitch, l'API sert cet instantané au lieu d'une erreur. C'est la parade au risque « dépendance aux APIs externes » du PRD. Testé avec toutes les connexions sortantes de l'API coupées : le plan, les adresses et la météo de Vezzani restent servis.
- **Hors ligne côté téléphone** : testé sur la version de production (`npm run build` puis `vite preview`). Après une visite en ligne, réseau coupé et rechargement, on retrouve les 26 stands, les tuiles déjà vues, 36 adresses, la météo et le bandeau « Hors ligne ». **Avant le pitch**, ouvrir une fois les trois onglets sur le téléphone de démo, avec du réseau.

## Limites du prototype
- Les modifications sont stockées dans le navigateur (`localStorage`). Elles passeront par l'API et Supabase quand la table `fairs` (bloc A) sera prête.
- Les textes corses sont à faire relire. L'explication des missions proposées aux bénévoles (« 💡 … ») est rédigée en français par le serveur, quelle que soit la langue choisie.
- **Accès organisateur** : un code PIN partagé (`ORGANIZER_PIN`, 2027 par défaut pour la démo), vérifié par l'API pour le planning des bénévoles et la remise à zéro. Le plan lui-même est modifié dans le navigateur : le PIN y est une simple porte d'entrée. De vrais comptes (Supabase Auth) le remplaceront.
- **Protections en place** : en-têtes de sécurité et CSP stricte (aucun script externe ni inline), 60 inscriptions par IP et par 10 minutes, 10 essais de PIN par IP et par 10 minutes, score de la mission recalculé par le serveur (une mission non proposée est refusée). Derrière un tunnel ou un proxy HTTPS, définir `TRUST_PROXY=1` pour que la limite voie l'IP réelle.

## Centre de contrôle : section Foires

La section **Foires** liste les foires de l'espace (dates, lieux, statut à venir / en cours / terminée, nombre de stands et de rendez-vous) ; **Gérer cette foire** ouvre l'autre démo (Sagra) en gardant le code. La fiche de la foire ouverte regroupe le programme jour par jour (**Gérer le programme sur la carte** ouvre la liste du programme sur le plan), les sites (**Voir sur la carte**), les infos pratiques et les supports à diffuser (QR code, affiche A4, agenda .ics).

Pas encore dans le prototype (base de données du bloc A) : créer une nouvelle foire, publier ou archiver, photos des lieux, envoi direct de messages aux bénévoles (le message se partage ou se copie). La génération de messages s'appuie sur les données de la foire (modèles FR/CO/EN), sans service d'IA externe.

## Design (maquette de l'équipe)

Le front reprend la maquette de l'équipe (`fierelink/`, HTML statique) : fond blanc, police Inter, boutons cyan, accents or, cartes à chevron, onglets « pilule » en bas sur téléphone et en barre latérale sur ordinateur, apparition en cascade. Ses écrans sont branchés sur les vraies données : accueil « Explorer », Espace pro (organisateur, bénévole, exposant), « Mon stand » de l'exposant (retrouver son stand dans le plan, compléter sa fiche, voir son emplacement et ses rendez-vous), pilotage organisateur avec badge ADMIN (toucher le badge pour revenir au site public). Non repris : les données fictives de la maquette (Foire de Corte, membres, invitations par e-mail, création de foires) ; l'espace exposant n'a pas encore de compte (fiche enregistrée sur l'appareil, comme le plan).

