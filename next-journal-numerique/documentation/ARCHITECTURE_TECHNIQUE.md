# ARCHITECTURE TECHNIQUE
## Plateforme Numérique Cameroon Tribune (CT)

**Référence** : CT-DOC-DEV-001  
**Version** : 1.0  
**Date** : Mai 2026  
**Statut** : Document de référence — maintenu à jour avec l'infrastructure réelle  

---

## 1. VUE D'ENSEMBLE

```
                          INTERNET
                             │
                    ┌────────▼────────┐
                    │  DNS / Hostinger │
                    │ srv1603650.hstgr │
                    └────────┬────────┘
                             │ HTTPS
                    ┌────────▼────────────────────────────────────────┐
                    │              NGINX  (nginx:alpine)               │
                    │         Reverse Proxy + SSL Termination          │
                    │                                                  │
                    │  :80  → redirect HTTPS                           │
                    │  :443 → nextjs          (abonnement front)       │
                    │  :444 → next-journal-numerique       (CT front éditorial) ◄── │── vous êtes ici
                    │  :1337→ strapi          (abonnement back)        │
                    │  :1338→ strapi-journal-numerique       (CT back éditorial)  ◄── │── vous êtes ici
                    └──┬──────────┬──────────────┬──────────────┬──────┘
                       │          │              │              │
              ┌────────▼───┐  ┌───▼────────┐  ┌─▼──────────┐ ┌▼──────────────┐
              │ next-journal-numerique  │  │ strapi-journal-numerique  │  │   nextjs   │ │    strapi     │
              │ Next.js 16 │  │ Strapi v5  │  │ Next.js 16 │ │  Strapi v5   │
              │ :3000      │  │ :1337      │  │ :3000      │ │  :1337       │
              └────────────┘  └─────┬──────┘  └────────────┘ └──────┬───────┘
                                    │                                │
                             ┌──────▼──────┐                 ┌──────▼──────┐
                             │  ct-mysql-1 │                 │ ct-postgres │
                             │  MySQL 8.0  │                 │ Postgres 16 │
                             └─────────────┘                 └─────────────┘

        Tous les services sont dans le réseau Docker  journal-numerique-net  (bridge)
```

---

## 2. INFRASTRUCTURE D'HÉBERGEMENT

### 2.1 Serveur VPS

| Paramètre | Valeur |
|---|---|
| **Fournisseur** | Hostinger |
| **Hostname** | `srv1603650.hstgr.cloud` |
| **OS** | Ubuntu 22.04 LTS |
| **Orchestration** | Docker + Docker Compose |
| **Dossier projet** | `/opt/ct/` |
| **Config nginx** | `/opt/ct/nginx.conf` → monté dans le container |
| **Certificats SSL** | `/etc/letsencrypt/` → monté en lecture seule |

### 2.2 Registre d'images Docker

| Service | Image GHCR |
|---|---|
| next-journal-numerique | `ghcr.io/theophile67446/next-journal-numerique:latest` |
| strapi-journal-numerique | `ghcr.io/theophile67446/strapi-journal-numerique:latest` |
| abonnement front | `ghcr.io/theophile67446/next-abonnement-numerique:latest` |
| abonnement back | `ghcr.io/theophile67446/strapi-abonnement-numerique:latest` |

### 2.3 Réseau Docker

```yaml
# journal-numerique-net — réseau bridge interne
# Les services communiquent par nom de service (DNS Docker interne)
# ex: http://strapi-journal-numerique:1337  (depuis next-journal-numerique)
#     http://mysql:3306       (depuis strapi-journal-numerique)

services:
  next-journal-numerique   → accessible sur journal-numerique-net
  strapi-journal-numerique   → accessible sur journal-numerique-net
  ct-mysql-1  → accessible sur journal-numerique-net
  ct-postgres → accessible sur journal-numerique-net
  nginx       → expose les ports publics 80/443/444/1337/1338
```

### 2.4 Volumes persistants

