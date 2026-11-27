# CAHIER DE CHARGES TECHNIQUE
## Plateforme Numérique Cameroon Tribune (CT)

**Version** : 1.0  
**Date** : Mai 2026  
**Référence** : Voir CAHIER_DE_CHARGES.md pour les spécifications fonctionnelles  
**Statut** : Document de référence technique  

---

# PARTIE I — ARCHITECTURE GÉNÉRALE

## 1.1 Vue d'ensemble de l'architecture

La plateforme CT est une architecture **découplée (headless)** composée de deux applications indépendantes communicant via une API REST.

```
┌─────────────────────────────────────────────────────────────────────┐
│                         INTERNET                                    │
└─────────────────────────┬───────────────────────────────────────────┘
                          │ HTTPS
┌─────────────────────────▼───────────────────────────────────────────┐
│                   NGINX (Reverse Proxy + SSL)                       │
│   Port 444 → next-journal-numerique:3000  │  Port 1338 → strapi-journal-numerique:1337         │
└────────────┬────────────────────────────┬───────────────────────────┘
             │                            │
┌────────────▼────────────┐  ┌────────────▼────────────┐
│     next-journal-numerique            │  │     strapi-journal-numerique             │
│  Next.js 16 (SSR/SSG)   │  │  Strapi v5 (Headless)   │
│  Port interne : 3000    │  │  Port interne : 1337    │
│  React 19 / TypeScript  │  │  Node.js 20 / TypeScript│
└────────────┬────────────┘  └────────────┬────────────┘
             │ HTTP interne                │
             │ (strapi-journal-numerique:1337)            │
             └────────────────────────────┘
                                          │
                          ┌───────────────▼───────────────┐
                          │         MySQL 8.0             │
                          │  Base de données principale   │
                          │  Port interne : 3306          │
                          └───────────────────────────────┘
```

## 1.2 Flux de données

### Rendu SSR (Server-Side Rendering)
Les pages Next.js appellent l'API Strapi **côté serveur** via le réseau Docker interne (`http://strapi-journal-numerique:1337`). Ce flux ne passe jamais par Internet, garantissant vitesse et sécurité.

### Rendu côté navigateur (Client-Side)
Les hooks React (`useArticles`, `useJobs`, etc.) appellent l'API Strapi via l'URL publique HTTPS (`https://srv1603650.hstgr.cloud:1338`). Ce flux passe par Nginx.

### Variable d'environnement duale
```
STRAPI_URL=http://strapi-journal-numerique:1337          # SSR server-side (réseau Docker interne)
NEXT_PUBLIC_STRAPI_URL=https://....:1338  # Client-side (navigateur, baked at build time)
```

## 1.3 Environnements

| Environnement | Description | URL |
|---|---|---|
| **Production** | VPS Hostinger `srv1603650.hstgr.cloud` | `https://srv1603650.hstgr.cloud:444` |
| **Développement local** | Machine développeur | `http://localhost:3000` + `http://localhost:1337` |
| **Staging** | Non configuré (à prévoir) | — |

---

# PARTIE II — STACK TECHNOLOGIQUE

## 2.1 Frontend — next-journal-numerique

| Technologie | Version | Rôle |
|---|---|---|
| **Next.js** | 16.2.6 | Framework React (App Router, SSR, SSG, Image Optimization) |
| **React** | 19.2.4 | Bibliothèque UI |
| **TypeScript** | 5.x | Typage statique |
| **Tailwind CSS** | 4.x | Framework CSS utilitaire |
| **shadcn/ui** | Latest | Bibliothèque de composants UI (basée sur Radix UI) |
| **Radix UI** | Latest | Primitives UI accessibles (accordion, dialog, dropdown, etc.) |
| **Framer Motion** | 12.x | Animations et transitions |
| **Lucide React** | 0.453 | Bibliothèque d'icônes SVG |
| **React Hook Form** | 7.x | Gestion des formulaires |
| **Zod** | 4.x | Validation de schémas et données |
| **Embla Carousel** | 8.x | Carrousels et sliders |
| **Recharts** | 2.x | Graphiques et visualisations de données |
| **Sonner** | 2.x | Notifications toast |
| **Vaul** | 1.x | Drawer / Tiroir mobile |
| **Axios** | 1.x | Client HTTP (requêtes API) |
| **clsx + tailwind-merge** | Latest | Utilitaires CSS conditionnels |
| **class-variance-authority** | 0.7 | Variantes de composants typées |
| **nanoid** | 5.x | Génération d'identifiants uniques |
| **next-themes** | 0.4 | Gestion du thème (clair/sombre) |
| **react-day-picker** | 9.x | Sélecteur de dates |
| **input-otp** | 1.x | Champ OTP (2FA) |
| **cmdk** | 1.x | Palette de commandes (Command K) |

## 2.2 Backend — strapi-journal-numerique

| Technologie | Version | Rôle |
|---|---|---|
| **Strapi** | 5.46.0 | CMS Headless (API REST auto-générée) |
| **Node.js** | 20.x | Runtime JavaScript serveur |
| **TypeScript** | 5.x | Typage statique |
| **MySQL** | 8.0 | Base de données relationnelle |
| **Knex.js** | (via Strapi) | Query builder SQL |
| **CKEditor** | Plugin Strapi | Éditeur de texte riche pour articles |
| **@strapi/plugin-users-permissions** | 5.46.0 | Gestion des rôles et permissions utilisateurs |
| **Cloudflare R2** | API S3-compatible | Stockage des médias uploadés (images, PDFs) |

