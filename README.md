# template-journal-abonnement

Monorepo (clone évolutif) de la plateforme **Cameroon Tribune / SOPECAM** : abonnements numériques, site éditorial, back-offices Strapi, application mobile et outils de déploiement.

> Ce dépôt est une copie de travail destinée à faire évoluer la plateforme autrement que les dépôts d'origine. Chaque application conserve son code, ses scripts et ses propres `.gitignore`.

## Sommaire

- [Applications](#applications)
- [Arborescence](#arborescence)
- [Prérequis](#prérequis)
- [Installation](#installation)
- [Variables d'environnement](#variables-denvironnement)
- [Démarrage rapide](#démarrage-rapide)
- [Tests et vérifications](#tests-et-vérifications)
- [Déploiement](#déploiement)
- [Documentation](#documentation)

## Applications

| Dossier | Rôle | Stack | Port dev |
|---|---|---|---|
| `abonnement` | Portail abonné (lecture des éditions, espace abonné, admin abonnements) | Next.js | 3000 |
| `back-abonnement` | API des abonnements (contenus, abonnés, campagnes, WhatsApp/e-mail) | Strapi | 1337 |
| `front-ct` | Site éditorial Cameroon Tribune (public, i18n) | Next.js | 3000 |
| `back-ct` | API éditoriale (articles, breaking news, campagnes sponsorisées) | Strapi | 1337 |
| `custom-back-ct` | Back-office custom du site CT | Next.js | 3001 |
| `mobile-ab-ct` | Application mobile abonnés | Expo / React Native | 8081 |
| `sopecam-promote` | Plateforme de promotion / offres SOPECAM | Vite + Express (tRPC/Drizzle) | 5173 / 3000 |
| `Journal-main` | Plateforme journal autonome (éditions, invités) | Next.js + Prisma + Supabase | 3000 |
| `cameroon-tribune` | Variante historique « Manus » (client/server/shared) | Vite + Express | 5173 |
| `abonnement-ct-main` | Variante historique « Manus » du portail abonnement | Vite + Express | 5173 |

Les deux dossiers `cameroon-tribune` et `abonnement-ct-main` sont des prototypes conservés pour référence ; ils ne sont pas appelés par les applications actives.

## Arborescence

```
template-journal/
├── abonnement/            # Front abonné (Next.js)
├── back-abonnement/       # API abonnements (Strapi)
├── front-ct/              # Site éditorial CT (Next.js)
├── back-ct/               # API éditoriale CT (Strapi)
├── custom-back-ct/        # Back-office custom (Next.js)
├── mobile-ab-ct/          # Application mobile (Expo)
├── sopecam-promote/       # Plateforme promotion SOPECAM
├── Journal-main/          # Plateforme journal autonome
├── cameroon-tribune/      # Prototype Manus (référence)
├── abonnement-ct-main/    # Prototype Manus (référence)
├── docs/                  # Cahiers des charges, plans, audits
│   └── ct/                # Documentation du site éditorial
├── deploy/                # Compose, nginx et guides de déploiement
│   └── ct/
├── scripts/               # Scripts d'exploitation (VPS, builds, seeds)
│   └── ct/
└── package.json           # Raccourcis de lancement (pas de workspaces)
```

Le monorepo n'utilise **pas** de workspaces npm/pnpm : chaque application conserve son gestionnaire et son fichier de verrouillage (`package-lock.json` ou `pnpm-lock.yaml`).

## Prérequis

- **Node.js 20 → 24** (contrainte des back-offices Strapi)
- **npm** (applications Next.js / Strapi) et **pnpm** pour `sopecam-promote`, `cameroon-tribune`, `abonnement-ct-main`
- **Docker** (déploiement, bases de données locales)
- Pour le mobile : **Expo Go** ou un SDK Android/iOS

## Installation

Les dépendances ne sont pas versionnées. À la racine de chaque application :

```powershell
# Applications npm (Next.js, Strapi, Expo)
npm install

# Prototypes / sopecam (pnpm)
pnpm install

# Journal-main (Next.js + Prisma)
npm install
npm run prisma:generate
```

## Variables d'environnement

Les fichiers `.env` et `.env.local` ont été copiés **localement uniquement** : ils contiennent des secrets (clés Strapi, Firebase, WhatsApp Cloud API, SMTP, R2) et sont exclus du dépôt par [.gitignore](C:/beonweb/template-journal/.gitignore).

Seuls les `.env.example` sont versionnés. Après un clone, recréer les fichiers :

```powershell
Copy-Item abonnement\.env.example abonnement\.env.local
Copy-Item back-abonnement\.env.example back-abonnement\.env
Copy-Item back-ct\.env.example back-ct\.env
```

## Démarrage rapide

Depuis la racine :

```powershell
npm run dev:abonnement        # portail abonné  → http://localhost:3000
npm run dev:back-abonnement   # API abonnements → http://localhost:1337
npm run dev:front-ct          # site CT         → http://localhost:3000
npm run dev:back-ct           # API éditoriale  → http://localhost:1337
npm run dev:custom-back-ct    # back-office     → http://localhost:3001
npm run dev:mobile            # Expo
npm run dev:journal           # plateforme journal
npm run dev:sopecam           # plateforme promotion
```

Les services se connectent entre eux par HTTP : lancer l'API Strapi correspondante avant l'application front qui la consomme.

## Tests et vérifications

```powershell
npm --prefix abonnement run test:all      # types + tests unitaires (Vitest)
npm --prefix abonnement run lint
npm --prefix back-abonnement run test:catalog
npm --prefix back-ct run test:display-rules
npm --prefix back-ct run test:lifecycle-rules
npm --prefix sopecam-promote run check
```

## Déploiement

Les fichiers d'infrastructure sont regroupés dans [`deploy/`](C:/beonweb/template-journal/deploy) :

- `docker-compose.vps.yml` — orchestration VPS
- `nginx.vps.conf` — reverse proxy
- `deploy/ct/` — compose, nginx et procédure du back-office custom

Chaque application contient également son `Dockerfile` et ses scripts de build. Les archives `.tgz` de déploiement ne sont pas versionnées.

## Documentation

- [`docs/`](C:/beonweb/template-journal/docs) — cahiers des charges (i18n, contact/archives/newsletter, kiosque, articles/home en continu), plans de test, audits de sécurité et de synchronisation
- [`docs/ct/`](C:/beonweb/template-journal/docs/ct) — documentation fonctionnelle du site éditorial (articles sponsorisés, breaking news, landing SOPECAM)
- `deploy/ct/README.md` — procédure de déploiement du back-office
- Chaque application possède son propre `README.md`, `CONTEXT.md` et ses règles d'agent (`.clinerules`, `.cursorrules`, `AGENTS.md`).

## Licence

Contenus et code propriétaires SOPECAM / Cameroon Tribune.