| Volume | Contenu | Criticité |
|---|---|---|
| `mysql_data` | Base de données MySQL (strapi-journal-numerique) | Critique |
| `postgres_data` | Base de données PostgreSQL (abonnement) | Critique |
| `strapi_journal_numerique_uploads` | Médias uploadés dans strapi-journal-numerique | Élevée |
| `strapi_uploads` | Médias uploadés dans strapi-abonnement-numerique | Élevée |
| `/etc/letsencrypt` | Certificats SSL Let's Encrypt | Critique |

---

## 3. FRONTEND — next-ct

### 3.1 Stack technique

| Technologie | Version | Rôle |
|---|---|---|
| **Next.js** | 16.2.6 | Framework React — App Router, SSR, SSG |
| **React** | 19.2.4 | Bibliothèque UI |
| **TypeScript** | ^5 | Typage statique |
| **Tailwind CSS** | v4 | Styles utilitaires |
| **Radix UI** | ^1.x | Composants accessibles (Dialog, Tabs, Accordion…) |
| **Framer Motion** | ^12 | Animations fluides |
| **Lucide React** | ^0.453 | Icônes SVG |
| **React Hook Form** | ^7 | Gestion de formulaires |
| **Zod** | ^4 | Validation de schémas |
| **Axios** | ^1.12 | Client HTTP |
| **next-themes** | ^0.4 | Thème clair/sombre |
| **Embla Carousel** | ^8 | Carrousels |
| **Recharts** | ^2 | Graphiques |

### 3.2 Architecture applicative

```
next-journal-numerique/
├── app/                        Next.js App Router
│   ├── layout.tsx              Layout racine (Header, Footer, Providers)
│   ├── page.tsx                Page Accueil → src-pages/Home.tsx
│   ├── [rubrique]/page.tsx     Pages Rubriques dynamiques
│   ├── articles/[slug]/        Pages Article
│   ├── kiosque/                Pages Kiosque + Archives
│   ├── gouvernement/           Pages Gouvernement
│   ├── personnalites/          Pages Personnalités
│   ├── emplois/                Pages Emplois + AO
│   ├── search/                 Page Recherche
│   ├── subscription/           Page Abonnement
│   └── account/                Espace personnel
│
├── src-pages/                  Composants pages (logique UI)
│   ├── Home.tsx
│   ├── Article.tsx
│   ├── Rubrique.tsx
│   ├── Kiosque.tsx
│   ├── KiosqueArchives.tsx
│   ├── Subscription.tsx
│   └── UserAccount.tsx
│
├── components/                 Composants réutilisables
│   ├── Header.tsx
│   ├── Footer.tsx
│   ├── KiosqueReader.tsx       Lecteur PDF intégré
│   ├── EmptyState.tsx
│   └── ui/                     Composants Radix/shadcn
│
├── lib/
│   ├── hooks.ts                Tous les hooks API (useArticles, useEditions…)
│   ├── kiosqueData.ts          Types et données kiosque
│   ├── editionAccess.ts        Gestion des droits d'accès aux éditions
│   └── utils.ts                Utilitaires
│
└── next.config.ts              Config Next.js (remotePatterns, standalone)
```

### 3.3 Stratégie de rendu

| Page | Stratégie | Justification |
|---|---|---|
| Accueil | ISR (`revalidate: 180s`) | Fraîcheur acceptable, performance |
| Rubrique | ISR (`revalidate: 180s`) | Contenu fréquemment mis à jour |
| Article | SSR | Vérification token côté serveur, paywall |
| Kiosque | SSR | Droits d'accès dynamiques |
| Recherche | SSR | Résultats temps réel |
| Gouvernement | ISR (`revalidate: 600s`) | Contenu peu volatile |
| Abonnement | SSR | Offres et prix dynamiques |

### 3.4 Pattern variables d'environnement

```
STRAPI_URL=http://strapi-journal-numerique:1337           # Serveur → serveur (réseau Docker interne)
                                            # Jamais exposé au navigateur
                                            # Utilisé dans les Server Components / API routes

NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338
                                            # Client → serveur (HTTPS public)
                                            # Baked au moment du docker build
                                            # Utilisé dans les Client Components (hooks.ts)

STRAPI_API_TOKEN=xxxx                       # Token API Strapi (lecture publique)
                                            # Server-side uniquement
```