## 2.3 Infrastructure & DevOps

| Technologie | Version | Rôle |
|---|---|---|
| **Docker** | Latest | Conteneurisation des applications |
| **Docker Compose** | V2 | Orchestration multi-conteneurs |
| **Nginx** | Alpine | Reverse proxy + terminaison SSL |
| **Let's Encrypt** | — | Certificats SSL/TLS gratuits |
| **GitHub** | — | Hébergement du code source (repos privés et publics) |
| **GitHub Container Registry (GHCR)** | — | Registre des images Docker |
| **Hostinger VPS** | — | Serveur de production (`srv1603650.hstgr.cloud`) |

---

# PARTIE III — STRUCTURE DES PROJETS

## 3.1 Structure next-journal-numerique

```
next-journal-numerique/
├── app/                          # Routes Next.js (App Router)
│   ├── layout.tsx                # Layout racine (Providers, fonts)
│   ├── page.tsx                  # Page d'accueil (/)
│   ├── providers.tsx             # ThemeProvider + TooltipProvider + ErrorBoundary
│   ├── globals.css               # Styles globaux + variables CSS Tailwind
│   ├── animations.css            # Keyframes et animations globales
│   ├── [rubrique]/page.tsx       # ~43 routes (politique, economie, etc.)
│   └── article/[slug]/page.tsx   # Page article dynamique
│
├── src-pages/                    # Logique métier des pages (30 fichiers)
│   ├── Home.tsx                  # Page d'accueil
│   ├── Article.tsx               # Lecteur article
│   ├── Subscription.tsx          # Tunnel abonnement
│   ├── Government.tsx            # Tableau de bord gouvernemental
│   ├── Kiosque.tsx               # Kiosque numérique
│   └── ...                       # 25 autres pages métier
│
├── components/                   # Composants réutilisables
│   ├── Header.tsx                # Navigation principale
│   ├── Footer.tsx                # Pied de page
│   ├── ArticleCard.tsx           # Carte article
│   ├── CommentSection.tsx        # Système de commentaires
│   ├── KiosqueReader.tsx         # Lecteur PDF intégré
│   └── ui/                       # 53 composants shadcn/ui
│
├── hooks/                        # Custom hooks React
│   ├── useFavorites.ts           # Gestion des favoris (localStorage)
│   ├── useComments.ts            # Gestion des commentaires (localStorage)
│   ├── useReadingHistory.ts      # Historique de lecture (localStorage)
│   ├── useMobile.tsx             # Détection viewport mobile
│   └── useComposition.ts         # Hook de composition
│
├── lib/                          # Utilitaires et services
│   ├── hooks.ts                  # Hooks de données Strapi (useArticles, useJobs...)
│   ├── strapi.ts                 # Client HTTP Strapi (fetchAPI)
│   ├── utils.ts                  # Fonctions utilitaires (cn, formatDate...)
│   ├── mockArticles.ts           # Types et données de secours
│   ├── kiosqueData.ts            # Types Edition, SubscriptionPlan
│   ├── jobData.ts                # Type Job
│   ├── governmentData.ts         # Types gouvernement
│   └── articleImages.ts         # Mapping images par rubrique
│
├── contexts/
│   └── ThemeContext.tsx          # Contexte thème clair/sombre
│
├── public/                       # Assets statiques
│   ├── images/                   # Images locales (logo, placeholder)
│   └── .well-known/              # Fichiers vérification (Apple, Android)
│
├── next.config.ts                # Configuration Next.js
├── tailwind.config.ts            # Configuration Tailwind CSS
├── tsconfig.json                 # Configuration TypeScript
└── Dockerfile                    # Image Docker (multi-stage)
```

## 3.2 Structure strapi-journal-numerique

```
strapi-journal-numerique/
├── src/
│   ├── api/                      # 21 Content Types API
│   │   ├── article/
│   │   │   ├── content-types/article/schema.json
│   │   │   ├── controllers/article.ts
│   │   │   ├── services/article.ts
│   │   │   └── routes/article.ts
│   │   ├── rubric/               # Même structure pour chaque type
│   │   ├── job/
│   │   ├── kiosque-edition/
│   │   ├── subscription-plan/
│   │   ├── government-personality/
│   │   ├── government-function/
│   │   ├── government-mandate/
│   │   ├── government-event/
│   │   ├── personality/
│   │   ├── fact-check/
│   │   ├── breaking-news/
│   │   ├── multimedia-item/
│   │   ├── tender/
│   │   ├── promo-code/
│   │   ├── ad-package/
│   │   ├── author/
│   │   ├── category/
│   │   ├── institutional-page/
│   │   ├── about/
│   │   └── global/
│   │
│   └── extensions/               # Extensions Strapi personnalisées
│
├── config/
│   ├── database.ts               # Config MySQL/PostgreSQL/SQLite
│   ├── server.ts                 # Config host/port/app keys
│   ├── plugins.ts                # Config plugins (CKEditor)
│   ├── middlewares.ts            # Config middlewares (CORS, CSP, security)
│   └── api.ts                    # Config API REST (pagination, etc.)
│
├── scripts/
│   ├── seed.js                   # Script de seed principal
│   ├── seed-ct.js                # Seed données CT
│   └── data/                     # Données de seed (21 fichiers)
│       ├── articles.js
│       ├── rubrics.js
│       ├── subscription-plans.js
│       └── ...
│
├── public/
│   └── uploads/                  # Médias uploadés (montés en volume Docker)
│
├── Dockerfile                    # Image Docker Strapi
└── tsconfig.json
```

