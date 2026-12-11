# Mettre FiereLink en ligne sur Render

Ce guide met FiereLink en ligne sur Render. Un seul service sert l'application (le PWA) et l'API, sur une adresse HTTPS du type `https://fierelink.onrender.com`. Les données sont dans Supabase.

> ⚠️ Une fois en ligne, le site est **public**. Décidez-le en équipe, et créez un vrai compte admin (étape 2) : les comptes de démo sont désactivés en production.

## Avant de commencer
- Appliquez les deux [migrations Supabase du README](../README.md#base-de-données-supabase-optionnelle), y compris `20261211180000_app_fairs.sql` pour **Mes foires**. En local, vérifiez que `/health` affiche `"storage":"supabase"` et que `/api/fairs` répond avec le statut 200.
- Le code à mettre en ligne est sur la branche **`main`** : Render déploie `main`, puis le redéploie à chaque push sur `main`. Pour tester avant la fusion, remplacez `branch: main` par `branch: dev` dans `render.yaml`.

## 1. Créer le service à partir du dépôt
1. Sur [render.com](https://render.com), connectez-vous avec GitHub.
2. **New +** → **Blueprint**.
3. Autorisez Render à lire le dépôt `fierelink-hackathon-2026` : il est privé, Render demandera l'accès une seule fois.
4. Render lit le fichier `render.yaml` et propose le service **fierelink** (région Frankfurt, Node 22).

## 2. Autoriser Gmail puis configurer Render

### Autoriser le compte expéditeur
1. Connectez-vous avec le compte Gmail expéditeur et ouvrez [Google Cloud — configuration Personal](https://console.cloud.google.com/auth/overview/personal). Créez un nouveau projet Personal, ou sélectionnez-en un existant. Ce mode autorise uniquement le compte qui crée le projet, évite la vérification publique et l'expiration des jetons de test au bout de 7 jours; ce choix est définitif.
2. Dans cette même page, choisissez **Web application** comme type d'application et ajoutez l'URI de redirection autorisée `http://localhost:3001/oauth2callback`. Copiez le **Client ID** et le **Client secret** affichés.
3. Sélectionnez le même projet sur la [page de la bibliothèque Gmail API](https://console.cloud.google.com/apis/library/gmail.googleapis.com), puis cliquez sur **Enable / Activer** si l'API n'est pas déjà activée.
4. Copiez le client ID et le client secret dans `GMAIL_CLIENT_ID` et `GMAIL_CLIENT_SECRET` du `.env` local, puis lancez `npm run gmail:oauth -w @fierelink/api`. Ouvrez l'URL affichée, autorisez le compte expéditeur et copiez le `GMAIL_REFRESH_TOKEN` affiché directement dans les variables d'environnement Render.

L'origine JavaScript autorisée peut rester vide : le site ne lance pas de connexion OAuth dans le navigateur. L'URI de redirection reste `http://localhost:3001/oauth2callback`, même lorsque l'application est déployée sur Render, car elle sert uniquement au script local d'autorisation. Dans Render, définissez `PUBLIC_APP_URL` sur l'adresse du site, par exemple `https://fierelink-364a.onrender.com`.

Le script demande uniquement le scope `gmail.send`. Ne partagez pas le refresh token et ne le commitez jamais. Si vous choisissez une application **External / Testing** à la place du mode Personal, Google indique que le jeton de rafraîchissement expire après 7 jours.

### Variables d'environnement Render
Render demande les 9 valeurs marquées `sync: false`. Elles restent dans Render et ne vont jamais dans le dépôt.

| Variable | Valeur |
|---|---|
| `SUPABASE_URL` | Supabase → Project Settings → Data API, champ « Project URL » : `https://xxxx.supabase.co` (sans `/rest/v1/`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API Keys → clé **secret** (`sb_secret_…`) ou **service_role** (jamais `anon` / `publishable`) |
| `ADMIN_EMAIL` | L'e-mail du compte admin du comité (par ex. une adresse de l'association). **Pas** `admin@fierelink.demo` : les comptes de démo ont un mot de passe public et restent suspendus en production |
| `ADMIN_PASSWORD` | Un mot de passe long (12 caractères ou plus) : il protège le centre de contrôle |
| `GMAIL_USER` | L'adresse du même compte Google que celui autorisé par le script |
| `GMAIL_CLIENT_ID` | Client ID OAuth créé dans Google Cloud |
| `GMAIL_CLIENT_SECRET` | Secret du client OAuth |
| `GMAIL_REFRESH_TOKEN` | Jeton affiché par le script local ; à garder secret |
| `PUBLIC_APP_URL` | Adresse à utiliser dans les invitations, par exemple `https://fierelink-364a.onrender.com` ou votre domaine personnalisé. Si la valeur est vide, invalide ou pointe vers localhost, les invitations utilisent l’adresse publique fournie par Render. |

L'envoi utilise Gmail API par HTTPS : il fonctionne donc aussi sur l'offre Free de Render, contrairement à SMTP.

Les autres variables sont déjà réglées dans `render.yaml`. Vous n'avez rien à changer :

| Variable | Rôle |
|---|---|
| `SEED_DEMO=0` | Pas de comptes de démo. Ceux déjà dans la base sont **suspendus** au démarrage : leur connexion est refusée. |
| `VITE_DEMO_ACCOUNTS=0` | Les identifiants de démo ne sont ni affichés ni présents dans le code du site. |
| `TRUST_PROXY=1` | Cookie de session `Secure` et limite d'essais de connexion par visiteur derrière le HTTPS de Render. |

Sans configuration Gmail OAuth complète, l’organisateur peut envoyer les invitations depuis sa propre messagerie. Le formulaire reste disponible dans l’espace artisan.

Sur un service existant, choisissez **Save, rebuild, and deploy** pour appliquer les variables et déployer la version de `main`. Vérifiez dans **Events** que le déploiement est en ligne et que le commit correspond à la version à publier. [Options de sauvegarde Render](https://render.com/docs/configure-environment-variables#setting-environment-variables)

## 3. Vérifier
1. Ouvrez `https://<votre-service>.onrender.com/health` pour vérifier que l'API utilise Supabase. Ouvrez ensuite `/api/fairs` sur la même adresse pour vérifier que la table `app_fairs` est accessible.
2. Ouvrez l'adresse principale, cliquez sur **Espace pro** et connectez-vous avec `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
3. Créez un formulaire destiné à un artisan actif et vérifiez qu'il reçoit le courriel avec un lien vers l'application.
4. Ajoutez un stand, puis ouvrez le site sur un téléphone : le stand y figure.
5. Pour installer l'application sur le téléphone :
   - Android (Chrome) : menu ⋮ → **Ajouter à l'écran d'accueil** ;
   - iPhone (Safari) : bouton Partager → **Sur l'écran d'accueil**.

## Le jour du pitch
- **Offre gratuite** : le service s'endort après 15 minutes sans visite et met environ 1 minute à se réveiller. Ouvrez le site 5 minutes avant de présenter.
- **Pour être tranquille** : dans Render, Settings → Instance Type → **Starter** (payant, toujours éveillé). Vous pourrez revenir à Free après le pitch.
- Supabase (offre gratuite) met en pause un projet inutilisé pendant 7 jours. Il suffit de le relancer depuis le tableau de bord Supabase.

## Démo en local après la mise en ligne
Votre `.env` local pointe vers la même base Supabase. Les comptes de démo y sont suspendus par la production, donc :
- pour une démo locale avec les comptes de démo, lancez l'API en mémoire : `STORAGE=memory npm run demo` (dans PowerShell : `$env:STORAGE="memory"; npm run demo`) ;
- pour travailler en local sur les vraies données, connectez-vous avec `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

## En cas de problème

Pour un échec d’envoi, ouvrez **Logs** sur le service Render et filtrez sur `[e-mail]`. Dans l’onglet **Réseau** du navigateur, la réponse de `POST /api/admin/forms` contient aussi `delivery.failureReason` si le formulaire a été créé et qu’au moins un envoi a échoué.

| Symptôme | Cause probable |
|---|---|
| `not_configured` dans `delivery.failureReason` | Les noms des variables à corriger figurent dans `delivery.configurationIssues`. Si votre version ne renvoie pas ce champ, vérifiez les quatre variables `GMAIL_*` du tableau et l’URL complète `PUBLIC_APP_URL` (par exemple `https://fierelink-364a.onrender.com`). Appliquez les variables en redéployant le service. |
| `gmail_oauth_failed_*_invalid_grant` | Jeton de rafraîchissement expiré, révoqué ou associé à un autre client OAuth. Relancez `npm run gmail:oauth -w @fierelink/api` avec le client configuré sur Render, puis remplacez `GMAIL_REFRESH_TOKEN`. Google fait expirer après 7 jours les jetons Gmail émis pour une application externe en mode Testing. [Expiration des jetons Google](https://developers.google.com/identity/protocols/oauth2#expiration) |
| `gmail_oauth_failed_*_invalid_client` | Vérifiez que `GMAIL_CLIENT_ID` et `GMAIL_CLIENT_SECRET` correspondent au même client OAuth Google Cloud. |
| `gmail_send_failed_403` | Vérifiez que Gmail API est activée dans le projet du client OAuth et que le compte expéditeur a autorisé le scope `gmail.send`. [Autorisations Gmail API](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.messages/send#authorization-scopes) |
| `GET /api/fairs/festa/plan` renvoie `404` avec `no_plan` | Aucun plan personnalisé de la Festa n’a été enregistré. L’application affiche le plan de départ. |
| `/health` affiche `"storage":"memory"` | `SUPABASE_URL` ou `SUPABASE_SERVICE_ROLE_KEY` manquante dans Render → Environment |
| Erreur sur `/api/fairs` ou sur la table `app_fairs` dans les logs | Vérifiez que `20261211180000_app_fairs.sql` a été exécutée dans le projet Supabase utilisé par Render |
| Log Render « permission denied for table » | Vérifiez les droits `grant … to service_role` définis dans les migrations Supabase |
| Log « SEED_DEMO=0 sans ADMIN_EMAIL / ADMIN_PASSWORD » | Il manque l'une des deux variables : aucun admin n'a été créé |
| « Ce compte est suspendu » avec `admin@fierelink.demo` | Compte de démo, suspendu en production : mettre un autre `ADMIN_EMAIL` et un nouveau `ADMIN_PASSWORD`, puis « Save, rebuild and deploy » |
| Impossible de se connecter alors que le mot de passe est bon | Trop d'essais : 10 par 10 minutes. Attendre, ou vérifier l'e-mail (en minuscules) |
| La construction échoue | Regarder l'onglet **Logs** de Render ; `npm run check` doit passer en local sur la même branche |
