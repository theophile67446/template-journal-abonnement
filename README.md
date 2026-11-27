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
| `next-abonnement-numerique` | Portail abonné (lecture des éditions, espace abonné, admin abonnements) | Next.js | 3000 |
| `strapi-abonnement-numerique` | API des abonnements (contenus, abonnés, campagnes, WhatsApp/e-mail) | Strapi | 1337 |
| `next-journal-numerique` | Site éditorial Cameroon Tribune (public, i18n) | Next.js | 3000 |
| `strapi-journal-numerique` | API éditoriale (articles, breaking news, campagnes sponsorisées) | Strapi | 1337 |
| `react-dashboard-journal-numerique` | Back-office custom du site CT | Next.js | 3001 |
| `expo-abonnement-numerique` | Application mobile abonnés | Expo / React Native | 8081 |

## Arborescence

```
template-journal/
├── next-abonnement-numerique/         # Front abonné (Next.js)
├── strapi-abonnement-numerique/       # API abonnements (Strapi)
├── next-journal-numerique/            # Site éditorial (Next.js)
├── strapi-journal-numerique/          # API éditoriale (Strapi)
├── react-dashboard-journal-numerique/ # Back-office custom (Next.js)
├── expo-abonnement-numerique/         # Application mobile (Expo)
├── docs/                  # Cahiers des charges, plans, audits
│   └── ct/                # Documentation du site éditorial
├── deploy/                # Compose, nginx et guides de déploiement
│   └── ct/
├── scripts/               # Scripts d'exploitation (VPS, builds, seeds)
│   └── ct/
└── package.json           # Raccourcis de lancement (pas de workspaces)
```

Le monorepo n'utilise **pas** de workspaces : chaque application conserve son propre `package-lock.json`.

## Prérequis

- **Node.js 20 → 24** (contrainte des back-offices Strapi)
- **npm** (toutes les applications)
- **Docker** (déploiement, bases de données locales)
- Pour le mobile : **Expo Go** ou un SDK Android/iOS

## Installation

Les dépendances ne sont pas versionnées. À la racine de chaque application :

```powershell
# Applications npm (Next.js, Strapi, Expo)
npm install
```

## Variables d'environnement

Les fichiers `.env` et `.env.local` ont été copiés **localement uniquement** : ils contiennent des secrets (clés Strapi, Firebase, WhatsApp Cloud API, SMTP, R2) et sont exclus du dépôt par [.gitignore](C:/beonweb/template-journal/.gitignore).

Seuls les `.env.example` sont versionnés. Après un clone, recréer les fichiers :

```powershell
Copy-Item next-abonnement-numerique\.env.example next-abonnement-numerique\.env.local
Copy-Item strapi-abonnement-numerique\.env.example strapi-abonnement-numerique\.env
Copy-Item strapi-journal-numerique\.env.example strapi-journal-numerique\.env
```

## Démarrage rapide

Depuis la racine :

```powershell
npm run dev:next-abonnement    # portail abonné  → http://localhost:3000
npm run dev:strapi-abonnement  # API abonnements → http://localhost:1337
npm run dev:next-journal       # site éditorial  → http://localhost:3000
npm run dev:strapi-journal     # API éditoriale  → http://localhost:1337
npm run dev:react-dashboard    # back-office     → http://localhost:3001
npm run dev:expo-abonnement    # Expo
```

Les services se connectent entre eux par HTTP : lancer l'API Strapi correspondante avant l'application front qui la consomme.

## Tests et vérifications

```powershell
npm --prefix next-abonnement-numerique run test:all      # types + tests unitaires (Vitest)
npm --prefix next-abonnement-numerique run lint
npm --prefix strapi-abonnement-numerique run test:catalog
npm --prefix strapi-journal-numerique run test:display-rules
npm --prefix strapi-journal-numerique run test:lifecycle-rules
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