---

# PARTIE IV — BASE DE DONNÉES

## 4.1 Système de gestion de base de données

| Environnement | SGBD | Version | Justification |
|---|---|---|---|
| Production (strapi-journal-numerique) | MySQL | 8.0 | Performance, fiabilité, compatibilité Strapi |
| Développement local | SQLite | 3.x | Pas d'installation requise |
| Fallback supporté | PostgreSQL | 16.x | Supporté par la config Strapi |

## 4.2 Configuration de la connexion MySQL (Production)

```
Host          : mysql (service Docker interne)
Port          : 3306
Database      : strapi_ct
User          : ${MYSQL_USER}
Password      : ${MYSQL_PASSWORD}
SSL           : false (réseau Docker privé)
Pool min      : 2 connexions
Pool max      : 10 connexions
Timeout       : 60 000 ms
```

## 4.3 Schéma des Content Types

### Article

| Champ | Type | Contraintes | Description |
|---|---|---|---|
| `id` | Integer | PK, Auto-increment | Identifiant interne |
| `title` | String | Required, max 300 | Titre de l'article |
| `slug` | UID (title) | Required, Unique | URL friendly |
| `subtitle` | String | — | Sous-titre / chapô |
| `content` | RichText (CKEditor) | — | Corps de l'article (HTML) |
| `publishedDate` | DateTime | — | Date de publication |
| `readTime` | Integer | — | Temps de lecture estimé (minutes) |
| `views` | Integer | Default 0 | Compteur de vues |
| `isPremium` | Boolean | Default false | Accès réservé aux abonnés |
| `isSponsored` | Boolean | Default false | Contenu sponsorisé |
| `isBreaking` | Boolean | Default false | Breaking news |
| `isFeatured` | Boolean | Default false | Mis en avant |
| `imageUrl` | String | — | URL image de couverture externe |
| `imageCaption` | String | — | Légende de l'image |
| `tags` | JSON | — | Tableau de tags |
| `subRubric` | String | — | Sous-rubrique |
| `rubric` | Relation (many-to-one) | → Rubric | Rubrique associée |
| `author` | Relation (many-to-one) | → Author | Auteur |
| `category` | Relation (many-to-one) | → Category | Catégorie éditoriale |
| `cover` | Media | — | Image de couverture (upload Strapi) |

### Rubric

| Champ | Type | Description |
|---|---|---|
| `slug` | UID | Identifiant URL |
| `title` | String | Nom de la rubrique |
| `shortDescription` | Text | Description courte |
| `primaryColor` | String | Couleur hexadécimale |
| `backgroundColor` | String | Couleur de fond claire |
| `heroStyle` | Enum | Style bannière : institutional, immersive, dynamic, data-driven, visual, timeline |
| `subRubrics` | JSON | Tableau des sous-rubriques |
| `topArticles` | JSON | Slugs des articles épinglés |
| `newsletterTitle` | String | Titre pour bloc newsletter |
| `newsletterDescription` | Text | Description pour bloc newsletter |
| `order` | Integer | Ordre d'affichage dans le menu |

### Job

| Champ | Type | Description |
|---|---|---|
| `jobCode` | String | Code de référence unique |
| `title` | String | Intitulé du poste |
| `company` | String | Entreprise recruteur |
| `location` | String | Lieu de travail |
| `type` | Enum | CDI, CDD, Stage, Freelance, Bénévolat |
| `sector` | String | Secteur d'activité |
| `publishDate` | Date | Date de publication |
| `deadline` | Date | Date limite de candidature |
| `experience` | String | Niveau d'expérience requis |
| `salary` | String | Fourchette salariale |
| `description` | Text | Description du poste |
| `tasks` | JSON | Liste des tâches |
| `requirements` | JSON | Liste des prérequis |
| `benefits` | JSON | Avantages offerts |
| `featured` | Boolean | Offre mise en avant |
| `isPremium` | Boolean | Accès abonnés uniquement |
| `email` | Email | Contact candidature |
| `companyLogo` | Media | Logo de l'entreprise |

### KiosqueEdition

| Champ | Type | Description |
|---|---|---|
| `editionId` | String | Identifiant unique de l'édition |
| `editionNumber` | Integer | Numéro de l'édition |
| `publishDate` | Date | Date de parution |
| `pages` | Integer | Nombre de pages |
| `price` | Integer | Prix unitaire (FCFA) |
| `publication` | Enum | Cameroon Tribune, Nyanga, CT Weekend |
| `isPremium` | Boolean | Réservé aux abonnés |
| `fileSize` | String | Taille du fichier PDF |
| `cover` | Media | Image de couverture |
| `pdf` | Media | Fichier PDF de l'édition |

### SubscriptionPlan