### 3.5 Dockerfile — Build multi-stage

```dockerfile
# Stage 1 — deps    : installation npm isolée
# Stage 2 — builder : next build avec NEXT_PUBLIC_STRAPI_URL injecté en ARG
# Stage 3 — runner  : image minimale node:20-alpine, utilisateur non-root (nextjs:1001)
#                     Output standalone (.next/standalone)
EXPOSE 3000
```

---

## 4. BACKEND — strapi-journal-numerique (Strapi v5)

### 4.1 Stack technique

| Technologie | Version | Rôle |
|---|---|---|
| **Strapi** | 5.46.0 | CMS headless — API REST auto-générée |
| **Node.js** | ≥20.x | Runtime |
| **TypeScript** | ^5 | Typage |
| **MySQL2** | 3.20.0 | Driver base de données |
| **CKEditor plugin** | ^1.1.2 | Éditeur riche (alternatif aux Blocks) |
| **Users & Permissions** | 5.46.0 | Gestion rôles et droits API |

### 4.2 Types de contenu (Content Types)

21 types définis dans `strapi-journal-numerique/src/api/` :

| Type | Clé API | Description |
|---|---|---|
| `article` | `/api/articles` | Articles éditoriaux — cœur du système |
| `author` | `/api/authors` | Profils journalistes et auteurs |
| `category` | `/api/categories` | Rubriques éditorial (relation article) |
| `rubric` | `/api/rubrics` | Sous-rubriques |
| `breaking-news` | `/api/breaking-news` | Alertes défilantes |
| `global` | `/api/global` | Configuration globale du site |
| `about` | `/api/about` | Page À propos |
| `institutional-page` | `/api/institutional-pages` | Pages légales |
| `fact-check` | `/api/fact-checks` | Articles vérification |
| `multimedia-item` | `/api/multimedia-items` | Vidéos, podcasts, galeries |
| `kiosque-edition` | `/api/kiosque-editions` | Éditions PDF du journal |
| `personality` | `/api/personalities` | Personnalités camerounaises |
| `government-personality` | `/api/government-personalities` | Membres du gouvernement |
| `government-function` | `/api/government-functions` | Fonctions ministérielles |
| `government-mandate` | `/api/government-mandates` | Historique mandats |
| `government-event` | `/api/government-events` | Événements institutionnels |
| `job` | `/api/jobs` | Offres d'emploi |
| `tender` | `/api/tenders` | Appels d'offres |
| `subscription-plan` | `/api/subscription-plans` | Plans d'abonnement affichés |
| `promo-code` | `/api/promo-codes` | Codes promotionnels |
| `ad-package` | `/api/ad-packages` | Offres régie publicitaire |

### 4.3 Structure des appels API depuis next-journal-numerique

```typescript
// lib/hooks.ts — pattern générique
const BASE_URL = process.env.NEXT_PUBLIC_STRAPI_URL;  // côté client
const SERVER_URL = process.env.STRAPI_URL;             // côté serveur

// Exemple appel articles
GET /api/articles?
  populate=coverImage,author,category,rubric
  &filters[category][slug][$eq]=politique
  &sort=publishedAt:desc
  &pagination[limit]=12
  &pagination[start]=0

// Exemple appel éditions kiosque
GET /api/kiosque-editions?
  populate=cover
  &sort=publishDate:desc
  &pagination[limit]=100
```

### 4.4 Permissions API publiques (rôle Public)

| Endpoint | Méthode | Accès public |
|---|---|---|
| `/api/articles` | GET | ✅ (champs non-premium) |
| `/api/articles/:id` | GET | ✅ |
| `/api/categories` | GET | ✅ |
| `/api/rubrics` | GET | ✅ |
| `/api/authors` | GET | ✅ |
| `/api/breaking-news` | GET | ✅ |
| `/api/global` | GET | ✅ |
| `/api/kiosque-editions` | GET | ✅ (métadonnées) |
| `/api/kiosque-editions/:id/download` | GET | 🔒 Token vérifié |
| `/api/personalities` | GET | ✅ |
| `/api/government-personalities` | GET | ✅ |
| `/api/jobs` | GET | ✅ |
| `/api/tenders` | GET | ✅ |
| `/api/subscription-plans` | GET | ✅ |
| `/api/promo-codes` | GET | 🔒 Auth requise |
| `/api/fact-checks` | GET | ✅ |
| `/api/multimedia-items` | GET | ✅ |

