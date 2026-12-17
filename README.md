# L'app du FC Bogny-sur-Meuse

Application web (installable sur téléphone) du **FC Bogny-sur-Meuse**, club de football des Ardennes fondé en 1906.

👉 **Ouvrir l'app : https://florian-gaudin.github.io/fc-bogny/**

## Installer l'app sur son téléphone

Ouvrir **https://florian-gaudin.github.io/fc-bogny/#/installer** : la page détecte le téléphone et affiche les seules étapes utiles.

| Appareil | Marche à suivre |
|---|---|
| **Android** (Chrome, Samsung Internet, Edge) | Bouton **« Installer l'app »**. S'il n'apparaît pas : menu **⋮** → « Installer l'application » (ou « Ajouter à l'écran d'accueil »). |
| **iPhone / iPad** (Safari) | Bouton **Partager** → **« Sur l'écran d'accueil »** → **Ajouter**. |
| Lien ouvert depuis Facebook, Instagram, Messenger… | Ces navigateurs intégrés ne permettent pas l'installation : ouvrir le lien dans Chrome (Android) ou Safari (iPhone). La page propose de copier le lien. |
| Ordinateur | Bouton d'installation dans Chrome / Edge, sinon un QR code à scanner avec le téléphone. |

Pour faire connaître l'app : bouton **« Partager l'app »** (WhatsApp, SMS…) sur la même page, et, pour les dirigeants, **l'affiche A4 avec QR code** (`#/installer/affiche`, couleur ou noir et blanc, impression ou PDF).

> Ce README sera complété au fil des étapes (comptes, guide du président).
> Le plan complet du projet est dans [docs/PLAN.md](docs/PLAN.md).

---

## Pour les développeurs

### Prérequis

- Node.js 24 ou plus récent
- Un projet Supabase (offre gratuite), région Europe

### Démarrer en local

```bash
npm install
cp .env.example .env.local   # puis renseigner l'URL et la clé « publishable » du projet Supabase
npm run dev                  # → http://localhost:5173/fc-bogny/
```

| Commande | Rôle |
|---|---|
| `npm run dev` | Serveur de développement |
| `npm test` | Tests unitaires (Vitest) |
| `npm run lint` | Vérification du code (ESLint) |
| `npm run build` | Vérification TypeScript + build de production dans `dist/` |
| `npm run preview` | Sert le build de production en local |

### Base de données (Supabase)

- Le schéma est versionné dans [`supabase/migrations/`](supabase/migrations/). Chaque fichier porte la même version que celle enregistrée dans la base du projet.
- **Toute la sécurité repose sur les règles RLS** : la clé « publishable » présente dans le site est publique par conception.
- **Jamais de clé `secret` / `service_role`** dans le code, le dépôt ou les secrets GitHub.
- [`supabase/seed.sql`](supabase/seed.sql) contient des données de démonstration fictives, uniquement pour une base locale (`supabase start`, nécessite Docker).

### E-mails de connexion (Brevo)