| Champ | Type | Description |
|---|---|---|
| `code` | String | Identifiant unique du plan |
| `name` | String | Nom commercial |
| `tagline` | String | Accroche |
| `color` | String | Couleur hex principale |
| `bgLight` | String | Couleur hex fond clair |
| `description` | Text | Description détaillée |
| `highlights` | JSON | Liste des fonctionnalités incluses |
| `pricingUnit` | Integer | Prix unitaire (FCFA) |
| `pricingMonthly` | Integer | Prix mensuel (FCFA) |
| `pricingSemester` | Integer | Prix semestriel (FCFA) |
| `pricingAnnual` | Integer | Prix annuel (FCFA) |
| `type` | Enum | individual, team, corporate |
| `maxUsers` | Integer | Nombre max d'utilisateurs |
| `popular` | Boolean | Badge "populaire" |
| `order` | Integer | Ordre d'affichage |

### GovernmentPersonality

| Champ | Type | Description |
|---|---|---|
| `slug` | UID | Identifiant URL |
| `name` | String | Nom complet |
| `function` | String | Titre de fonction |
| `institution` | String | Institution de rattachement |
| `branch` | Enum | presidence, primature, ministeres, assemblee, senat, judiciaire, regional |
| `badge` | String | Intitulé du badge |
| `badgeColor` | String | Couleur hex du badge |
| `category` | Enum | politique, economie, sports, culture, societe, international |
| `bio` | JSON | Biographie structurée (paragraphes) |
| `tags` | JSON | Mots-clés associés |
| `articlesCount` | Integer | Nombre d'articles publiés |
| `views` | Integer | Compteur de vues du profil |
| `birthDate` | Date | Date de naissance |
| `birthPlace` | String | Lieu de naissance |
| `nationality` | String | Nationalité |
| `relatedArticleSlugs` | JSON | Slugs des articles associés |
| `avatar` | Media | Photo officielle |

### FactCheck

| Champ | Type | Description |
|---|---|---|
| `slug` | UID | Identifiant URL |
| `claim` | Text | Affirmation analysée |
| `verdict` | Enum | vrai, faux, imprecis, en-contexte |
| `summary` | Text | Résumé de la vérification |
| `explanation` | RichText | Analyse détaillée |
| `sources` | JSON | Tableau de sources (url, titre, type) |
| `publishedDate` | DateTime | Date de publication |
| `tags` | JSON | Catégories (politique, sante, etc.) |
| `image` | Media | Image illustrative |

### BreakingNews

| Champ | Type | Description |
|---|---|---|
| `text` | String | Texte de l'alerte (court) |
| `link` | String | URL de l'article associé (optionnel) |
| `level` | Enum | minor, info, major, urgent |
| `isActive` | Boolean | Visible ou non |
| `order` | Integer | Ordre d'affichage |

---

# PARTIE V — API REST

## 5.1 Principes généraux de l'API Strapi

L'API REST est auto-générée par Strapi v5 pour chaque Content Type. Elle respecte les conventions suivantes :

- **Base URL** : `https://srv1603650.hstgr.cloud:1338/api`
- **Format** : JSON
- **Authentification** : Bearer Token (API Token Strapi)
- **Pagination** : `?pagination[limit]=N&pagination[start]=N`
- **Filtrage** : `?filters[field][$eq]=value`
- **Population** : `?populate=relation1,relation2`
- **Tri** : `?sort=field:asc|desc`

## 5.2 Endpoints principaux

### Articles

| Méthode | Endpoint | Description |
|---|---|---|
| `GET` | `/api/articles` | Liste des articles (paginée) |
| `GET` | `/api/articles?filters[slug][$eq]={slug}` | Article par slug |
| `GET` | `/api/articles?filters[rubric][slug][$eq]={rubric}` | Articles par rubrique |
| `GET` | `/api/articles?filters[isPremium][$eq]=true` | Articles premium uniquement |
| `GET` | `/api/articles?sort=publishedDate:desc` | Articles triés par date |

**Paramètres de population courants :**
```
populate[0]=cover&populate[1]=author&populate[2]=rubric
```

### Rubriques

| Méthode | Endpoint | Description |
|---|---|---|
| `GET` | `/api/rubrics` | Toutes les rubriques |
| `GET` | `/api/rubrics?filters[slug][$eq]={slug}` | Rubrique par slug |
| `GET` | `/api/rubrics?sort=order:asc` | Rubriques dans l'ordre de menu |

### Kiosque

| Méthode | Endpoint | Description |
|---|---|---|
| `GET` | `/api/kiosque-editions` | Toutes les éditions |
| `GET` | `/api/kiosque-editions?filters[publication][$eq]=Cameroon Tribune` | Filtrer par publication |
| `GET` | `/api/kiosque-editions?sort=publishDate:desc` | Éditions triées par date |
| `GET` | `/api/kiosque-editions?populate[0]=cover&populate[1]=pdf` | Avec médias |

### Gouvernement

| Méthode | Endpoint | Description |
|---|---|---|
| `GET` | `/api/government-personalities?pagination[limit]=200` | Toutes les personnalités |
| `GET` | `/api/government-functions?sort=order:asc` | Fonctions triées |
| `GET` | `/api/government-mandates?populate[0]=governmentFunction&populate[1]=personality` | Mandats avec relations |
| `GET` | `/api/government-events?pagination[limit]=100` | Événements gouvernementaux |

### Autres endpoints