### 4.5 Dockerfile

```dockerfile
FROM node:20-alpine
# Build tools requis pour certains packages natifs (python3, make, g++)
RUN npm ci --legacy-peer-deps
RUN npm run build
EXPOSE 1337
CMD ["npm", "run", "start"]
```

---

## 5. BASE DE DONNÉES

### 5.1 MySQL 8.0 (strapi-journal-numerique)

```
Container : ct-mysql-1
Image     : mysql:8.0
Volume    : mysql_data:/var/lib/mysql
Réseau    : journal-numerique-net (interne uniquement — non exposé)
Port      : 3306 (accessible uniquement depuis strapi-journal-numerique)

Variables :
  MYSQL_ROOT_PASSWORD = ${MYSQL_ROOT_PASSWORD}
  MYSQL_DATABASE      = ${MYSQL_DATABASE}
  MYSQL_USER          = ${MYSQL_USER}
  MYSQL_PASSWORD      = ${MYSQL_PASSWORD}

Healthcheck : mysqladmin ping toutes les 10s
```

**Schéma logique (tables principales générées par Strapi) :**

```
articles              ← contenu éditorial principal
  ├── id, title, content (JSON blocks), slug
  ├── is_premium (boolean)
  ├── published_at, created_at
  ├── cover_image_id → FK: files
  ├── author_id      → FK: authors
  ├── category_id    → FK: categories
  └── rubric_id      → FK: rubrics

kiosque_editions
  ├── id, edition_id, edition_number
  ├── publish_date, pages, price
  ├── publication (enum: CT | Nyanga | CT Weekend)
  ├── cover_id → FK: files
  └── file_url (PDF)

files (Strapi upload)
  ├── id, name, url, mime, size
  └── provider (local | S3)

[+ 18 autres tables correspondant aux content types]
```

### 5.2 PostgreSQL 16 (strapi-abonnement-numerique)

```
Container : ct-postgres-1
Image     : postgres:16-alpine
Volume    : postgres_data:/var/lib/postgresql/data
Réseau    : journal-numerique-net (interne uniquement)
Port      : 5432 (accessible uniquement depuis strapi abonnement)
```

*Contient les données de la plateforme d'abonnement : utilisateurs, abonnements, paiements, codes promo.*

### 5.3 Adminer (outil d'administration BDD)

```
Container : ct-adminer-1
Image     : adminer:latest
Accès     : http://srv1603650.hstgr.cloud:8080 (port interne uniquement)
Usage     : Inspection et debug des deux bases en développement
```

---

## 6. STOCKAGE MÉDIAS

### 6.1 Provider actuel — Local (Strapi Upload)

Les fichiers uploadés (images, PDF éditions) sont stockés localement dans le container Strapi :

```
Container : strapi-journal-numerique
Chemin    : /app/public/uploads/
Volume    : strapi_journal_numerique_uploads:/app/public/uploads
URL       : https://srv1603650.hstgr.cloud:1338/uploads/[fichier]
```

**Flux d'upload :**
```
Rédacteur (navigateur)
    → POST /api/upload (multipart/form-data)
    → Strapi valide le fichier (type MIME, taille)
    → Stockage dans /public/uploads/
    → Retourne { url: "/uploads/nom_fichier.jpg", ... }
    → next-journal-numerique utilise mediaUrl() pour construire l'URL complète
```

**Fonction `mediaUrl()` (lib/hooks.ts) :**
```typescript
function mediaUrl(media: any): string {
  if (!media?.url) return "";
  const url = media.url;
  // Si URL relative → préfixer avec STRAPI_URL
  if (url.startsWith("/")) return `${STRAPI_URL}${url}`;
  return url;
}
```

### 6.2 Évolution recommandée — Stockage objet (S3 / MinIO)

