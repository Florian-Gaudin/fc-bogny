# Plan — Application du FC Bogny-sur-Meuse

> Étape 1 : plan d'architecture à valider avant d'écrire le code.
> Date : 8 décembre 2026 — saison en cours : **2026-2027**.

---

## 0. Décisions validées (8 déc. 2026)

| Sujet | Décision |
|---|---|
| Dépôt | `github.com/Florian-Gaudin/fc-bogny` → app sur `https://florian-gaudin.github.io/fc-bogny/` (`base: '/fc-bogny/'`) |
| Convocations | Réponse uniquement avec un compte (connexion une fois, session persistante). Un dirigeant peut répondre pour un joueur, un parent pour son enfant. Pas de lien personnel sans compte. |
| Carte de membre | « Membre valide » = inscrit pour la saison. Statut distinct « Cotisation à jour / partielle / non réglée », visible des dirigeants à la vérification et en pastille sur la carte. |
| Prochain match | Pas de liste locale : Supabase est branché dès le début, les matchs viennent de la base (mis en cache pour l'affichage hors ligne). |
| Invitations | Président : tous les rôles. Dirigeants : joueurs et supporters. |
| Accès de Claude à la base | Serveur MCP Supabase limité au projet du club ; migrations aussi versionnées dans `supabase/migrations/`. |
| Source du calendrier | Pas d'API FFF publique : l'API utilisée par fff.fr (`api-dofa.fff.fr`) n'est ni documentée ni ouverte (refus 403 aux appels extérieurs). Pas d'aspiration de données. → Saisie par les dirigeants + **import CSV de la saison**. Synchronisation automatique seulement si le club obtient un accès officiel (FFF / Ligue Grand Est). |
| Accueil | Carrousel des prochains matchs (jusqu'à 6, toutes équipes), titre au pluriel s'il y en a plusieurs ; boutons Maps · Waze · Agenda. |
| Agenda | Par match : lien Google Agenda + fichier .ics (iPhone, Outlook). Option proposée : abonnement au calendrier du club (flux .ics via une Edge Function), mis à jour automatiquement. |
| Admin (étape 2 ter) | Création / modification / annulation de matchs (formulaire pré-rempli), création et gestion des équipes, import CSV. |

### Ordre des étapes ajusté

Supabase étant branché tout de suite, un **socle Supabase minimal** arrive tôt, sinon le président ne pourrait pas saisir les matchs :

1. Plan ✔
2. Socle front (Vite, thème, accueil, déploiement Pages) **+ client Supabase et tables `club_settings`, `teams`, `matches`** (lecture publique)
2 bis. Installation sur téléphone (PWA complète)
2 ter. **Connexion par code e-mail, profils, rôles, invitations** (+ tests RLS de base), **gestion des équipes et des matchs** par les dirigeants (formulaire + import CSV) → l'accueil affiche les vrais prochains matchs
3. Logo et couleurs (stockés dans Supabase, repli local hors ligne)
4. Tableau tactique (hors ligne, sans compte)
5. Buvette (hors ligne, sans compte)
6. Carte de membre (reliée au compte)
7 → 16. Inchangé, sans les éléments déjà faits.

Le tableau tactique et la buvette restent **utilisables sans compte et hors ligne**.

---

## 1. Principes directeurs

| Principe | Traduction concrète |
|---|---|
| **La simplicité prime** | 1 action = 1 écran. Gros boutons (≥ 48 px), libellés en français courant, jamais de jargon (« lien magique » → « recevoir un code par e-mail »). |
| **Supabase dès le départ, modules locaux autonomes** | Supabase est branché dès l'étape 2. `hasBackend = Boolean(import.meta.env.VITE_SUPABASE_URL)` reste utile pour le développement et les tests : sans variables, les modules locaux fonctionnent seuls. Les modules qui demandent un compte n'apparaissent que s'ils sont prêts. |
| **Hors ligne d'abord pour les modules locaux** | Tableau tactique, buvette, carte de membre locale, réglages du thème : IndexedDB, aucun appel réseau. |
| **Sécurité côté base** | Le frontend n'est jamais une barrière de sécurité : RLS + triggers + fonctions `security definer` à `search_path` vide. Testé par pgTAP en CI. |
| **Dépôt public** | GitHub Pages gratuit impose un dépôt public : **aucune donnée personnelle** dans le code, les migrations ou `seed.sql` (données de démo fictives uniquement). |
| **Logique métier pure et testée** | Chaque module a un `logic.ts` sans React ni réseau, couvert par Vitest. Montants en **centimes entiers** (jamais de flottants pour l'argent). |

---

## 2. Choix techniques

| Besoin | Choix | Pourquoi |
|---|---|---|
| Base | Vite + React 19 + TypeScript strict | Demandé |
| Routage | React Router (`createHashRouter`) | Compatible GitHub Pages |
| Données serveur | `@supabase/supabase-js` + TanStack Query | États chargement / erreur / cache hors ligne gérés proprement |
| État local persistant | Zustand + `idb-keyval` (IndexedDB) | Léger, survit aux fermetures, stocke les blobs (logo) |
| PWA | `vite-plugin-pwa` (Workbox, `registerType: 'prompt'`) | Bannière « Nouvelle version disponible » |
| Icônes / splash iOS | `@vite-pwa/assets-generator` (sharp) via `npm run icons` | Génère 192, 512, maskable, apple-touch, écrans de démarrage iOS |
| Styles | CSS natif : `src/theme.css` (variables) + CSS Modules | Pas de Tailwind : les variables CSS permettent le changement de couleurs en direct |
| Police | Inter auto-hébergée (`@fontsource-variable/inter`) | Fonctionne hors ligne et dans les exports canvas |
| Icônes UI | `lucide-react` | Demandé |
| QR codes | `qrcode` | Léger, génère SVG et canvas |
| Éditeur d'actus | Tiptap (StarterKit + Link + Placeholder) ; rendu via `generateHTML` + DOMPurify | Pas de HTML manipulé par l'utilisateur, contenu assaini |
| Exports image | Rendu **canvas dédié** à partir des données (pas de capture de DOM) | Fiable sur iOS Safari, nets en 1080 × 1350 (format WhatsApp/Instagram) |
| Affiche A4 | Page d'impression CSS `@page A4` (→ « Enregistrer en PDF ») + export PNG 300 dpi via canvas | Pas de librairie PDF lourde |
| Glisser-déposer | Pointer Events maison sur le SVG | Tactile + souris, aucune dépendance, contrôle fin |
| Tests | Vitest + Testing Library ; pgTAP via `supabase test db` | Logique métier + RLS |

---

## 3. Arborescence

```
fc-bogny/
├─ .github/workflows/
│  ├─ deploy.yml              # lint + typecheck + tests + build + déploiement Pages (push main)
│  ├─ db-tests.yml            # supabase start + migrations + pgTAP (sur PR touchant supabase/)
│  └─ keepalive.yml           # ping hebdomadaire : évite la mise en pause du projet Supabase gratuit
├─ public/
│  ├─ logo-fc-bogny.png             # fourni (704 × 981, détouré)
│  ├─ icone-fc-bogny-1024.png       # fourni (carré blanc)
│  ├─ logo-fc-bogny-simple.svg      # écusson simplifié (bandeau bleu FCB + rouge à diagonale, sans joueur)
│  ├─ favicon.svg / favicon.ico     # dérivés de la version simplifiée
│  ├─ icons/                        # généré par npm run icons
│  └─ screenshots/                  # captures manifest (narrow 1080×1920, wide 1920×1080)
├─ scripts/
│  ├─ icons.config.ts               # config @vite-pwa/assets-generator
│  └─ screenshots.mjs               # (optionnel) captures via Playwright
├─ src/
│  ├─ main.tsx · App.tsx · router.tsx
│  ├─ theme.css                     # tokens clair/sombre
│  ├─ config/
│  │  ├─ club.ts                    # valeurs par défaut du club
│  │  └─ env.ts                     # hasBackend, base URL…
│  ├─ lib/
│  │  ├─ supabase.ts                # client (flowType 'pkce')
│  │  ├─ db-local.ts                # wrappers IndexedDB
│  │  ├─ money.ts                   # centimes ⇄ « 12,50 € »
│  │  ├─ season.ts                  # saison courante (bascule au 1er juillet)
│  │  ├─ share.ts                   # Web Share API + repli téléchargement / copie
│  │  ├─ image.ts                   # compression, redimensionnement, suppression EXIF, recadrage 16:9
│  │  ├─ palette.ts                 # extraction des couleurs dominantes d'un logo
│  │  ├─ contrast.ts                # ratio de contraste WCAG
│  │  ├─ csv.ts                     # export CSV (séparateur « ; », BOM UTF-8 pour Excel FR)
│  │  ├─ device.ts                  # détection Android / iOS / navigateur intégré / standalone
│  │  └─ errors.ts                  # traduction des erreurs réseau/Supabase en français clair
│  ├─ components/
│  │  ├─ ui/                        # Button, Card, Sheet, Dialog, Toast, Field, Tabs, EmptyState, ErrorState, Spinner
│  │  ├─ layout/                    # AppShell, Header, BottomNav
│  │  ├─ ClubLogo.tsx               # choisit logo complet ou simplifié selon la taille
│  │  ├─ ClubDiagonal.tsx           # motif diagonale blanche sur rouge
│  │  ├─ InstallBanner.tsx
│  │  └─ UpdateBanner.tsx
│  ├─ features/
│  │  ├─ home/                      # accueil : bandeau d'identité, prochain match, actus, tuiles
│  │  ├─ install/                   # /installer, affiche QR, useInstallPrompt
│  │  ├─ club-settings/             # logo, couleurs, infos club (local puis Supabase)
│  │  ├─ tactics/                   # tableau tactique + export
│  │  ├─ buvette/                   # caisse + bilan
│  │  ├─ member-card/               # carte + vérification
│  │  ├─ auth/                      # connexion par e-mail, invitations, profil
│  │  ├─ news/                      # fil, article, éditeur
│  │  ├─ matches/                   # matchs + convocations
│  │  ├─ carpool/
│  │  ├─ dues/                      # cotisations et licences
│  │  ├─ motm/                      # homme du match
│  │  ├─ predictions/
│  │  ├─ privacy/                   # Mes données, mentions / confidentialité
│  │  └─ guide/                     # guide du président (1 page)
│  │     (chaque feature : components/, logic.ts, logic.test.ts, api.ts ou store.ts)
│  └─ test/setup.ts
├─ supabase/
│  ├─ config.toml
│  ├─ migrations/
│  │  ├─ 20261208000001_base_roles.sql
│  │  ├─ 20261208000002_members_invitations.sql
│  │  ├─ 20261208000003_matches_convocations.sql
│  │  ├─ …                          # une migration par module
│  │  └─ 20261208000099_storage.sql
│  ├─ seed.sql                      # données de démo fictives
│  └─ tests/*.test.sql              # pgTAP
├─ docs/PLAN.md
├─ README.md
└─ vite.config.ts · tsconfig.json · eslint.config.js · package.json
```

---

## 4. Version cadeau : données locales (IndexedDB)

| Clé | Contenu |
|---|---|
| `club-theme` | logo personnalisé (Blob), couleurs principale / secondaire / accent, nom, nom court, stade, championnat |
| `tactics` | effectif (nom, numéro, poste préféré), compos nommées (formation, positions x/y en % du terrain, titulaires, banc, capitaine, match lié) |
| `buvette-products` | produits (nom, prix en centimes, emoji, ordre, actif) — préremplis : bière, soft, café, chocolat chaud, sandwich, frites, crêpe |
| `buvette-sales` | ventes (horodatage, lignes, total, moyen de paiement, montant reçu, journée) |
| `member-card` | prénom, nom, rôle, catégorie, photo (Blob, facultative), numéro, jeton de carte aléatoire |
| `install-banner` | nombre de visites, date de fermeture (pour la pause de 30 jours) |

Le passage à la version club ne détruit rien : les données locales restent, et une synchronisation optionnelle (compos, bilans buvette) sera proposée à l'étape correspondante.

---

## 5. Version club : schéma de données Supabase

### 5.1 Types énumérés

```sql
app_role         : 'president' | 'dirigeant' | 'joueur' | 'supporter'
member_kind      : 'joueur' | 'dirigeant' | 'educateur' | 'supporter'
member_status    : 'disponible' | 'blesse' | 'suspendu'      -- aucune info médicale
availability     : 'present' | 'absent' | 'peut_etre'
match_status     : 'prevu' | 'joue' | 'reporte' | 'annule'
license_status   : 'a_faire' | 'demandee' | 'validee'
payment_method   : 'especes' | 'carte' | 'cheque' | 'virement'
news_status      : 'brouillon' | 'publie'                    -- « programmé » = publie + published_at futur
news_category    : 'resultats' | 'vie_du_club' | 'evenements' | 'jeunes' | 'partenaires'
```

### 5.2 Tables

Distinction clé : **`profiles` = un compte** (une adresse e-mail) ; **`members` = une personne du club**, avec ou sans compte. Cela permet de convoquer un joueur qui n'a pas encore installé l'app, et à un **parent** de gérer son enfant mineur sans que l'enfant ait de compte.

```sql
-- Réglages (une seule ligne, id = 1)
club_settings (
  id smallint pk check (id = 1),
  name, short_name, acronym text, founded_year int,
  stadium_name, stadium_address text,
  first_team_name, first_team_competition text,
  primary_color, secondary_color, accent_color text,       -- #RRGGBB, check regex
  logo_path text null,                                      -- bucket club ; null = logo par défaut
  facebook_url, instagram_url text null,
  motm_default_hours int default 48,
  motm_allow_self_vote bool default false,
  motm_supporters_can_vote bool default true,
  pred_points_exact int default 3, pred_points_result int default 1,
  updated_at timestamptz, updated_by uuid
)

-- Privé, inaccessible via l'API : e-mail du futur président (posé à la main, jamais dans le dépôt)
app_private.config ( key text pk, value text )

profiles (                                                  -- 1-1 avec auth.users
  id uuid pk → auth.users on delete cascade,
  first_name, last_name text,
  role app_role default 'supporter',
  created_at timestamptz
)

teams ( id, name 'Seniors A', category 'Seniors', format '11'|'8',
        default_competition text, sort_order int )

members (
  id uuid pk,
  profile_id uuid null → profiles unique,                   -- le compte de la personne elle-même
  first_name, last_name text,
  kind member_kind, team_id → teams null, category text,    -- « U15 », « Seniors »… pas de date de naissance
  is_minor bool default false,
  shirt_number int null, preferred_position text null,
  status member_status default 'disponible', status_until date null,
  member_number int unique (séquence),
  card_token uuid unique default gen_random_uuid(),         -- contenu du QR, aucune donnée en clair
  photo_path text null,                                     -- bucket privé members
  active bool default true, created_at
)

member_guardians ( member_id → members, profile_id → profiles, pk(member_id, profile_id) )

invitations (
  id, token text unique (aléatoire 32 octets), role app_role,
  member_id → members null,                                 -- relie le compte à une fiche existante
  created_by → profiles, expires_at, used_at null, used_by null
)

matches (
  id, team_id → teams, season text,                         -- '2026-2027'
  competition text, opponent text, is_home bool,
  meeting_at timestamptz, kickoff_at timestamptz,
  venue_name, venue_address text,                           -- préremplis Stade Pierre Malicet si domicile
  status match_status default 'prevu',
  score_for int null, score_against int null,
  scorers text null,                                        -- « Dupont (2), Martin » — pour le modèle d'actu
  created_by, created_at
)

match_callups   ( match_id, member_id, pk(match_id, member_id) )          -- joueurs convoqués
availabilities  ( match_id, member_id, response availability,
                  comment varchar(140) null, answered_by → profiles, updated_at,
                  pk(match_id, member_id) )
match_players   ( match_id, member_id, pk(...) )                          -- ont réellement joué (éligibles HDM)
lineups         ( id, match_id null, name, formation, data jsonb,         -- compos synchronisées (optionnel)
                  created_by, updated_at )

carpool_offers  ( id, match_id, driver_id → profiles, meeting_point text,  -- « Parking du stade »
                  departs_at timestamptz, seats int check (seats between 1 and 8), note varchar(140) )
carpool_seats   ( offer_id, member_id, booked_by → profiles, pk(offer_id, member_id),
                  unique (member_id, match_id via trigger) )               -- une seule voiture par passager et par match

dues (
  id, member_id, season, category text,
  amount_due_cents int, amount_paid_cents int,              -- maintenu par trigger depuis due_payments
  status text generated ('paye' | 'partiel' | 'non_paye'),
  license_status license_status default 'a_faire',
  medical_cert_provided bool default false,
  medical_cert_valid_until date null,                       -- rien d'autre : jamais le certificat ni d'info santé
  note varchar(140) null,                                   -- avertissement à l'écran : « pas d'info de santé »
  unique (member_id, season)
)
due_payments    ( id, due_id, amount_cents, method payment_method, paid_on date, recorded_by )
equipment_loans ( id, member_id, item text, size text null, loaned_on date, returned_on date null )

motm_polls ( match_id pk, opens_at, closes_at, allow_self_vote bool, supporters_can_vote bool, created_by )
motm_votes ( match_id, voter_id → profiles, candidate_id → members, created_at,
             pk(match_id, voter_id) )                       -- UN vote par compte, garanti par la clé primaire

predictions ( match_id, profile_id, score_for int, score_against int,
              points int null,                              -- écrit uniquement par trigger
              updated_at, pk(match_id, profile_id) )

news_articles (
  id, slug text unique, title, category news_category,
  excerpt text, content jsonb,                              -- document Tiptap
  cover_path, cover_alt text null,
  status news_status default 'brouillon',
  published_at timestamptz null,                            -- futur = programmé, aucun cron nécessaire
  pinned bool default false,
  image_consent bool default false,                         -- case « droit à l'image »
  author_id, created_at, updated_at
)
news_photos ( id, article_id on delete cascade, path, alt text, position int )

buvette_products ( id, name, price_cents, emoji, sort_order, active )      -- sync optionnelle
buvette_reports  ( id, day date, device_id text, summary jsonb, created_by, created_at,
                   unique(day, device_id) )                                -- bilans synchronisés
```

### 5.3 Fonctions et triggers

| Nom | Rôle |
|---|---|
| `current_app_role()`, `is_staff()`, `is_president()` | Lecture du rôle de `auth.uid()` (`security definer`, `stable`, `search_path = ''`) — base de toutes les politiques |
| `manages_member(member_id)` | Vrai si le compte est la personne elle-même **ou** un de ses responsables légaux |
| `handle_new_user()` (trigger sur `auth.users`) | Crée le profil ; s'il n'existe aucun président et que l'e-mail correspond à `app_private.config.president_email` → rôle `president` |
| `protect_profile_role()` (trigger) | Interdit de changer un rôle sauf au président ; interdit de retirer le dernier président |
| `accept_invitation(token)` | Vérifie validité/expiration, attribue le rôle, relie le compte à la fiche membre, marque l'invitation utilisée |
| `current_season()` | `'2026-2027'` (bascule au 1er juillet) |
| `match_attendance(match_id)` | Compteurs + liste présents/absents/peut-être/non-répondants (prénom + initiale), **sans les commentaires** pour les non-dirigeants |
| `book_seat(offer_id, member_id)` | Réservation avec verrou `FOR UPDATE` : impossible de dépasser le nombre de places |
| `enforce_prediction_lock()` (trigger) | Refuse insert/update/delete si `now() >= kickoff_at` ; remet `points` à null si l'utilisateur tente de l'écrire |
| `prediction_points(pf, pa, rf, ra, exact, result)` | Barème pur (miroir exact de `predictions/logic.ts`, mêmes cas de test) |
| `score_predictions()` (trigger sur `matches`) | Calcule les points quand le score final est saisi ou corrigé |
| `prediction_leaderboard(season, month?)` | Classement saison / mois, nom affiché = prénom + initiale |
| `cast_motm_vote(match_id, candidate_id)` | Vérifie fenêtre de vote, éligibilité du candidat (`match_players`), rôle autorisé, auto-vote |
| `motm_results(match_id)` / `motm_season_ranking(season)` | Résultats lisibles **uniquement après clôture** ; votes individuels jamais exposés |
| `check_news_consent()` (trigger) | Interdit de publier un article avec photo sans `image_consent = true` |
| `verify_member_card(token)` | Réservé aux dirigeants. Deux indicateurs : **« Membre valide — saison 2026-2027 »** (fiche active + inscrite pour la saison, c.-à-d. ligne `dues` de la saison) et **« Cotisation à jour »** / « Cotisation partielle » / « Cotisation non réglée » (statut de `dues`). Sinon motif de refus. |
| `export_my_data()` / `delete_my_account()` | Page « Mes données » (JSON) ; suppression du compte (cascade, fiches membres anonymisées si cotisations à conserver) |

### 5.4 Matrice des politiques RLS

Légende : **L** lire · **C** créer · **M** modifier · **S** supprimer · « propre » = ses lignes (ou celles d'un mineur dont on est responsable).

| Table | Visiteur (sans compte) | Supporter | Joueur | Dirigeant | Président |
|---|---|---|---|---|---|
| `club_settings` | L | L | L | L | L M |
| `profiles` | — | L/M propre (pas le rôle) | idem | L tous | L M tous (rôles) |
| `teams` | L | L | L | L C M S | L C M S |
| `members` | — | L propre | L propre (annuaire prénom + initiale via vue) | L C M | L C M S |
| `member_guardians` | — | L propre | L propre | L C S | L C S |
| `invitations` | — | — | — | L C S (rôles joueur/supporter) | L C S (tous rôles) |
| `matches` | L (calendrier public) | L | L | L C M S | L C M S |
| `match_callups`, `match_players` | — | L | L | L C S | L C S |
| `availabilities` | — | — | L C M propre, avant coup d'envoi | L C M tous | L C M tous |
| `lineups` | — | — | L | L C M S | L C M S |
| `carpool_offers` | — | L C, M S propre | idem | L C M S | L C M S |
| `carpool_seats` | — | L, C via `book_seat`, S propre/conducteur | idem | L C S | L C S |
| `dues`, `due_payments`, `equipment_loans` | — | — | — | L C M S | L C M S |
| `motm_polls` | — | L | L | L C M | L C M |
| `motm_votes` | — | L propre, C via `cast_motm_vote` (si autorisé) | L propre, C via fonction | idem | idem |
| `predictions` | — | L propre (autres après coup d'envoi), C M S propre avant coup d'envoi | idem | idem | idem |
| `news_articles`, `news_photos` | L si publié et `published_at <= now()` | idem | idem | L C M S tous | L C M S tous |
| `buvette_products` | — | — | — | L C M S | L C M S |
| `buvette_reports` | — | — | — | L C | L C S |

**Storage :**

| Bucket | Lecture | Écriture |
|---|---|---|
| `news` | publique | dirigeant, président |
| `club` (logo) | publique | président |
| `members` (photos de carte) | privée : la personne, ses responsables, dirigeants (URL signées) | la personne, dirigeants |

### 5.5 Tests RLS prévus (pgTAP, exécutés en CI)

- un visiteur ne voit pas un brouillon ni un article programmé dans le futur ;
- un joueur ne peut ni publier une actu, ni envoyer une photo dans `news`, ni changer le logo ;
- un joueur ne peut pas lire `dues` / `due_payments` / `equipment_loans` ;
- un joueur ne peut pas se donner le rôle dirigeant ; un dirigeant ne peut pas créer de président ;
- deuxième vote homme du match → refusé ; vote hors fenêtre → refusé ; auto-vote refusé si l'option est désactivée ;
- pronostic créé/modifié/supprimé après le coup d'envoi → refusé ; modification du pronostic d'un autre → refusée ; écriture directe de `points` → ignorée ;
- réservation de covoiturage au-delà des places → refusée ;
- un joueur ne peut pas répondre à la convocation d'un autre joueur (sauf s'il en est le responsable légal) ;
- les commentaires de disponibilité ne sont visibles que de leur auteur et des dirigeants.

---

## 6. Points techniques importants (et décisions associées)

1. **Connexion sur iPhone avec l'app installée.** Sur iOS, l'app installée et Safari ne partagent **pas** la session : un lien magique ouvert depuis Mail se connecte dans Safari, pas dans l'app. → L'e-mail contiendra **le lien et un code à 6 chiffres** ; l'app propose « Saisir le code reçu ». Simple et fiable partout.
2. **Lien magique + routage par hash.** Supabase en mode implicite place les jetons dans le `#`, ce qui entre en conflit avec le routeur. → Flux **PKCE** (`?code=` dans la requête), puis retour vers la page d'origine.
3. **E-mails Supabase.** Le serveur d'e-mail intégré de l'offre gratuite est limité à quelques envois par heure : insuffisant pour un club. → Le README expliquera la configuration d'un **SMTP gratuit** (ex. Brevo, 300 e-mails/jour).
4. **Mise en pause Supabase.** Un projet gratuit inactif 7 jours est suspendu (trêve hivernale !). → Workflow `keepalive.yml` hebdomadaire.
5. **Lighthouse.** La catégorie « PWA » a été retirée de Lighthouse (v12). → Vérification par le panneau *Application › Manifest* de Chrome (critères d'installabilité), le rapport PWABuilder, et une check-list manuelle Android/iPhone fournie à l'étape 2 bis.
6. **Logo SVG.** Le prompt mentionne `logo-fc-bogny.svg`, mais seuls des PNG sont fournis. Vectoriser le joueur dessiné au trait n'aurait pas de sens. → Logo complet = **PNG fourni** ; je dessine à la main l'**écusson simplifié en SVG** (favicon, en-tête en petit, icônes ≤ 48 px).
7. **Icône PWA et logo personnalisé.** L'icône installée vient de `public/` et ne change qu'au prochain déploiement (limite du manifest) — expliqué dans les réglages et le README.
8. **Fuseau horaire.** Toutes les dates en `timestamptz`, affichées en `Europe/Paris` ; le verrou des pronostics compare `now()` côté base.
9. **Saison.** Bascule au 1er juillet : aujourd'hui → « 2026-2027 ».
10. **Base path.** `base: '/fc-bogny/'` par défaut, surchargeable par `VITE_BASE` (domaine personnalisé possible plus tard). `start_url`, `scope` et raccourcis du manifest suivent cette valeur.

---

## 7. Écrans et navigation

**Barre du bas (mobile)** — version cadeau : Accueil · Compo · Buvette · Ma carte · Plus. Version club : Accueil · Matchs · Actus · Ma carte · Plus.
« Plus » regroupe : Installer l'app, Réglages du club, Cotisations (dirigeants), Pronostics, Homme du match, Guide, Mes données, Mentions.

| Route | Écran |
|---|---|
| `#/` | Accueil |
| `#/installer` · `#/installer/affiche` | Page d'installation · affiche A4 |
| `#/compo` · `#/compo/:id` | Liste des compos · tableau tactique |
| `#/buvette` · `#/buvette/bilan` · `#/buvette/produits` | Caisse · bilan · produits |
| `#/carte` · `#/verifier/:token` | Ma carte · vérification QR |
| `#/reglages` | Réglages du club |
| `#/connexion` · `#/invitation/:token` | Connexion · acceptation d'invitation |
| `#/matchs` · `#/match/:id` · `#/match/:id/covoiturage` · `#/match/:id/homme-du-match` | Matchs, convocation, covoiturage, vote |
| `#/actus` · `#/actus/:slug` · `#/actus/nouvelle` · `#/actus/:slug/modifier` | Actualités |
| `#/cotisations` | Cotisations et licences |
| `#/pronostics` | Pronostics et classements |
| `#/mes-donnees` · `#/confidentialite` · `#/guide` | RGPD et guide |

---

## 8. Livrables par étape (rappel du découpage)

| Étape | Livrable | Comment tester |
|---|---|---|
| 2 | Socle, thème, accueil, CI + déploiement Pages | `npm run dev`, URL GitHub Pages |
| 2 bis | PWA complète, `/installer`, bannière, partage, affiche | Check-list sur vrai Android + vrai iPhone |
| 3 | Logo et couleurs en local (palette auto, contraste, réinitialisation) | Changer le logo, recharger, passer hors ligne |
| 4 | Tableau tactique + export PNG + partage | Glisser à la main et à la souris, exporter, partager sur WhatsApp |
| 5 | Buvette hors ligne + bilan + CSV | Mode avion, ventes, bilan, ouverture du CSV dans Excel |
| 6 | Carte de membre locale + QR | Génération, reflet, affichage hors ligne |
| 7 → 16 | Version club, module par module | Tests pgTAP + scénarios manuels décrits à chaque point d'étape |