| Méthode | Endpoint | Description |
|---|---|---|
| `GET` | `/api/jobs?sort=publishDate:desc` | Offres d'emploi |
| `GET` | `/api/subscription-plans?sort=order:asc` | Plans d'abonnement |
| `GET` | `/api/promo-codes?filters[isActive][$eq]=true` | Codes promo actifs |
| `GET` | `/api/personalities?sort=views:desc` | Personnalités par popularité |
| `GET` | `/api/fact-checks?sort=publishedDate:desc` | Fact-checks |
| `GET` | `/api/tenders?sort=publishDate:desc` | Appels d'offres |
| `GET` | `/api/multimedia-items?sort=publishedDate:desc` | Contenus multimédia |
| `GET` | `/api/breaking-news-items?filters[isActive][$eq]=true&sort=order:asc` | Alertes actives |
| `GET` | `/api/ad-packages?sort=order:asc` | Packages publicitaires |

## 5.3 Authentification API

L'accès à l'API Strapi depuis le frontend utilise un **API Token** statique de type `full-access`.

```
Header: Authorization: Bearer <STRAPI_API_TOKEN>
```

Ce token est injecté :
- Côté serveur (SSR) : via la variable d'environnement `STRAPI_API_TOKEN`
- Côté client : non exposé (les hooks client utilisent des endpoints publics)

## 5.4 Gestion des erreurs API

| Code HTTP | Signification | Traitement frontend |
|---|---|---|
| `200` | Succès | Affichage des données |
| `400` | Requête invalide | Message d'erreur utilisateur |
| `401` | Non authentifié | Redirection vers connexion |
| `403` | Accès refusé | Affichage paywall |
| `404` | Ressource introuvable | Page 404 ou fallback données mock |
| `500` | Erreur serveur | Message d'erreur générique |

Les hooks React (`useResource`) absorbent les erreurs et exposent un état `{ data, loading, error }`.

---

# PARTIE VI — FRONTEND — PATTERNS ET CONVENTIONS

## 6.1 Architecture des pages (App Router)

Chaque page Next.js suit le pattern suivant :

```
app/[route]/page.tsx          → Server Component (léger, pas de useState)
    ↓ importe
src-pages/[Page].tsx          → Client Component (logique métier, useState, hooks)
    ↓ utilise
components/[Component].tsx    → Composants réutilisables
lib/hooks.ts                  → Hooks de données (fetch API Strapi)
```

**Exemple pour la page article :**
```
app/article/[slug]/page.tsx   → Reçoit le slug, rend <ArticlePage slug={slug} />
src-pages/Article.tsx         → "use client", logique complète, useArticle(slug)
lib/hooks.ts:useArticle()     → fetch /api/articles?filters[slug][$eq]={slug}
```

## 6.2 Gestion des données

### Hooks de données Strapi (`lib/hooks.ts`)

Tous les hooks suivent le pattern `useResource<T>` :

```typescript
function useResource<T>(load: () => Promise<T>, deps: any[]): {
  data: T | null;
  loading: boolean;
  error: Error | null;
}
```

Chaque hook encapsule :
1. Le fetch vers l'API Strapi
2. Le mapping des données brutes vers les interfaces TypeScript locales
3. La gestion des états loading/error/data

### Données locales (localStorage)

Les fonctionnalités **non persistées en base** utilisent localStorage :
- **Favoris** (`hooks/useFavorites.ts`) : Clé `cameroon_tribune_favorites`
- **Commentaires** (`hooks/useComments.ts`) : Clé `cameroon_tribune_comments`
- **Historique de lecture** (`hooks/useReadingHistory.ts`) : Clé `ct_reading_history`

## 6.3 Gestion des URLs de médias

### Médias Strapi (images uploadées)
```
Production  : https://srv1603650.hstgr.cloud:1338/uploads/{filename}
Local       : http://localhost:1337/uploads/{filename}
```

### Médias Cloudflare R2 (stockage externe)
```
CDN URL : https://pub-c4034f5b149a4a7ca623c606aa9b7fb8.r2.dev/{path}
Bucket  : sopecam
```

### Médias Wikimedia Commons (images de démonstration)
```
URL pattern : https://commons.wikimedia.org/wiki/Special:FilePath/{filename}
```

### Configuration Next.js Image
Les domaines autorisés pour `next/image` sont définis dans `next.config.ts` via `remotePatterns`.

## 6.4 Design System

### Typographies
```css
--font-inter     : Inter (sans-serif) — corps de texte, navigation, UI
--font-merriweather : Merriweather (serif) — titres d'articles, grandes accrochess
```

### Palette de couleurs (variables CSS Tailwind)
```css
--background    : #FFFFFF
--foreground    : #1D2939
--primary       : #0A8A43   /* Vert CT */
--destructive   : #F21F26   /* Rouge alertes */
/* Couleurs rubriques : définies par rubrique dans la BDD */
```

### Système de grille
Tailwind CSS responsive avec breakpoints :
- Mobile : < 768px
- Tablette : 768px – 1024px
- Desktop : > 1024px

### Composants shadcn/ui
53 composants issus de la bibliothèque shadcn/ui, basés sur Radix UI, garantissant accessibilité (ARIA) et composabilité.

---

# PARTIE VII — INFRASTRUCTURE & DÉPLOIEMENT

## 7.1 Serveur de production

| Caractéristique | Valeur |
|---|---|
| Fournisseur | Hostinger |
| Hostname | `srv1603650.hstgr.cloud` |
| OS | Ubuntu (Linux) |
| Accès | SSH (clé RSA) |
| Répertoire Docker | `/opt/ct` |
| Répertoires sources | `/tmp/strapi-journal-numerique` et `/tmp/next-journal-numerique` |