Pour la mise à l'échelle, migrer vers un stockage objet externe :

```
Provider recommandé : MinIO (self-hosted) ou AWS S3
Plugin Strapi       : @strapi/provider-upload-aws-s3
Avantages           : Indépendance du container, CDN possible, backups séparés
```

---

## 7. REVERSE PROXY — NGINX

### 7.1 Configuration des blocs serveur

```nginx
# /opt/ct/nginx.conf → monté dans nginx:alpine

# Bloc 1 : HTTP → HTTPS redirect
server {
  listen 80;
  return 301 https://$host$request_uri;
}

# Bloc 2 : HTTPS :443 → Abonnement front (nextjs:3000)
server {
  listen 443 ssl;
  ssl_certificate     /etc/letsencrypt/live/srv1603650.hstgr.cloud/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/srv1603650.hstgr.cloud/privkey.pem;
  location /api/ { proxy_pass http://strapi-abonnement-numerique:1337; }
  location /     { proxy_pass http://next-abonnement-numerique:3000; }
}

# Bloc 3 : HTTPS :444 → CT éditorial front (next-journal-numerique:3000)
server {
  listen 444 ssl;
  ssl_certificate     /etc/letsencrypt/.../fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/.../privkey.pem;
  location /api/ { proxy_pass http://strapi-journal-numerique:1337; }
  location /     { proxy_pass http://next-journal-numerique:3000; }
}

# Bloc 4 : HTTPS :1337 → Strapi abonnement (strapi:1337)
server {
  listen 1337 ssl;
  location / { proxy_pass http://strapi-abonnement-numerique:1337; }
}

# Bloc 5 : HTTPS :1338 → Strapi CT (strapi-journal-numerique:1337)
server {
  listen 1338 ssl;
  location / { proxy_pass http://strapi-journal-numerique:1337; }
}
```

### 7.2 En-têtes proxy (à configurer)

```nginx
proxy_set_header Host              $host;
proxy_set_header X-Real-IP         $remote_addr;
proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
proxy_set_header X-Forwarded-Proto $scheme;
proxy_read_timeout                 300s;
client_max_body_size               50m;   # Pour les uploads PDF kiosque
```

---

## 8. SÉCURITÉ

### 8.1 Transport — HTTPS / TLS

```
Certificats : Let's Encrypt (Certbot)
Chemin      : /etc/letsencrypt/live/srv1603650.hstgr.cloud/
Renouvellement : automatique via cron ou certbot renew
Protocoles  : TLS 1.2 / TLS 1.3
```

### 8.2 Authentification API — Tokens Strapi

```
Type 1 — API Token (lecture publique)
  Utilisé par : next-journal-numerique (header Authorization: Bearer <token>)
  Droits      : lecture seule sur les endpoints publics
  Stockage    : variable d'env STRAPI_API_TOKEN (côté serveur uniquement)

Type 2 — Admin JWT
  Utilisé par : rédacteurs (interface Strapi Admin)
  Durée       : session admin (configurable dans Strapi)
  Stockage    : cookie HttpOnly côté navigateur
```

### 8.3 Session partagée CT ↔ Abonnement (à implémenter — Phase 6)

```
Architecture cible :

Plateforme Abonnement (émetteur)
  → Authentification réussie
  → Génère JWT signé (clé secrète partagée)
  → Pose cookie :
      Name     : ct_session
      HttpOnly : true          (inaccessible au JavaScript)
      Secure   : true          (HTTPS uniquement)
      SameSite : Lax
      Domain   : .hstgr.cloud  (domaine parent partagé)
      MaxAge   : 86400         (24h)

Plateforme CT (consommateur)
  → Lit le cookie ct_session à chaque requête
  → Vérifie la signature JWT (clé partagée)
  → Appelle GET /api/me/subscription (API Abonnement)
  → Cache le résultat en mémoire (5 min) pour éviter les appels répétés
  → Accorde ou refuse l'accès au contenu premium
```

### 8.4 Variables sensibles — Gestion des secrets

