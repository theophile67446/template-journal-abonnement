# Guide de Contribution — Cameroon Tribune Numérique

**Référence** : CT-DOC-DEV-004  
**Version** : 1.0  
**Date** : Mai 2026

---

## Table des matières

1. [Prérequis environnement](#1-prérequis-environnement)
2. [Installation locale](#2-installation-locale)
3. [Structure du dépôt](#3-structure-du-dépôt)
4. [Conventions de code](#4-conventions-de-code)
5. [Workflow Git](#5-workflow-git)
6. [Commits — Convention](#6-commits--convention)
7. [Template Pull Request](#7-template-pull-request)
8. [Tests](#8-tests)
9. [Déploiement manuel (VPS)](#9-déploiement-manuel-vps)
10. [Variables d'environnement](#10-variables-denvironnement)
11. [Commandes utiles](#11-commandes-utiles)
12. [Résolution de problèmes courants](#12-résolution-de-problèmes-courants)

---

## 1. Prérequis environnement

### Outils requis

| Outil | Version minimale | Vérification |
|---|---|---|
| Node.js | 20.x LTS | `node --version` |
| npm | 10.x | `npm --version` |
| Docker Desktop | 4.x | `docker --version` |
| Git | 2.40+ | `git --version` |
| VS Code (recommandé) | — | — |

### Extensions VS Code recommandées

```json
{
  "recommendations": [
    "dbaeumer.vscode-eslint",
    "esbenp.prettier-vscode",
    "bradlc.vscode-tailwindcss",
    "ms-vscode.vscode-typescript-next",
    "prisma.prisma",
    "ms-azuretools.vscode-docker"
  ]
}
```

---

## 2. Installation locale

### 2.1 Cloner le dépôt

```bash
# Frontend CT
git clone https://github.com/theophile67446/next-journal-numerique.git
cd next-journal-numerique

# Backend CT
git clone https://github.com/theophile67446/strapi-journal-numerique.git
cd strapi-journal-numerique
```

### 2.2 Installer les dépendances

```bash
# Frontend
cd next-journal-numerique
npm install

# Backend
cd ../strapi-journal-numerique
npm install
```

### 2.3 Configurer les variables d'environnement

```bash
# Frontend
cp .env.example .env.local
# Éditer .env.local avec les valeurs de développement

# Backend
cp .env.example .env
# Éditer .env avec les valeurs de développement
```

Voir [Section 10](#10-variables-denvironnement) pour le détail des variables.

### 2.4 Lancer en développement

**Option A — Local sans Docker :**

```bash
# Terminal 1 : Backend Strapi
cd strapi-journal-numerique
npm run develop
# Strapi démarre sur http://localhost:1337
# Admin : http://localhost:1337/admin

# Terminal 2 : Frontend Next.js
cd next-journal-numerique
npm run dev
# Next.js démarre sur http://localhost:3000
```

**Option B — Docker Compose local :**

```bash
docker compose -f docker-compose.dev.yml up -d
```

### 2.5 Créer le premier admin Strapi

Au premier démarrage, aller sur `http://localhost:1337/admin` et créer un compte administrateur.

---

## 3. Structure du dépôt

### 3.1 Frontend — `next-journal-numerique/`

```
next-journal-numerique/
├── src/
│   ├── app/                    # App Router Next.js 15
│   │   ├── (public)/           # Routes publiques
│   │   │   ├── page.tsx        # Page d'accueil
│   │   │   ├── articles/       # Articles
│   │   │   ├── rubrique/       # Rubriques
│   │   │   ├── kiosque/        # Kiosque numérique
│   │   │   ├── gouvernement/   # Section gouvernement
│   │   │   ├── personnalites/  # Personnalités
│   │   │   ├── multimedia/     # Multimédia
│   │   │   ├── emplois/        # Emplois
│   │   │   └── ...
│   │   ├── (auth)/             # Routes authentification
│   │   ├── layout.tsx          # Layout racine
│   │   └── globals.css         # Styles globaux
│   ├── components/
│   │   ├── ui/                 # Composants UI génériques
│   │   ├── shared/             # Header, Footer, Navigation
│   │   ├── articles/           # Composants articles
│   │   ├── kiosque/            # Composants kiosque
│   │   └── ...
│   ├── hooks/                  # Custom hooks React
│   ├── lib/                    # Utilitaires, clients API
│   │   ├── strapi.ts           # Client Strapi
│   │   └── utils.ts            # Fonctions utilitaires
│   └── types/                  # Types TypeScript
├── public/                     # Assets statiques
├── .env.local                  # Variables locales (gitignore)
├── .env.example                # Template variables
├── next.config.ts              # Config Next.js
├── tailwind.config.ts          # Config Tailwind CSS
├── tsconfig.json               # Config TypeScript
└── Dockerfile                  # Build production
```

### 3.2 Backend — `strapi-journal-numerique/`

```
strapi-journal-numerique/
├── src/
│   ├── api/                    # Content types (21 au total)
│   │   ├── article/
│   │   │   ├── content-types/  # Schéma JSON
│   │   │   ├── controllers/    # Logique métier personnalisée
│   │   │   ├── routes/         # Définition des routes
│   │   │   └── services/       # Services métier
│   │   └── ...
│   ├── extensions/             # Extensions plugins Strapi
│   └── index.ts                # Point d'entrée Strapi
├── config/
│   ├── api.ts                  # Config REST (pagination)
│   ├── database.ts             # Config MySQL
│   ├── middlewares.ts          # Middlewares
│   ├── plugins.ts              # CKEditor
│   └── server.ts               # Serveur HTTP
├── .env                        # Variables locales (gitignore)
├── .env.example                # Template variables
└── Dockerfile                  # Build production
```

---

## 4. Conventions de code

### 4.1 TypeScript

- **Strict mode** activé — pas de `any` sans justification
- Types explicites pour les props de composants
- Interfaces préférées aux types pour les objets

```typescript
// Bien
interface ArticleCardProps {
  title: string;
  slug: string;
  isPremium: boolean;
  coverUrl?: string;
}

// À éviter
const ArticleCard = (props: any) => { ... }
```

- Toujours typer les retours de fonctions non triviales
- Utiliser les types Strapi générés dans `src/types/`

### 4.2 Composants React

- **Composants fonctionnels** uniquement — pas de class components
- Un composant par fichier
- Nommage en `PascalCase` pour les composants, `camelCase` pour les hooks
- Hooks custom préfixés `use` : `useEditions()`, `useArticle()`

```typescript
// Bon pattern — chargement sécurisé
function KioskHeader({ editions }: { editions: KiosqueEdition[] }) {
  const latest = editions[0];
  if (!latest) return null;
  
  return (
    <img src={latest.coverUrl} alt={latest.title} />
  );
}
```

### 4.3 Nommage des fichiers

| Type | Convention | Exemple |
|---|---|---|
| Pages (App Router) | `page.tsx` | `app/articles/page.tsx` |
| Layouts | `layout.tsx` | `app/(public)/layout.tsx` |
| Composants | `PascalCase.tsx` | `ArticleCard.tsx` |
| Hooks | `useCamelCase.ts` | `useEditions.ts` |
| Utilitaires | `camelCase.ts` | `strapiUtils.ts` |
| Types | `PascalCase.ts` | `StrapiTypes.ts` |

### 4.4 Tailwind CSS

- Classes utilitaires Tailwind uniquement — pas de CSS inline
- Breakpoints mobiles en premier : `sm:`, `md:`, `lg:`, `xl:`
- Couleurs du projet en variables Tailwind :

```javascript
// tailwind.config.ts
colors: {
  'ct-green': '#0A8A43',
  'ct-red': '#F21F26',
  'ct-dark': '#121826',
  'ct-gray': '#6B7280',
}
```

### 4.5 Fetch et données

- **Server Components** pour les données initiales (SEO, performance)
- **Client Components** uniquement si nécessaire (interactivité, état)
- Toujours gérer les états `loading` et `error`
- Toujours vérifier `array[0]` avant d'accéder à ses propriétés

```typescript
// Pattern sécurisé — toujours vérifier avant d'accéder
{editions.length > 0 && (
  <EditionCover edition={editions[0]} />
)}

// Ou avec optional chaining
<img src={editions[0]?.coverUrl ?? '/placeholder.jpg'} alt="Couverture" />
```

### 4.6 Imports

Ordre des imports :
1. Node modules externes
2. Composants internes (chemin absolu via alias `@/`)
3. Types
4. Assets (images, styles)

```typescript
import { useState, useEffect } from 'react';
import axios from 'axios';

import ArticleCard from '@/components/articles/ArticleCard';
import { useArticles } from '@/hooks/useArticles';

import type { Article } from '@/types/strapi';
```

### 4.7 Commentaires

- Minimiser les commentaires — le code doit être auto-documenté
- Commenter uniquement le **pourquoi**, jamais le **quoi**
- Pas de commentaires TODO en production — ouvrir une issue GitHub

---

## 5. Workflow Git

### 5.1 Branches

```
main                    ← Production (protégée)
└── develop             ← Intégration (base de toutes les features)
    ├── feature/xxx     ← Nouvelle fonctionnalité
    ├── fix/xxx         ← Correction de bug
    ├── hotfix/xxx      ← Correction urgente (depuis main)
    ├── refactor/xxx    ← Refactorisation
    └── docs/xxx        ← Documentation
```

**Convention de nommage :**

```bash
feature/kiosque-pdf-reader
feature/gouvernement-organigramme
fix/article-cover-undefined
fix/paywall-redirect-loop
hotfix/breaking-news-display
refactor/api-client-typescript
docs/api-documentation
```

### 5.2 Flux de travail standard

```bash
# 1. Partir toujours de develop à jour
git checkout develop
git pull origin develop

# 2. Créer sa branche
git checkout -b feature/ma-fonctionnalite

# 3. Travailler, commiter régulièrement
git add src/components/MonComposant.tsx
git commit -m "feat(kiosque): add PDF reader component"

# 4. Pousser la branche
git push origin feature/ma-fonctionnalite

# 5. Ouvrir une Pull Request vers develop sur GitHub

# 6. Après review et merge, supprimer la branche locale
git checkout develop
git pull origin develop
git branch -d feature/ma-fonctionnalite
```

### 5.3 Hotfix (bug critique en production)

```bash
# 1. Partir de main
git checkout main
git pull origin main
git checkout -b hotfix/description-du-bug

# 2. Corriger, commiter
git commit -m "fix(article): guard undefined coverUrl before render"

# 3. PR vers main ET vers develop
# Merger dans main → déployer en production
# Backporter dans develop pour ne pas perdre le fix
```

### 5.4 Règles de protection de branche

- **`main`** : Protection totale — PR obligatoire, 1 approbation minimum, CI verte
- **`develop`** : PR obligatoire, 1 approbation minimum
- Pas de push direct sur `main` ou `develop`
- Force push interdit sur toutes les branches partagées

---

## 6. Commits — Convention

Format : **Conventional Commits** (https://www.conventionalcommits.org)

```
<type>(<scope>): <description courte>

[corps optionnel — explication du pourquoi]

[footer optionnel — références issues]
```

### 6.1 Types de commits

| Type | Usage |
|---|---|
| `feat` | Nouvelle fonctionnalité |
| `fix` | Correction de bug |
| `refactor` | Refactorisation sans ajout/suppression de comportement |
| `style` | Changements de style (CSS, Tailwind) — pas de logique |
| `docs` | Documentation uniquement |
| `test` | Ajout ou modification de tests |
| `chore` | Tâches de maintenance (dépendances, config) |
| `perf` | Amélioration de performance |
| `ci` | Configuration CI/CD |

### 6.2 Scopes du projet

| Scope | Périmètre |
|---|---|
| `article` | Module articles |
| `kiosque` | Kiosque numérique |
| `gouvernement` | Section gouvernement |
| `personnalites` | Personnalités & Fact-Check |
| `multimedia` | Multimédia |
| `emplois` | Emplois & Appels d'offres |
| `auth` | Authentification et session |
| `subscription` | Abonnements et paywall |
| `api` | Client API et hooks |
| `ui` | Composants UI génériques |
| `layout` | Header, Footer, Navigation |
| `strapi` | Configuration et schémas backend |
| `docker` | Dockerfiles et docker-compose |
| `nginx` | Configuration Nginx |

### 6.3 Exemples

```bash
# Fonctionnalité
git commit -m "feat(kiosque): add PDF viewer with page navigation"

# Bug fix
git commit -m "fix(article): guard undefined coverUrl before render"

# Breaking change (!)
git commit -m "feat(api)!: migrate from id to documentId in all Strapi v5 calls"

# Multi-lignes
git commit -m "fix(subscription): prevent TypeError when editions load async

EDITIONS[0] is undefined during the first render while useEditions()
resolves. Guard added to avoid accessing .coverUrl on undefined.

Closes #47"

# Documentation
git commit -m "docs(api): add DOCUMENTATION_API.md with all endpoints"

# Maintenance
git commit -m "chore(deps): upgrade Next.js 15.2.4 → 15.2.6"
```

### 6.4 Règles de commit

- Message en **anglais** pour les commits (body peut être en français)
- Description courte ≤ 72 caractères
- Description à l'impératif présent : "add feature" pas "added feature"
- Pas de point final
- Un commit = une modification logique atomique
- Ne jamais commiter de fichiers `.env` ou secrets

---

## 7. Template Pull Request

### 7.1 Template de description

Créer le fichier `.github/pull_request_template.md` avec :

```markdown
## Description

<!-- Décris ce que fait cette PR en 2-3 phrases -->

## Type de changement

- [ ] Nouvelle fonctionnalité (`feat`)
- [ ] Correction de bug (`fix`)
- [ ] Refactorisation (`refactor`)
- [ ] Documentation (`docs`)
- [ ] Style/UI (`style`)
- [ ] Performance (`perf`)
- [ ] Maintenance (`chore`)

## Ticket(s) associé(s)

Closes #___

## Captures d'écran / Démo

<!-- Pour les changements UI, ajouter des captures avant/après -->

## Checklist

- [ ] Code lié à l'issue mentionnée
- [ ] Tests ajoutés ou mis à jour
- [ ] Pas d'erreurs TypeScript (`npm run type-check`)
- [ ] Pas de `console.log` oublié
- [ ] Documentation mise à jour si nécessaire
- [ ] Variables d'environnement documentées si ajoutées
- [ ] Pas de secrets dans le code

## Notes pour le reviewer

<!-- Informations importantes, contexte, points d'attention -->
```

### 7.2 Règles de review

**Reviewer :**
- Vérifier la logique métier, pas juste le style
- Approuver seulement si tout est compris
- Commenter les lignes spécifiques avec suggestions concrètes
- Ne pas bloquer sur du style si ESLint/Prettier passent

**Auteur :**
- Répondre à tous les commentaires avant de re-demander une review
- Ne pas force-push une branche en cours de review
- Résoudre les conversations résolues uniquement
- Garder les PRs ≤ 400 lignes de diff si possible

---

## 8. Tests

### 8.1 Vérification TypeScript

```bash
# Frontend
cd next-journal-numerique
npx tsc --noEmit

# Backend
cd strapi-journal-numerique
npx tsc --noEmit
```

### 8.2 Linting

```bash
# Frontend
npm run lint

# Correction automatique
npm run lint -- --fix
```

### 8.3 Build de vérification

Avant toute PR ou déploiement, vérifier que le build passe :

```bash
# Frontend
npm run build
# Doit terminer sans erreur

# Backend
npm run build
```

### 8.4 Tests manuels obligatoires

Avant de soumettre une PR touchant :

| Module | Tests requis |
|---|---|
| **Articles** | Chargement liste, article standard, article premium (paywall), article inexistant (404) |
| **Kiosque** | Chargement liste, affichage couverture, tentative accès PDF sans abonnement |
| **Gouvernement** | Liste personnalités, profil d'une personnalité, mandats |
| **Recherche** | Recherche vide, résultats, aucun résultat |
| **Authentification** | Connexion réussie, connexion échouée, déconnexion |
| **Abonnement** | Affichage plans, saisie code promo valide/invalide |
| **Mobile** | Toutes les pages en vue mobile (375px) |

### 8.5 Tests de régression

Après toute modification du Header/Footer/Navigation :
- Vérifier toutes les pages principales
- Vérifier le menu mobile (hamburger)
- Vérifier les liens de navigation

---

## 9. Déploiement manuel (VPS)

> **Rappel** : GitHub Actions est désactivé (limite de facturation). Le déploiement se fait manuellement via SSH.

### 9.1 Connexion VPS

```bash
ssh user@srv1603650.hstgr.cloud
# ou via clé SSH configurée
ssh -i ~/.ssh/ct_key root@srv1603650.hstgr.cloud
```

### 9.2 Déploiement Frontend

```bash
# Sur le VPS
cd /tmp

# Cloner ou mettre à jour les sources
git clone https://github.com/theophile67446/next-journal-numerique.git next-journal-numerique-update
# ou si déjà cloné :
cd next-journal-numerique-update && git pull origin main && cd ..

# Construire l'image Docker
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  -t ghcr.io/theophile67446/next-journal-numerique:latest \
  ./next-journal-numerique-update

# Redémarrer le conteneur sans couper les autres
cd /opt/ct
docker compose up -d --no-deps next-journal-numerique
```

### 9.3 Déploiement Backend

```bash
# Sur le VPS
cd /tmp
git clone https://github.com/theophile67446/strapi-journal-numerique.git strapi-journal-numerique-update
# ou : cd strapi-journal-numerique-update && git pull origin main && cd ..

# Construire l'image
docker build \
  -t ghcr.io/theophile67446/strapi-journal-numerique:latest \
  ./strapi-journal-numerique-update

# Redémarrer Strapi
cd /opt/ct
docker compose up -d --no-deps strapi-journal-numerique
```

### 9.4 Déploiement Nginx (config uniquement)

```bash
# Éditer la config nginx sur le VPS
nano /opt/ct/nginx.conf

# Vérifier la syntaxe
docker exec ct-nginx-1 nginx -t

# Recharger sans interruption
docker exec ct-nginx-1 nginx -s reload
```

### 9.5 Vérification post-déploiement

```bash
# État des conteneurs
docker ps

# Logs en temps réel
docker logs -f ct-next-journal-numerique-1
docker logs -f ct-strapi-journal-numerique-1

# Test de l'API
curl -s https://srv1603650.hstgr.cloud:1338/api/articles?pagination[limit]=1 | jq '.meta'

# Test du frontend
curl -s -o /dev/null -w "%{http_code}" https://srv1603650.hstgr.cloud:444
# Doit retourner 200
```

### 9.6 Rollback

```bash
# Lister les images disponibles
docker images | grep blog-ct

# Revenir à une image précédente (si taguée)
docker tag ghcr.io/theophile67446/next-journal-numerique:v1.2.0 ghcr.io/theophile67446/next-journal-numerique:latest
cd /opt/ct && docker compose up -d --no-deps next-journal-numerique
```

> **Bonne pratique** : Taguer les images avant chaque déploiement :  
> `docker tag ghcr.io/theophile67446/next-journal-numerique:latest ghcr.io/theophile67446/next-journal-numerique:v$(date +%Y%m%d-%H%M)`

---

## 10. Variables d'environnement

### 10.1 Frontend — `.env.local` (développement)

```env
# URL du backend Strapi (Server-side uniquement — jamais exposée au navigateur)
STRAPI_URL=http://localhost:1337

# URL publique du backend (baked au build — utilisée dans le navigateur)
NEXT_PUBLIC_STRAPI_URL=http://localhost:1337

# Token d'API Strapi (lecture publique — droits limités)
STRAPI_API_TOKEN=votre_token_ici

# URL du site de l'abonnement (pour les redirections cross-site)
NEXT_PUBLIC_SUBSCRIPTION_URL=http://localhost:3001

# Domaine partagé pour les cookies de session
NEXT_PUBLIC_COOKIE_DOMAIN=localhost
```

### 10.2 Frontend — Variables de production (Docker build ARG)

```dockerfile
ARG NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338
```

> **Important** : Les variables `NEXT_PUBLIC_*` sont intégrées au build JavaScript. Changer leur valeur nécessite une reconstruction de l'image Docker complète.

### 10.3 Backend — `.env` (développement)

```env
# Serveur
HOST=0.0.0.0
PORT=1337
APP_KEYS=key1,key2,key3,key4

# Base de données (développement local)
DATABASE_CLIENT=sqlite
DATABASE_FILENAME=.tmp/data.db

# JWT & Sécurité
API_TOKEN_SALT=votre_salt_ici
ADMIN_JWT_SECRET=votre_secret_ici
TRANSFER_TOKEN_SALT=votre_transfer_salt_ici
JWT_SECRET=votre_jwt_secret_ici
```

### 10.4 Backend — Variables de production

```env
# Base de données MySQL
DATABASE_CLIENT=mysql2
DATABASE_HOST=mysql-ct
DATABASE_PORT=3306
DATABASE_NAME=strapi_ct
DATABASE_USERNAME=strapi_ct
DATABASE_PASSWORD=mot_de_passe_securise

# CORS
CORS_ENABLED=true
CORS_ORIGIN=https://srv1603650.hstgr.cloud:444,https://srv1603650.hstgr.cloud
```

### 10.5 Règles de sécurité

- **Ne jamais commiter** de fichier `.env` ou `.env.local`
- `.gitignore` doit inclure `*.env`, `.env*`, `!.env.example`
- Secrets de production stockés dans le gestionnaire de secrets du VPS
- Rotation des tokens à chaque compromission suspectée
- `APP_KEYS` : 4 chaînes base64 distinctes, 32 caractères chacune

---

## 11. Commandes utiles

### Frontend

```bash
# Développement
npm run dev                    # Serveur de développement (port 3000)
npm run build                  # Build de production
npm run start                  # Démarrer le build (port 3000)
npm run lint                   # ESLint
npx tsc --noEmit               # Vérification TypeScript sans compiler

# Analyse du bundle
ANALYZE=true npm run build     # Analyse de la taille du bundle
```

### Backend Strapi

```bash
# Développement
npm run develop                # Mode développement avec hot-reload (port 1337)
npm run build                  # Build admin Strapi
npm run start                  # Mode production

# Gestion des données
npm run strapi export           # Export de la base de données
npm run strapi import           # Import de la base de données
npm run strapi transfer         # Transfert de données entre environnements
```

### Docker

```bash
# État des conteneurs
docker ps
docker ps -a                   # Inclut les conteneurs arrêtés

# Logs
docker logs -f ct-next-journal-numerique-1
docker logs -f ct-strapi-journal-numerique-1
docker logs -f ct-nginx-1
docker logs --tail 100 ct-mysql-ct-1

# Redémarrage
cd /opt/ct
docker compose restart         # Redémarre tous les services
docker compose up -d --no-deps next-journal-numerique   # Redémarre seulement le frontend

# Entrer dans un conteneur
docker exec -it ct-strapi-journal-numerique-1 sh
docker exec -it ct-mysql-ct-1 mysql -u strapi_ct -p strapi_ct

# Nettoyage
docker image prune -f          # Supprimer les images inutilisées
docker system prune -f         # Nettoyage complet (attention !)
```

### Git

```bash
# Voir l'état courant
git status
git log --oneline -10
git diff HEAD

# Branches
git branch -a                  # Toutes les branches (locales + distantes)
git branch -d feature/xxx      # Supprimer une branche locale
git push origin --delete feature/xxx   # Supprimer une branche distante

# Synchronisation
git fetch --all --prune        # Récupérer sans merger, nettoyer les refs mortes
git pull --rebase origin develop       # Pull avec rebase (historique propre)
```

---

## 12. Résolution de problèmes courants

### 12.1 Le port 444 affiche l'ancien site

**Cause** : L'image Docker `next-journal-numerique:latest` contient l'ancienne version.

```bash
# Solution : Reconstruire depuis les sources
cd /tmp
git clone https://github.com/theophile67446/next-journal-numerique.git next-journal-numerique-fresh
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  -t ghcr.io/theophile67446/next-journal-numerique:latest \
  ./next-journal-numerique-fresh
cd /opt/ct && docker compose up -d --no-deps next-journal-numerique
```

### 12.2 TypeError: Cannot read properties of undefined

**Cause** : Accès à une propriété d'un objet avant la résolution de l'appel API.

```typescript
// Erreur typique
const edition = editions[0];
<img src={edition.coverUrl} />  // edition est undefined pendant le chargement

// Solution — vérification avant accès
{editions[0] && <img src={editions[0].coverUrl} />}
// Ou
{editions.length > 0 && <img src={editions[0]?.coverUrl ?? ''} />}
```

### 12.3 Strapi renvoie 403 sur un endpoint public

**Cause** : Les permissions de rôle `Public` ne sont pas configurées.

**Solution** :
1. Ouvrir l'admin Strapi : `https://srv1603650.hstgr.cloud:1338/admin`
2. Paramètres → Roles & Permissions → Public
3. Activer `find` et `findOne` pour le content type concerné
4. Sauvegarder

### 12.4 Build Next.js échoue avec erreur de type

```bash
# Identifier les erreurs
npx tsc --noEmit 2>&1 | head -50

# Causes fréquentes :
# - Strapi v5 utilise documentId (string) pas id (number)
# - Props optionnelles non gérées (undefined guard manquant)
# - Import de type manquant
```

### 12.5 Nginx renvoie 502 Bad Gateway

**Cause** : Le conteneur amont (next-journal-numerique ou strapi-journal-numerique) n'est pas démarré ou pas encore prêt.

```bash
# Vérifier l'état des conteneurs
docker ps

# Redémarrer le conteneur en erreur
docker compose up -d --no-deps next-journal-numerique

# Vérifier la résolution DNS interne Docker
docker exec ct-nginx-1 ping -c 2 next-journal-numerique
docker exec ct-nginx-1 ping -c 2 strapi-journal-numerique
```

### 12.6 Les images Strapi ne s'affichent pas

**Cause A** : `NEXT_PUBLIC_STRAPI_URL` incorrect au build.

```bash
# Vérifier la variable dans le conteneur
docker exec ct-next-journal-numerique-1 env | grep STRAPI
# Si incorrect → rebuild avec la bonne valeur
```

**Cause B** : URL relative non préfixée.

```typescript
// Utiliser le helper utilitaire
import { getStrapiMediaUrl } from '@/lib/media';
<img src={getStrapiMediaUrl(article.coverImage?.url)} alt={article.title} />
```

### 12.7 Push Git échoue (repository not found)

```bash
# Vérifier l'origine
git remote -v

# Mettre à jour avec token GitHub
git remote set-url origin https://{TOKEN}@github.com/theophile67446/next-journal-numerique.git

# Alternative : déployer via copie directe sur le VPS (scp)
scp -r src/ user@srv1603650.hstgr.cloud:/tmp/next-journal-numerique-update/src/
```

---

*Référence* : CT-DOC-DEV-004 | *Dernière mise à jour* : Mai 2026