## 7.2 Configuration Docker Compose (Production)

```yaml
services:
  mysql:          # MySQL 8.0 — base de données strapi-journal-numerique
  strapi-journal-numerique:      # Strapi v5 — API strapi-journal-numerique (port interne 1337)
  next-journal-numerique:      # Next.js 16 — frontend next-journal-numerique (port interne 3000)
  nginx:          # Reverse proxy SSL (ports publics 444 et 1338)

  # Services colocalisés (projet abonnement)
  postgres:       # PostgreSQL 16 — base de données strapi-abonnement-numerique
  strapi:         # Strapi v5 — API strapi-abonnement-numerique (port interne 1337)
  nextjs:         # Next.js — frontend abonnement (port interne 3000)
```

**Réseau interne :** `journal-numerique-net` (bridge Docker) — tous les services communiquent par nom de service.

**Volumes persistants :**
- `mysql_data` : Données MySQL
- `strapi_journal_numerique_uploads` : Médias uploadés dans strapi-journal-numerique (`/app/public/uploads`)

## 7.3 Configuration Nginx

| Port public | Destination | Service |
|---|---|---|
| `80` | Redirect HTTPS | — |
| `443` | `http://next-abonnement-numerique:3000` | Abonnement (front) |
| `444` | `http://next-journal-numerique:3000` | CT Frontend |
| `1337` | `http://strapi-abonnement-numerique:1337` | Abonnement (API Strapi) |
| `1338` | `http://strapi-journal-numerique:1337` | CT API Strapi |

**SSL :** Certificats Let's Encrypt montés depuis `/etc/letsencrypt` (wildcard ou domaine spécifique).

## 7.4 Dockerfiles

### Dockerfile next-journal-numerique (multi-stage)

```dockerfile
# Stage 1 : Installation des dépendances
FROM node:20-alpine AS deps
RUN npm ci --legacy-peer-deps

# Stage 2 : Build de l'application
FROM node:20-alpine AS builder
ARG NEXT_PUBLIC_STRAPI_URL    # ← Baked at build time
ENV NEXT_PUBLIC_STRAPI_URL=$NEXT_PUBLIC_STRAPI_URL
RUN npm run build             # Génère .next/standalone

# Stage 3 : Image de production (minimale)
FROM node:20-alpine AS runner
COPY --from=builder .next/standalone ./
COPY --from=builder .next/static ./.next/static
CMD ["node", "server.js"]     # Serveur Next.js standalone
```

**Point critique** : `NEXT_PUBLIC_STRAPI_URL` est une variable **baked at build time**. Elle doit être fournie lors du `docker build` via `--build-arg`. Elle ne peut pas être changée sans reconstruire l'image.

### Dockerfile strapi-journal-numerique

```dockerfile
FROM node:20-alpine
RUN apk add --no-cache python3 make g++  # Dépendances natives (bcrypt, etc.)
RUN npm ci --legacy-peer-deps
RUN npm run build                         # Build admin Strapi
CMD ["npm", "run", "start"]
```

## 7.5 Variables d'environnement

### next-journal-numerique

| Variable | Type | Description |
|---|---|---|
| `NEXT_PUBLIC_STRAPI_URL` | Build-time | URL publique Strapi (navigateur) — ex: `https://srv:1338` |
| `STRAPI_URL` | Runtime | URL interne Strapi (SSR) — ex: `http://strapi-journal-numerique:1337` |
| `STRAPI_API_TOKEN` | Runtime | Token d'accès API Strapi |

### strapi-journal-numerique

| Variable | Type | Description |
|---|---|---|
| `NODE_ENV` | Runtime | `production` |
| `HOST` | Runtime | `0.0.0.0` |
| `PORT` | Runtime | `1337` |
| `APP_KEYS` | Runtime | Clés de chiffrement Strapi (4 clés séparées par virgule) |
| `API_TOKEN_SALT` | Runtime | Sel pour les API tokens |
| `ADMIN_JWT_SECRET` | Runtime | Secret JWT admin |
| `TRANSFER_TOKEN_SALT` | Runtime | Sel pour les transfer tokens |
| `JWT_SECRET` | Runtime | Secret JWT utilisateurs |
| `DATABASE_CLIENT` | Runtime | `mysql` |
| `DATABASE_HOST` | Runtime | `mysql` (nom service Docker) |
| `DATABASE_PORT` | Runtime | `3306` |
| `DATABASE_NAME` | Runtime | Nom de la base de données |
| `DATABASE_USERNAME` | Runtime | Utilisateur MySQL |
| `DATABASE_PASSWORD` | Runtime | Mot de passe MySQL |

### MySQL

| Variable | Description |
|---|---|
| `MYSQL_ROOT_PASSWORD` | Mot de passe root |
| `MYSQL_DATABASE` | Nom de la base |
| `MYSQL_USER` | Utilisateur applicatif |
| `MYSQL_PASSWORD` | Mot de passe applicatif |

## 7.6 Procédure de déploiement (Production)

### Déployer next-journal-numerique

```bash
# Sur le VPS
cd /tmp/next-journal-numerique && git pull
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  -t ghcr.io/theophile67446/next-journal-numerique:latest .
cd /opt/ct && docker compose up -d --no-deps next-journal-numerique
docker image prune -f
```

