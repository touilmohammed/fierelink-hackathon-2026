# Sprints finaux (10 et 11 décembre 2026)

Ce document conserve le plan historique du hackathon. Pour le périmètre et les vérifications courants, voir [la refonte desktop](refonte-desktop.md).

Objectif : un prototype complet pour le pitch, qui déroule le scénario du cahier des charges :
**préparer la foire → planning des bénévoles → communiquer le programme**, avec une ouverture internationale.

## Règles

1. Une branche par sprint, créée depuis `dev` à jour (`sprint/N-nom`), fusionnée dans `dev` par pull request. `main` ne reçoit `dev` qu'au sprint 7.
2. Un sprint n'est terminé que si `npm run check` et `npm run e2e` passent, et après relecture des captures (`.e2e-out/`).
3. Tag `ok-sN` sur `dev` après chaque sprint : retour arrière en une commande (`git reset --hard ok-sN` sur une branche locale).
4. On ajoute à côté de l'existant, on ne réécrit pas ce qui marche.
5. Supabase reste hors du périmètre de la démo : données locales (navigateur) et en mémoire (API). Le schéma (`supabase/migrations`) est prêt pour la suite.

## Sprints

| # | Sprint | Durée | Priorité | Terminé quand |
|---|---|---|---|---|
| 0 | Filet de sécurité : `npm run check`, `npm run e2e` (6 scénarios, 11 depuis le sprint 5), ce plan | 30 min | indispensable | check + e2e verts sur `dev` |
| 1 | Bénévoles fiables : même score Python et repli TypeScript (test commun), remise à zéro des places pour la démo, e2e avec et sans Python | 1 h 30 | indispensable | scores identiques, e2e vert |
| 2 | Programme de la foire (module 1) : type `ProgramItem`, données de démo, onglet visiteur « Programme » (en ce moment, à suivre, lien vers le plan), ajout et modification côté organisateur | 2 h 30 | indispensable | un créneau ajouté côté organisateur apparaît côté visiteur |
| 3 | Planning des bénévoles côté organisateur (module 2) : tableau postes × créneaux, postes non pourvus dans la liste de vérification, export et impression | 2 h | indispensable | une inscription met à jour le tableau |
| 4 | Communication (module 3) : messages prêts à partager (programme, appel aux bénévoles, exposants) en FR/CO/EN, affiche A4 avec QR code, fichier agenda `.ics` | 2 h | indispensable | partage, affiche et `.ics` fonctionnent |
| 5 | Ouverture internationale : seconde foire de démo (sagra italienne) via `?demo=sagra` | 1 h | optionnel | bascule sans erreur |
| 6 | Finitions et sécurité minimale : parcours bénévole en FR/CO/EN, états vides et d'erreur, code organisateur (prototype), limitation des requêtes, en-têtes de sécurité | 1 h 30 | recommandé | revue des écrans en 3 langues, e2e vert |
| 7 | Préparation de la démo : instantané, hors ligne, `npm run demo` sur téléphone, décision HTTPS, fusion `dev` → `main`, tag `pitch` | 1 h | indispensable | `main` à jour, vérifié sur le téléphone de démo |
| 8 | Pitch : déroulé de 5 min, captures de secours, README (architecture, lancement, limites, suite), répétition | 1 h 30 | indispensable | répétition chronométrée faite |

Ordre de coupe en cas de retard : sprint 5, puis sprint 6.

## Commandes

```
npm run check            # typecheck + tests unitaires + build
npm run e2e              # build + 6 scénarios navigateur sur un serveur de test dédié (port 4321)
npm run e2e -- benevole  # un seul scénario (filtre sur le nom)
```

`npm run e2e` utilise Edge ou Chrome installés (ou `E2E_BROWSER=/chemin`). Par défaut, le service Python de matching est absent : c'est le repli TypeScript qui est testé. Pour tester le service Python : le lancer (`uvicorn main:app --port 8000` dans `services/matching`) puis `E2E_MATCHING_URL=http://localhost:8000 npm run e2e`.
