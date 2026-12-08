# L'app du FC Bogny-sur-Meuse

Application web (installable sur téléphone) du **FC Bogny-sur-Meuse**, club de football des Ardennes fondé en 1906.

👉 **Ouvrir l'app : https://florian-gaudin.github.io/fc-bogny/**

> Ce README sera complété au fil des étapes (installation sur téléphone, comptes, guide du président).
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

### Déploiement

Chaque `push` sur `main` lance [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) : lint, tests, build, puis publication sur GitHub Pages.

Secrets GitHub requis (*Settings → Secrets and variables → Actions*) :

| Secret | Valeur |
|---|---|
| `VITE_SUPABASE_URL` | URL du projet Supabase |
| `VITE_SUPABASE_ANON_KEY` | Clé « publishable » (`sb_publishable_…`) |

Le workflow [`keepalive.yml`](.github/workflows/keepalive.yml) interroge la base deux fois par semaine : un projet Supabase gratuit inactif pendant 7 jours est sinon mis en pause.