### Déployer strapi-journal-numerique

```bash
# Sur le VPS
cd /tmp/strapi-journal-numerique && git pull
docker build -t ghcr.io/theophile67446/strapi-journal-numerique:latest .
cd /opt/ct && docker compose up -d --no-deps strapi-journal-numerique
docker image prune -f
```

### Après tout redéploiement — Recharger Nginx

```bash
docker compose exec nginx nginx -s reload
# ou
docker compose restart nginx
```

**Important** : Le `nginx -s reload` est obligatoire après redémarrage des containers car Nginx met en cache les IPs Docker. Sans reload, les requêtes partent vers les anciennes IPs (502 Bad Gateway).

## 7.7 Health Checks

### MySQL (configuré dans docker-compose)
```yaml
healthcheck:
  test: ["CMD", "mysqladmin", "ping", "-h", "localhost"]
  interval: 10s
  timeout: 5s
  retries: 10
  start_period: 30s
```

`strapi-journal-numerique` démarre uniquement après validation du healthcheck MySQL (`condition: service_healthy`).

### Vérification manuelle de l'état des services

```bash
# État de tous les containers
docker compose -f /opt/ct/docker-compose.yml ps

# Logs Strapi CT
docker compose -f /opt/ct/docker-compose.yml logs --tail=50 strapi-journal-numerique

# Logs Next.js CT
docker compose -f /opt/ct/docker-compose.yml logs --tail=50 next-journal-numerique
```

---

# PARTIE VIII — SÉCURITÉ

## 8.1 Transport (HTTPS)

Toutes les communications externes se font exclusivement en HTTPS via Nginx. Les certificats SSL sont gérés par Let's Encrypt et renouvelés automatiquement.

## 8.2 Sécurité Strapi

### Content Security Policy (CSP)
```typescript
contentSecurityPolicy: {
  'script-src': ["'self'", 'https://cdn.ckeditor.com'],
  'connect-src': ["'self'", 'https://proxy-event.ckeditor.com'],
  'img-src':     ["'self'", 'data:', 'blob:', 'market-assets.strapi.io'],
}
```

### CORS
Configuré via le middleware Strapi (`strapi::cors`). Les origines autorisées doivent être définies dans `.env` pour limiter l'accès à l'API.

### API Token
L'accès à l'API Strapi depuis le frontend SSR utilise un token API `full-access` non exposé au navigateur.

## 8.3 Secrets et variables sensibles

Aucun secret ne doit apparaître dans le code source ou les images Docker. Les variables sensibles sont :
- Injectées au runtime via `docker compose` (fichier `.env` sur le VPS dans `/opt/ct`)
- Jamais committées dans les repos Git
- Listées dans les fichiers `.dockerignore` (exclusion de `.env*`)

## 8.4 Isolation réseau Docker

Tous les containers communiquent sur le réseau privé `journal-numerique-net`. Seul Nginx expose des ports vers l'extérieur. MySQL et Strapi ne sont jamais accessibles directement depuis Internet.

---

# PARTIE IX — PERFORMANCE

## 9.1 Stratégies de rendu Next.js

| Type de page | Stratégie | Justification |
|---|---|---|
| Accueil | SSR + `cache: "no-store"` | Contenu fréquemment mis à jour |
| Article `[slug]` | SSR dynamique | Contenu individuel, mis à jour |
| Rubriques | SSR | Flux d'articles changeant |
| Pages statiques (CGU, À propos) | SSG | Contenu rarement modifié |
| Kiosque | SSR | Nouvelles éditions quotidiennes |

### Configuration `staleTimes` (next.config.ts)
```typescript
experimental: {
  staleTimes: {
    dynamic: 0,    // Pas de cache pour les routes dynamiques
    static: 180,   // 3 minutes de cache pour les routes statiques
  }
}
```

## 9.2 Optimisation des images

Next.js Image Optimization est activé avec :
- Conversion automatique en WebP/AVIF
- Lazy loading natif
- Redimensionnement à la demande
- Cache CDN via headers appropriés

## 9.3 Optimisation des polices

Les polices Google Fonts (Inter et Merriweather) sont chargées via `next/font/google` avec :
- `display: "swap"` pour éviter le FOUT
- Sous-ensemble Latin uniquement
- Self-hosting automatique par Next.js

## 9.4 Pool de connexions base de données

MySQL est configuré avec un pool de connexions :
```
Min connections : 2
Max connections : 10
Acquire timeout : 60 000 ms
```

---

# PARTIE X — INITIALISATION DES DONNÉES (SEED)

## 10.1 Scripts de seed disponibles

```bash
npm run seed:ct       # Seed complet (données CT production-ready)
npm run seed:example  # Seed avec données d'exemple minimales
```

## 10.2 Ordre d'exécution du seed

Le seed respecte l'ordre des dépendances entre Content Types :

```
1. global          → Configuration globale du site
2. categories      → Catégories éditoriales (8)
3. rubrics         → Rubriques (10) avec couleurs et styles
4. authors         → Auteurs (15+)
5. articles        → Articles (40+) avec références rubric + author
6. jobs            → Offres d'emploi (10-15)
7. kiosque-editions → Éditions kiosque (20+)
8. subscription-plans → Plans d'abonnement (5)
9. promo-codes     → Codes promo actifs
10. government-functions   → Postes gouvernementaux
11. government-personalities → Personnalités (50+)
12. government-events       → Événements gouvernementaux
13. government-mandates     → Mandats historiques
14. personality    → Personnalités publiques génériques
15. fact-checks    → Fact-checks (5-10)
16. tenders        → Appels d'offres (10+)
17. multimedia-items → Contenus multimédia
18. breaking-news  → Alertes actives
19. ad-packages    → Packages publicitaires
20. institutional-pages → Pages légales
```

