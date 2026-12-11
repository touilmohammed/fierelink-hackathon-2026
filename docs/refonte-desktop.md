# Refonte desktop de FiereLink

## Audit du projet

Le frontend React et Vite utilise des fragments d’URL. Il ouvre par défaut la Festa di u Legnu, avec ses deux sites à Vezzani et Padula. L’API Express enregistre les plans, les foires et les inscriptions, et réserve le registre des bénévoles et le planning au compte organisateur. Les schémas Zod de `@fierelink/shared` valident les formulaires et les données de démo.

L’audit du README, des sprints, des migrations, des fixtures, des contrats et des tests a remonté quatre points principaux.

- `Organizer.tsx` mêlait la carte, le placement, les formulaires, la logistique, l’impression et le programme. Plusieurs fonctions du bureau étaient accessibles uniquement depuis la carte.
- La navigation remplaçait le fragment courant et ne réagissait pas systématiquement aux changements d’URL. Le thème initial utilisait des contrôles larges, des couleurs saturées et des emojis. Le PIN dépendait du pavé affiché.
- Le visiteur déclenchait cinq demandes géographiques dès l’ouverture du plan. Leaflet gérait déjà le redimensionnement avec `ResizeObserver`.
- Les scénarios bénévoles Puppeteer anciens utilisaient les routes de matching et d’acceptation supprimées du service courant. Le service existant réceptionne les coordonnées et disponibilités. Le planning expose les postes et places de la démo, dont les places renseignées hors application.

## Fonctionnement du bureau

| Espace | Accès | Fonctions |
| --- | --- | --- |
| Tableau de bord | `#organiser` | Foire et dates, nombre de stands et de rendez-vous, inscrits, places pourvues et alertes |
| Mes foires | `#organiser/foires` | Création et sélection d’une foire, fiche des sites et du programme, QR code, affiche et agenda |
| Programme | `#organiser/programme` | Recherche et filtres par jour, site et catégorie, édition avec carte, description, déplacement et suppression confirmée |
| Zones et stands | `#organiser/carte` | Liste consultable et recherche, placement, déplacement, gestion du plan importé et outils d’impression |
| Postes et besoins | `#organiser/postes` | Besoins et places disponibles par site et créneau, filtre des postes incomplets et détails |
| Planning des bénévoles | `#organiser/planning` | Créneaux, places pourvues dans les données de départ, places à pourvoir, actualisation, CSV et impression |
| Équipe | `#organiser/equipe` | Registre protégé, disponibilités, téléphone, WhatsApp, QR d’invitation, messages multilingues et partage |
| Communiquer | `#organiser/communiquer` | Visuel de la Festa avec QR code et légende modifiable |
| Artisans | `#organiser/artisans` | Validation et suspension des comptes, création des formulaires et suivi des réponses |
| Statistiques | `#organiser/statistiques` | Bilan et filtre par site, besoins matériels et export Excel des listings et du suivi du livret |
| Visiteur | `#plan`, `#programme`, `#meteo` | Onglets Plan, Programme et Infos. Le lien historique `#autour` ouvre le plan avec le filtre Autour. |
| Bénévole | `/join/:fairId` | Inscription avec validation au champ, confirmation et restauration du récapitulatif local |

Sur ordinateur, la barre latérale donne accès aux sections. Sur téléphone, le logo ouvre le menu complet et la barre du bas affiche **Tableau de bord**, **Bénévoles** et **Communiquer**.

Les couleurs, espacements et dimensions communes sont définis dans `apps/web/src/styles/tokens.css`. Le point d’entrée CSS charge les règles par espace et les styles d’impression. Les composants partagés couvrent les tableaux, les confirmations, les icônes SVG et le choix de langue. Le programme réutilise le placement Leaflet et les fonctions de conversion du brouillon. La langue est conservée pendant la session. Les données géographiques sont demandées dans les sections qui les utilisent, avec le cache PWA existant pour les services publics consultés. Le bureau organisateur et l’inscription bénévole sont chargés à la demande et inclus dans le précache du service worker.

## Limites du prototype

- **Mes foires** liste la Festa et les foires créées. Une nouvelle foire s’ouvre avec un site principal, un programme, un plan et un planning vides. Sa sélection est mémorisée dans le navigateur. Pour les liens publics et l’inscription d’une foire créée, voir les [limites décrites dans le README](../README.md#espace-organisateur).
- Le planning utilise les postes et places de départ de la Festa. Une inscription alimente le registre et l’organisateur coordonne les affectations. Le bouton d’actualisation relit le registre et le planning. Les messages et les contacts passent par les outils de partage ou les applications du navigateur.
- L’API partage le plan et le programme de la foire ouverte. Le navigateur en conserve une copie hors ligne. Les inscriptions sont conservées dans Supabase si la base est configurée, ou en mémoire dans l’API. Le récapitulatif bénévole est enregistré sur l’appareil.
- L’espace organisateur utilise un compte admin et une session. Le plan local reste accessible hors ligne. L’inscription et la consultation du registre distant nécessitent une connexion.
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

Le scénario du centre de contrôle visite les sections organisateur et publiques à 1024 × 768, 1280 × 720, 1366 × 768, 1440 × 900, 1920 × 1080 et 2160 × 1200. Il vérifie aussi le retour arrière, le rechargement, la langue et le parcours bénévole. Le scénario `20-nouvelle-foire` couvre la création sur ordinateur et téléphone, puis le retour à la Festa. Le lanceur écrit les captures dans `.e2e-out/`.
