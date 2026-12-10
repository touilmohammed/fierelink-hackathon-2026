# Refonte desktop de FiereLink

## Audit du projet

Le frontend React et Vite utilise des fragments d’URL et travaille sur deux foires de démonstration. Un changement de foire recharge l’application avec le jeu de données et la clé de stockage correspondants. Les stands, zones, photos et rendez-vous sont modifiables depuis le navigateur. Les onglets d’une même foire partagent les modifications locales. L’API Express enregistre les inscriptions bénévoles en mémoire et protège le registre et le planning par le PIN organisateur. Les schémas Zod de `@fierelink/shared` valident les formulaires et les données de démo.

L’audit du README, des sprints, des migrations, des fixtures, des contrats et des tests a remonté quatre points principaux.

- `Organizer.tsx` mêlait la carte, le placement, les formulaires, la logistique, l’impression et le programme. Plusieurs fonctions du bureau étaient accessibles uniquement depuis la carte.
- La navigation remplaçait le fragment courant et ne réagissait pas systématiquement aux changements d’URL. Le thème initial utilisait des contrôles larges, des couleurs saturées et des emojis. Le PIN dépendait du pavé affiché.
- Le visiteur déclenchait cinq demandes géographiques dès l’ouverture du plan. Leaflet gérait déjà le redimensionnement avec `ResizeObserver`.
- Les scénarios bénévoles Puppeteer anciens utilisaient les routes de matching et d’acceptation supprimées du service courant. Le service existant réceptionne les coordonnées et disponibilités. Le planning expose les postes et places de la démo, dont les places renseignées hors application.

## Fonctionnement du bureau

| Espace | Accès | Fonctions |
| --- | --- | --- |
| Tableau de bord | `#organiser` | Foire et dates, stands, animations, inscriptions, besoins, vérifications et carte du territoire |
| Mes foires | `#organiser/foires` | Tableau des deux démonstrations, sélection, sites, programme, QR, affiche et agenda |
| Programme | `#organiser/programme` | Recherche et filtres par jour, site et catégorie, édition avec carte, description, déplacement et suppression confirmée |
| Zones et stands | `#organiser/carte` | Liste consultable et recherche, placement, déplacement, gestion du plan importé et outils d’impression |
| Postes et besoins | `#organiser/postes` | Besoins et places disponibles par site et créneau, filtre des postes incomplets et détails |
| Planning | `#organiser/planning` | Tableau des affectations disponibles, places hors application, détails, actualisation, CSV et impression |
| Équipe | `#organiser/equipe` | Registre protégé, disponibilités, téléphone, WhatsApp, QR d’invitation, messages multilingues et partage |
| Visiteur | `#plan`, `#programme`, `#meteo` | Vue regroupée sur ordinateur; onglets séparés sur téléphone. `#autour` historique ouvre le plan. |
| Bénévole | `/join/:fairId` | Inscription avec validation au champ, confirmation et restauration du récapitulatif local |

Les couleurs, espacements et dimensions communes sont définis dans `apps/web/src/styles/tokens.css`. Le point d’entrée CSS charge les règles par espace et les styles d’impression. Les composants partagés couvrent les tableaux, les confirmations, les icônes SVG et le choix de langue. Le programme réutilise le placement Leaflet et les fonctions de conversion du brouillon. La langue est conservée pendant la session. Les données géographiques sont demandées dans les sections qui les utilisent, avec le cache PWA existant pour les services publics consultés. Le bureau organisateur et l’inscription bénévole sont chargés à la demande et inclus dans le précache du service worker.

## Limites du prototype

- Les foires listées proviennent des deux jeux de démonstration. Le catalogue et les postes sont en lecture seule. La saisie des inscriptions et la consultation des postes sont disponibles.
- Les affectations et les besoins affichés viennent du planning de l’API. Une inscription enrichit le registre sans affectation automatique. Le bouton d’actualisation relance les requêtes. Les messages et les contacts passent par les outils de partage ou les applications du navigateur.
- Le programme, les stands et les plans sont enregistrés par navigateur. Leur synchronisation concerne les onglets qui partagent le même stockage. Les inscriptions sont stockées en mémoire par l’API. Le récapitulatif bénévole est enregistré sur l’appareil.
- Le PIN de démonstration reste un mécanisme de prototype. L’entrée hors ligne garde le plan local accessible, tandis que le registre distant et les inscriptions nécessitent une connexion.
- Les tuiles non consultées et les données publiques absentes du cache dépendent du réseau. Les valeurs d’audience sont des estimations touristiques issues des sources existantes.

## Vérification

```bash
npm ci
npm run typecheck
npm test
npm run build -w @fierelink/web
npm run check
npm run e2e
```

Le scénario du centre de contrôle visite les sections organisateur et publiques à 1024 × 768, 1280 × 720, 1366 × 768, 1440 × 900, 1920 × 1080 et 2160 × 1200. Il vérifie aussi le retour arrière, le rechargement, la langue, le parcours bénévole et la bascule entre les démos. Le lanceur écrit les captures dans `.e2e-out/`.