## 10.3 Commande de seed sur le VPS

```bash
docker exec -it ct-strapi-journal-numerique-1 npm run seed:ct
```

---

# PARTIE XI — MONITORING & MAINTENANCE

## 11.1 Logs applicatifs

```bash
# Logs temps réel
docker compose -f /opt/ct/docker-compose.yml logs -f strapi-journal-numerique
docker compose -f /opt/ct/docker-compose.yml logs -f next-journal-numerique

# Logs des 50 dernières lignes
docker compose -f /opt/ct/docker-compose.yml logs --tail=50 strapi-journal-numerique
```

## 11.2 Indicateurs de bon fonctionnement

| Service | Indicateur attendu dans les logs |
|---|---|
| `strapi-journal-numerique` | `Strapi started successfully` — `Launched in ~8000ms` |
| `next-journal-numerique` | `✓ Ready in 0ms` |
| `mysql` | `healthcheck: healthy` (dans `docker compose ps`) |
| `nginx` | Pas d'erreur `[emerg]` ou `[crit]` |

## 11.3 Sauvegarde des données

**Base de données MySQL :**
```bash
# Dump de la base
docker exec ct-mysql-1 mysqldump -u root -p${MYSQL_ROOT_PASSWORD} strapi_ct > backup_$(date +%Y%m%d).sql
```

**Médias uploadés :**
Les médias sont stockés dans le volume Docker `strapi_journal_numerique_uploads` (`/app/public/uploads`). Une sauvegarde régulière vers Cloudflare R2 ou un stockage distant est recommandée.

## 11.4 Espace disque

```bash
# Surveiller l'espace utilisé par Docker
docker system df

# Nettoyer les images inutilisées
docker image prune -f

# Nettoyer tout (ATTENTION : supprime les volumes non utilisés)
docker system prune -f
```

---

# PARTIE XII — DÉVELOPPEMENT LOCAL

## 12.1 Prérequis

- Node.js >= 20.x
- npm >= 6.x
- Docker Desktop (pour MySQL local via Docker, optionnel)

## 12.2 Installation et démarrage

### strapi-journal-numerique (Strapi)

```bash
cd ct/strapi-journal-numerique
cp .env.example .env        # Créer le fichier d'environnement
# Configurer DATABASE_CLIENT=sqlite pour dev (aucune installation requise)
npm install --legacy-peer-deps
npm run develop             # Démarre sur http://localhost:1337
```

### next-journal-numerique (Next.js)

```bash
cd ct/next-journal-numerique
cp .env.local.example .env.local
# NEXT_PUBLIC_STRAPI_URL=http://localhost:1337
npm install --legacy-peer-deps
npm run dev                 # Démarre sur http://localhost:3000
```

## 12.3 Environnement de développement `.env.local` (next-journal-numerique)

```env
NEXT_PUBLIC_STRAPI_URL=http://localhost:1337
STRAPI_URL=http://localhost:1337
STRAPI_API_TOKEN=<token_généré_dans_admin_strapi>
```

## 12.4 Accès à l'interface d'administration Strapi

```
URL locale   : http://localhost:1337/admin
URL prod     : https://srv1603650.hstgr.cloud:1338/admin
```

---

# ANNEXE A — URLS DE PRODUCTION

| Service | URL |
|---|---|
| **Frontend CT** | `https://srv1603650.hstgr.cloud:444` |
| **API Strapi CT** | `https://srv1603650.hstgr.cloud:1338` |
| **Admin Strapi CT** | `https://srv1603650.hstgr.cloud:1338/admin` |
| **Frontend Abonnement** | `https://srv1603650.hstgr.cloud` (port 443) |
| **API Strapi Abonnement** | `https://srv1603650.hstgr.cloud:1337` |

---

# ANNEXE B — REPOS GITHUB

| Repo | URL | Visibilité |
|---|---|---|
| `next-journal-numerique` | `github.com/theophile67446/next-journal-numerique` | Public |
| `strapi-journal-numerique` | `github.com/theophile67446/strapi-journal-numerique` | Public |
| `next-abonnement-numerique` | `github.com/theophile67446/next-abonnement-numerique` | Privé |
| `strapi-abonnement-numerique` | `github.com/theophile67446/strapi-abonnement-numerique` | Privé |

---

# ANNEXE C — DÉPENDANCES CRITIQUES ET VERSIONS À FIGER

| Dépendance | Version actuelle | Risque de mise à jour |
|---|---|---|
| `next` | 16.2.6 | Fort — changements App Router fréquents |
| `@strapi/strapi` | 5.46.0 | Fort — migrations BDD automatiques |
| `react` | 19.2.4 | Moyen — API stable |
| `tailwindcss` | 4.x | Moyen — ruptures entre v3 et v4 |
| `mysql` (image Docker) | 8.0 | Faible — LTS stable |
| `node` (image Docker) | 20-alpine | Faible — LTS stable |

---

*Document établi sur la base du code source du projet Cameroon Tribune — Mai 2026*