La connexion se fait par un code à 6 chiffres envoyé par e-mail. Le serveur d'envoi intégré à Supabase n'écrit qu'aux membres de l'équipe du projet : il faut donc un SMTP, ici [Brevo](https://www.brevo.com/).

1. **Brevo › Expéditeurs, domaines** : ajouter le nom de domaine du club et l'authentifier (enregistrements DNS donnés par Brevo : code Brevo, DKIM, DMARC), puis créer l'expéditeur, par exemple `app@<domaine>`. Sans domaine authentifié, Brevo remplace l'adresse d'envoi et les e-mails arrivent souvent dans les indésirables.
2. **Brevo › Paramètres › SMTP et API › SMTP** : générer une **clé SMTP** (pas une clé API) et copier l'**identifiant** affiché.
3. **Supabase › Authentication › Emails › SMTP Settings** :

   | Champ | Valeur |
   |---|---|
   | Sender email | l'expéditeur créé dans Brevo |
   | Sender name | FC Bogny-sur-Meuse |
   | Host | `smtp-relay.brevo.com` |
   | Port | `587` |
   | Username | l'identifiant SMTP affiché par Brevo |
   | Password | la clé SMTP |

4. **Supabase › Authentication › Emails › Templates** : coller [`supabase/templates/code-connexion.html`](supabase/templates/code-connexion.html) dans **Magic link** et **Confirm sign up**, avec l'objet « Ton code de connexion – FC Bogny », puis [`supabase/templates/changement-adresse.html`](supabase/templates/changement-adresse.html) dans **Change email address**, avec l'objet « Confirme ta nouvelle adresse – FC Bogny ».
5. **Supabase › Authentication › URL Configuration** : Site URL = `https://florian-gaudin.github.io/fc-bogny/`, barre finale comprise.
6. **Supabase › Authentication › Rate Limits** : 30 e-mails par heure au départ. À augmenter le jour où tout le club s'inscrit, dans la limite de l'offre Brevo.

**La clé SMTP ne va que dans Supabase** : jamais dans le code, le dépôt ni les secrets GitHub. Si un e-mail n'arrive pas, regarder les indésirables, puis les journaux transactionnels de Brevo.

### Application installable (PWA)

- Plugin [`vite-plugin-pwa`](https://vite-pwa-org.netlify.app/) : manifest (nom, icônes, captures, raccourcis) et service worker générés au build ; l'app (code, styles, polices, logos) fonctionne hors ligne une fois ouverte.
- **Mise à jour** : quand une nouvelle version est publiée, un bandeau « Nouvelle version disponible → Recharger » apparaît (vérification au lancement puis toutes les heures).
- **Icônes et écrans de démarrage iOS** : générés depuis `public/icone-fc-bogny-1024.png` et versionnés dans `public/`. Après un changement de logo :

  ```bash
  npx pwa-assets-generator   # réglages : pwa-assets.config.ts
  ```

  L'icône d'une app déjà installée ne change qu'après réinstallation (limite des navigateurs).
- **Captures du manifest** (`public/screenshots/`) : fenêtre d'installation enrichie sur Android.
- Vérification : Chrome → outils de développement → *Application* → *Manifest* (aucune erreur d'installabilité), et [PWABuilder](https://www.pwabuilder.com/) avec l'adresse de l'app.

#### Check-list sur de vrais téléphones

- [ ] Android / Chrome : le bouton « Installer l'app » ouvre la fenêtre d'installation enrichie (captures) ; l'icône FC Bogny apparaît, l'app s'ouvre sans barre d'adresse.
- [ ] Android : appui long sur l'icône → raccourcis « Prochain match », « Compo », « Buvette », « Ma carte ».
- [ ] iPhone / Safari : Partager → « Sur l'écran d'accueil » ; icône nette, écran de démarrage blanc avec le logo, barre d'état sur le bandeau noir.
- [ ] Lien ouvert depuis Messenger ou Facebook : message « ouvre dans le navigateur » et bouton de copie.
- [ ] App installée : la page « Installer » affiche « L'app est déjà installée ».
- [ ] Mode avion : l'app se lance et affiche ses écrans (les données réseau indiquent leur indisponibilité).
- [ ] Après un nouveau déploiement : bandeau « Nouvelle version disponible », « Recharger » charge la nouvelle version.
- [ ] Bannière « Installe l'app du FCB » à la 2ᵉ visite dans le navigateur ; fermée, elle ne revient pas avant 30 jours.

#### Plus tard : publier sur le Google Play Store

L'app peut être publiée telle quelle sur le Play Store, sans réécriture, grâce à une *Trusted Web Activity* :

1. Ouvrir [PWABuilder](https://www.pwabuilder.com/), saisir l'adresse de l'app, choisir **Android → Generate package**.
2. Renseigner le nom du paquet (ex. `fr.fcbogny.app`), garder la clé de signature générée **en lieu sûr** (elle sert à chaque mise à jour).
3. Copier le fichier `assetlinks.json` fourni dans `public/.well-known/` puis redéployer : il prouve que l'app du Store et le site appartiennent au club. *Sur GitHub Pages, ce fichier doit être servi à la racine du domaine : il faut donc un domaine personnalisé (ex. `app.fcbogny.fr`, avec `VITE_BASE=/`).*
4. Créer un compte développeur Google Play (25 $, une seule fois), importer le fichier `.aab`, remplir la fiche (captures, description, politique de confidentialité).

L'App Store d'Apple n'est pas visé : sur iPhone, l'installation depuis Safari suffit.

### Déploiement

Chaque `push` sur `main` lance [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) : lint, tests, build, puis publication sur GitHub Pages.

Secrets GitHub requis (*Settings → Secrets and variables → Actions*) :

| Secret | Valeur |
|---|---|
| `VITE_SUPABASE_URL` | URL du projet Supabase |
| `VITE_SUPABASE_ANON_KEY` | Clé « publishable » (`sb_publishable_…`) |

Le workflow [`keepalive.yml`](.github/workflows/keepalive.yml) interroge la base deux fois par semaine : un projet Supabase gratuit inactif pendant 7 jours est sinon mis en pause.