```bash
# /opt/ct/.env  (fichier non versionné, droits 600)

# MySQL strapi-journal-numerique
MYSQL_ROOT_PASSWORD=...
MYSQL_DATABASE=...
MYSQL_USER=...
MYSQL_PASSWORD=...

# Strapi CT
APP_KEYS=...
API_TOKEN_SALT=...
ADMIN_JWT_SECRET=...
TRANSFER_TOKEN_SALT=...
JWT_SECRET=...
STRAPI_JOURNAL_NUMERIQUE_API_TOKEN=...

# Strapi abonnement
# [variables similaires pour l'autre instance]
```

**Règles de sécurité :**
- `.env` jamais commité dans Git (`.gitignore`)
- Droits fichier : `chmod 600 /opt/ct/.env`
- Rotation des secrets tous les 6 mois minimum
- Tokens API Strapi à portée minimale (lecture seule pour le front)

### 8.5 Isolation réseau Docker

```
Principe : les bases de données ne sont JAMAIS exposées à l'extérieur

ct-mysql-1   → port 3306 NON publié (accessible uniquement via journal-numerique-net)
ct-postgres  → port 5432 NON publié (accessible uniquement via journal-numerique-net)
ct-adminer   → port 8080 NON publié (accessible en local uniquement)

Seul nginx expose les ports publics : 80, 443, 444, 1337, 1338
```

### 8.6 Mesures à implémenter

| Mesure | Statut | Priorité |
|---|---|---|
| HTTPS Let's Encrypt | ✅ Actif | — |
| Tokens API Strapi (lecture) | ✅ Actif | — |
| Variables env non versionnées | ✅ Actif | — |
| BDD non exposées | ✅ Actif | — |
| Session partagée JWT | 📅 Phase 6 | Critique |
| Rate limiting nginx | ❌ Manquant | Élevé |
| En-têtes sécurité HTTP (CSP, HSTS) | ❌ Manquant | Élevé |
| Fail2ban (SSH brute-force) | ❌ Manquant | Moyen |
| Audit de sécurité régulier | ❌ Manquant | Moyen |

---

## 9. CI/CD & DÉPLOIEMENT

### 9.1 Flux de déploiement actuel (manuel)

```
Développeur local
    │
    (git push → GitHub)
    │
    ▼
GitHub — repo next-journal-numerique / strapi-journal-numerique
    │
    [Déploiement manuel sur VPS]
    │
    ▼
VPS : /tmp/next-journal-numerique (clone du repo)
    │
    (docker build --build-arg NEXT_PUBLIC_STRAPI_URL=... -t ghcr.io/.../next-journal-numerique:latest .)
    │
    ▼
Image Docker taguée :latest
    │
    (cd /opt/ct && docker compose up -d --no-deps next-journal-numerique)
    │
    ▼
Container redémarré avec la nouvelle image ✅
```

> **Note :** GitHub Actions est désactivé (limites de facturation). Le déploiement est entièrement manuel. Voir `PLAN_DEPLOIEMENT.md` pour les commandes complètes.

### 9.2 Flux CI/CD cible (à activer)

```
git push → main
    │
    ▼
GitHub Actions (.github/workflows/deploy.yml)
    ├── Lint + TypeScript check
    ├── docker build
    ├── docker push ghcr.io (image taguée avec SHA du commit)
    └── SSH vers VPS :
            docker pull ghcr.io/.../next-journal-numerique:latest
            docker compose up -d --no-deps next-journal-numerique
            docker compose restart nginx
```

---

## 10. MONITORING & OBSERVABILITÉ

### 10.1 Logs disponibles

```bash
# Logs nginx (accès + erreurs)
docker logs ct-nginx-1 -f

# Logs next-journal-numerique (erreurs Next.js)
docker logs ct-next-journal-numerique-1 -f

# Logs strapi-journal-numerique (erreurs Strapi, requêtes SQL)
docker logs ct-strapi-journal-numerique-1 -f

# Logs MySQL
docker logs ct-mysql-1 -f
```

### 10.2 Healthchecks Docker

```yaml
mysql:
  healthcheck:
    test: ["CMD", "mysqladmin", "ping", "-h", "localhost"]
    interval: 10s
    timeout: 5s
    retries: 10
    start_period: 30s
```

