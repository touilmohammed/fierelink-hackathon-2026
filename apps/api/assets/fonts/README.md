# Polices des visuels de communication

Copies TTF des polices du front (`apps/web/public/fonts`, en WOFF2), lues par Satori qui ne sait pas
lire le WOFF2. Chargées depuis le disque au premier rendu : aucun appel réseau pendant la génération.

| Fichier | Police | Usage |
|---|---|---|
| `bitter-700.ttf`, `bitter-800.ttf` | Bitter | nom de la foire, dates, heures, appel du QR code |
| `atkinson-400.ttf`, `atkinson-700.ttf` | Atkinson Hyperlegible Next | titres et lieux des temps forts |
| `digits-400.ttf`, `digits-700.ttf` | Roboto, chiffres seulement | chiffres à zéro simple (celui d'Atkinson est barré) |

Source : Google Fonts. Licence : SIL Open Font License 1.1 (https://openfontlicense.org).