### 10.3 Métriques à surveiller

| Métrique | Seuil d'alerte | Outil recommandé |
|---|---|---|
| Uptime container next-journal-numerique | < 99% | Docker healthcheck + alerting |
| Temps de réponse API Strapi | > 2s | Nginx access log + analyse |
| Espace disque VPS | > 80% utilisé | cron + alerte email |
| Mémoire RAM | > 85% utilisée | `docker stats` + alerte |
| Renouvellement SSL | < 30 jours | Certbot auto-renew |
| Taille base MySQL | > 5GB | cron + backup monitoring |

### 10.4 Outils à implémenter

```
Court terme  : Uptime Kuma (self-hosted, monitoring HTTP simple)
Moyen terme  : Prometheus + Grafana (métriques Docker + Node.js)
Long terme   : Sentry (error tracking front-end et back-end)
```

---

## 11. PERFORMANCES

### 11.1 Optimisations Next.js

| Technique | Config | Statut |
|---|---|---|
| Build standalone | `output: "standalone"` | ✅ |
| Static Times (ISR) | `staleTimes: { static: 180 }` | ✅ |
| Images optimisées | `next/image` avec `remotePatterns` | ✅ |
| TypeScript build | `ignoreBuildErrors: true` (prod) | ✅ |
| Code splitting | Automatique Next.js | ✅ |
| Bundle analyzer | Non configuré | ❌ |

### 11.2 Cibles de performance

| Indicateur | Cible | Mesure |
|---|---|---|
| LCP (Largest Contentful Paint) | < 2.5s | Google PageSpeed |
| FID / INP | < 200ms | Core Web Vitals |
| CLS | < 0.1 | Core Web Vitals |
| TTFB (Time to First Byte) | < 600ms | nginx access log |
| Taille bundle JS | < 500KB gzippé | next build output |

---

## 12. DÉPENDANCES INTER-SERVICES

```
┌─────────────────────────────────────────────────────────────────────┐
│                      MATRICE DE DÉPENDANCES                         │
│                                                                     │
│  Service         Dépend de              Via                         │
│  ──────────────────────────────────────────────────────────────     │
│  next-journal-numerique    ← strapi-journal-numerique              HTTP (réseau Docker)         │
│  next-journal-numerique    ← API Abonnement         HTTPS (Phase 6)              │
│  strapi-journal-numerique    ← ct-mysql-1             TCP 3306 (réseau Docker)     │
│  nginx        ← next-journal-numerique             HTTP :3000 (réseau Docker)   │
│  nginx        ← strapi-journal-numerique             HTTP :1337 (réseau Docker)   │
│  nginx        ← /etc/letsencrypt      Volume bind                  │
│  nginx        ← ./nginx.conf          Volume bind                  │
│                                                                     │
│  Démarrage ordonné :                                                │
│  ct-mysql-1 (healthy) → strapi-journal-numerique → next-journal-numerique → nginx              │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 13. DÉCISIONS D'ARCHITECTURE

| Décision | Choix | Alternatives écartées | Raison |
|---|---|---|---|
| CMS | Strapi v5 | WordPress, Contentful | Open-source, API REST auto, TypeScript natif |
| Frontend | Next.js App Router | SvelteKit, Nuxt | Écosystème React, SSR/ISR natif, standalone build |
| Base de données | MySQL 8.0 | PostgreSQL, MongoDB | Compatibilité Strapi, familiarité équipe |
| Containerisation | Docker + Compose | VM bare-metal, Kubernetes | Simplicité VPS unique, reproductibilité |
| Proxy | Nginx | Traefik, Caddy | Performance, maturité, documentation abondante |
| SSL | Let's Encrypt | Certificats payants | Gratuit, renouvellement automatique |
| Stockage médias | Local (Strapi) | S3, MinIO | Simplicité initiale — migration S3 prévue |
| Auth partagée | JWT Cookie | OAuth, SSO tiers | Contrôle total, pas de dépendance externe |

---

*Document maintenu par l'équipe technique. Mettre à jour à chaque changement d'infrastructure ou de version majeure.*
