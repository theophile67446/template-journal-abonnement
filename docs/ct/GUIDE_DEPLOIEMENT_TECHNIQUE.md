# Guide Technique de Déploiement VPS
## Plateforme Numérique Cameroon Tribune

**Référence** : CT-DOC-DEPLOY-001  
**Version** : 1.0  
**Date** : Mai 2026  
**Serveur** : `srv1603650.hstgr.cloud` — VPS Hostinger (Linux)  
**Répertoire de travail VPS** : `/opt/ct/`

---

## Table des matières

1. [Vue d'ensemble de l'architecture](#1-vue-densemble-de-larchitecture)
2. [Services Docker](#2-services-docker)
3. [Dockerfiles — Analyse détaillée](#3-dockerfiles--analyse-détaillée)
4. [docker-compose.yml — Template complet](#4-docker-composeyml--template-complet)
5. [nginx.conf — Configuration reverse proxy](#5-nginxconf--configuration-reverse-proxy)
6. [Variables d'environnement — Référence complète](#6-variables-denvironnement--référence-complète)
7. [Réseau Docker et topologie](#7-réseau-docker-et-topologie)
8. [Volumes persistants](#8-volumes-persistants)
9. [Déploiement initial (première fois)](#9-déploiement-initial-première-fois)
10. [Mises à jour (déploiements continus)](#10-mises-à-jour-déploiements-continus)
11. [Rollback](#11-rollback)
12. [SSL — Let's Encrypt](#12-ssl--lets-encrypt)
13. [Sauvegardes](#13-sauvegardes)
14. [Monitoring et dépannage](#14-monitoring-et-dépannage)
15. [Référence rapide des commandes](#15-référence-rapide-des-commandes)

---

## 1. Vue d'ensemble de l'architecture

### 1.1 Schéma de flux

```
                          INTERNET
                              │
                         HTTPS/TLS
                              │
              ┌───────────────▼───────────────┐
              │         NGINX :80/:443/:444    │
              │         :1337/:1338            │
              │   (Reverse proxy + SSL term.)  │
              └──┬──────────┬──────────┬───┬──┘
                 │          │          │   │
           :443  │    :444  │   :1337  │   │ :1338
                 ▼          ▼          ▼   ▼
            ┌────────┐ ┌─────────┐ ┌──────┐ ┌──────────┐
            │ nextjs │ │next-journal-numerique│ │strapi│ │strapi-journal-numerique │
            │  :3000 │ │  :3000  │ │ :1337│ │   :1337  │
            │ (abo.) │ │(éditorial)│(abo.)│ │(éditorial)│
            └───┬────┘ └─────────┘ └──┬───┘ └────┬─────┘
                │                     │           │
                ▼                     ▼           ▼
           ┌────────┐           ┌──────────┐  ┌──────┐
           │postgres│           │ postgres │  │mysql │
           │  :5432 │           │  :5432   │  │ :3306│
           │ (abo.) │           │  (abo.)  │  │ (ct) │
           └────────┘           └──────────┘  └──────┘
```

> **Note** : `nextjs` (abonnement) accède uniquement à `strapi` (strapi-abonnement-numerique).  
> `next-journal-numerique` (éditorial) accède uniquement à `strapi-journal-numerique` (strapi-journal-numerique) via `NEXT_PUBLIC_STRAPI_URL` bakée au build.

### 1.2 URLs de production

| Service | URL publique | Description |
|---|---|---|
| next-journal-numerique (éditorial) | `https://srv1603650.hstgr.cloud:444` | Site editorial public |
| strapi-journal-numerique — Admin | `https://srv1603650.hstgr.cloud:1338/admin` | CMS éditorial |
| strapi-journal-numerique — API REST | `https://srv1603650.hstgr.cloud:1338/api` | API publique articles |
| Abonnement (front) | `https://srv1603650.hstgr.cloud:443` | Espace abonnés |
| Abonnement — Admin | `https://srv1603650.hstgr.cloud:1337/admin` | CMS abonnements |
| Abonnement — API REST | `https://srv1603650.hstgr.cloud:1337/api` | API abonnements |

### 1.3 Repos GitHub → Images Docker

| Repo GitHub | Visibilité | Image Docker GHCR | Service |
|---|---|---|---|
| `theophile67446/strapi-journal-numerique` | Public | `ghcr.io/theophile67446/strapi-journal-numerique:latest` | `strapi-journal-numerique` |
| `theophile67446/next-journal-numerique` | Public | `ghcr.io/theophile67446/next-journal-numerique:latest` | `next-journal-numerique` |
| `theophile67446/strapi-abonnement-numerique` | **Privé** | `ghcr.io/theophile67446/strapi-abonnement-numerique:latest` | `strapi` |
| `theophile67446/next-abonnement-numerique` | **Privé** | `ghcr.io/theophile67446/next-abonnement-numerique:latest` | `nextjs` |

---

## 2. Services Docker

### 2.1 Tableau des services

| Service | Image | Port interne | Port externe (via Nginx) | Base de données | Rôle |
|---|---|---|---|---|---|
| `nginx` | `nginx:alpine` | 80, 443, 444, 1337, 1338 | 80, 443, 444, 1337, 1338 | — | Reverse proxy + SSL |
| `strapi-journal-numerique` | `strapi-journal-numerique:latest` | 1337 | 1338 | `mysql:3306` | CMS éditorial (Strapi v5) |
| `next-journal-numerique` | `next-journal-numerique:latest` | 3000 | 444 | — (stateless) | Frontend éditorial (Next.js) |
| `mysql` | `mysql:8.0` | 3306 | non exposé | — | BDD strapi-journal-numerique |
| `strapi` | `strapi-abonnement-numerique:latest` | 1337 | 1337 | `postgres:5432` | CMS abonnements (Strapi v5) |
| `nextjs` | `next-abonnement-numerique:latest` | 3000 | 443 | — (stateless) | Frontend abonnements (Next.js) |
| `postgres` | `postgres:16-alpine` | 5432 | non exposé | — | BDD abonnement |

### 2.2 Noms des containers (convention Docker Compose)

Docker Compose génère les noms sous la forme `<projet>_<service>_<numéro>`. Le projet est déterminé par le nom du répertoire contenant `docker-compose.yml` (`ct`).

| Container | Service Compose |
|---|---|
| `ct-nginx-1` | `nginx` |
| `ct-strapi-journal-numerique-1` | `strapi-journal-numerique` |
| `ct-next-journal-numerique-1` | `next-journal-numerique` |
| `ct-mysql-1` | `mysql` |
| `ct-strapi-1` | `strapi` |
| `ct-nextjs-1` | `nextjs` |
| `ct-postgres-1` | `postgres` |

---

## 3. Dockerfiles — Analyse détaillée

### 3.1 strapi-journal-numerique (`strapi-journal-numerique`) — Strapi éditorial

**Fichier** : `strapi-journal-numerique/Dockerfile`

```dockerfile
FROM node:20-alpine
WORKDIR /app

# Dépendances système pour les modules natifs (sqlite, argon2, etc.)
RUN apk add --no-cache python3 make g++

# Installer uniquement les dépendances de prod
COPY package.json package-lock.json* ./
RUN npm ci --legacy-peer-deps

# Copier le code source et builder Strapi
COPY . .
RUN npm run build

EXPOSE 1337
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=1337

CMD ["npm", "run", "start"]
```

**Points clés :**
- Image de base : `node:20-alpine` (légère, Node 20 LTS requis par Strapi v5)
- Build en une seule étape (pas de multi-stage — Strapi a besoin des devDeps pour le build admin)
- `apk add python3 make g++` : nécessaire pour compiler les modules natifs (better-sqlite3, argon2)
- `npm ci --legacy-peer-deps` : évite les conflits de peers lors de l'install
- `npm run build` : compile le panel admin Strapi (React)
- Démarre avec `npm run start` (mode production, pas `develop`)
- **Dépendances notables** : `@strapi/strapi 5.46.0`, `mysql2 3.20.0`, `@ckeditor/strapi-plugin-ckeditor`

### 3.2 next-journal-numerique (`next-journal-numerique`) — Next.js éditorial

**Fichier** : `next-journal-numerique/Dockerfile`

```dockerfile
# ── Stage 1 : Installation des dépendances ──────────────────────────────────
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci --legacy-peer-deps

# ── Stage 2 : Build Next.js ─────────────────────────────────────────────────
FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Variable bakée au moment du build (ISR + URLs côté client)
ARG NEXT_PUBLIC_STRAPI_URL
ENV NEXT_PUBLIC_STRAPI_URL=$NEXT_PUBLIC_STRAPI_URL

RUN npm run build

# ── Stage 3 : Image de production (standalone) ──────────────────────────────
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

# Utilisateur non-root pour la sécurité
RUN addgroup --system --gid 1001 nodejs
RUN adduser  --system --uid 1001 nextjs

# Copier uniquement le nécessaire depuis le builder
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

CMD ["node", "server.js"]
```

**Points clés :**
- **Multi-stage build** : image finale beaucoup plus légère (pas de node_modules de dev)
- `output: "standalone"` dans `next.config.ts` : génère un serveur Node autonome sans node_modules
- `NEXT_PUBLIC_STRAPI_URL` est un **build ARG** — la valeur est fixée au moment du build Docker, pas à l'exécution. Doit être passée avec `--build-arg` lors du `docker build`
- Utilisateur non-root `nextjs:nodejs` (uid 1001) pour la sécurité
- Configuration Next.js : `staleTimes.static = 180s` (ISR), `output: "standalone"`

> **Implication importante** : Changer `NEXT_PUBLIC_STRAPI_URL` nécessite de **rebuilder** l'image. Il ne suffit pas de redémarrer le container.

### 3.3 strapi-abonnement-numerique et abonnement

Ces repos sont privés. Leurs Dockerfiles suivent le même pattern :
- `strapi-abonnement-numerique` : identique à `strapi-journal-numerique` (Strapi + node:20-alpine, une étape)
- `abonnement` : identique à `next-journal-numerique` (multi-stage standalone, `NEXT_PUBLIC_STRAPI_URL` en build arg)

---

## 4. docker-compose.yml — Template complet

Ce fichier vit uniquement sur le VPS à `/opt/ct/docker-compose.yml`. Voici le template de référence :

```yaml
version: "3.9"

services:

  # ── Reverse proxy ────────────────────────────────────────────────────────
  nginx:
    image: nginx:alpine
    container_name: ct-nginx-1
    restart: always
    ports:
      - "80:80"
      - "443:443"
      - "444:444"
      - "1337:1337"
      - "1338:1338"
    volumes:
      - ./nginx.conf:/etc/nginx/conf.d/default.conf:ro
      - /etc/letsencrypt:/etc/letsencrypt:ro
    depends_on:
      strapi-journal-numerique:
        condition: service_healthy
      next-journal-numerique:
        condition: service_started
      strapi:
        condition: service_healthy
      nextjs:
        condition: service_started
    networks:
      - journal-numerique-net

  # ── strapi-journal-numerique (Strapi éditorial) ──────────────────────────────────────────
  strapi-journal-numerique:
    image: ghcr.io/theophile67446/strapi-journal-numerique:latest
    container_name: ct-strapi-journal-numerique-1
    restart: always
    environment:
      HOST: 0.0.0.0
      PORT: 1337
      NODE_ENV: production
      DATABASE_CLIENT: mysql
      DATABASE_HOST: mysql
      DATABASE_PORT: 3306
      DATABASE_NAME: ${MYSQL_DATABASE}
      DATABASE_USERNAME: ${MYSQL_USER}
      DATABASE_PASSWORD: ${MYSQL_PASSWORD}
      APP_KEYS: ${STRAPI_JOURNAL_NUMERIQUE_APP_KEYS}
      API_TOKEN_SALT: ${STRAPI_JOURNAL_NUMERIQUE_API_TOKEN_SALT}
      ADMIN_JWT_SECRET: ${STRAPI_JOURNAL_NUMERIQUE_ADMIN_JWT_SECRET}
      TRANSFER_TOKEN_SALT: ${STRAPI_JOURNAL_NUMERIQUE_TRANSFER_TOKEN_SALT}
      JWT_SECRET: ${STRAPI_JOURNAL_NUMERIQUE_JWT_SECRET}
    volumes:
      - strapi_journal_numerique_uploads:/app/public/uploads
    depends_on:
      mysql:
        condition: service_healthy
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://localhost:1337/_health"]
      interval: 30s
      timeout: 10s
      retries: 5
      start_period: 60s
    networks:
      - journal-numerique-net

  # ── next-journal-numerique (Next.js éditorial) ─────────────────────────────────────────
  next-journal-numerique:
    image: ghcr.io/theophile67446/next-journal-numerique:latest
    container_name: ct-next-journal-numerique-1
    restart: always
    environment:
      NODE_ENV: production
      PORT: 3000
      # NEXT_PUBLIC_STRAPI_URL est bakée dans l'image au build
      # Passer STRAPI_JOURNAL_NUMERIQUE_API_TOKEN si le front a besoin du token à runtime
      STRAPI_JOURNAL_NUMERIQUE_API_TOKEN: ${STRAPI_JOURNAL_NUMERIQUE_API_TOKEN}
    networks:
      - journal-numerique-net

  # ── MySQL (BDD strapi-journal-numerique) ──────────────────────────────────────────────────
  mysql:
    image: mysql:8.0
    container_name: ct-mysql-1
    restart: always
    environment:
      MYSQL_ROOT_PASSWORD: ${MYSQL_ROOT_PASSWORD}
      MYSQL_DATABASE: ${MYSQL_DATABASE}
      MYSQL_USER: ${MYSQL_USER}
      MYSQL_PASSWORD: ${MYSQL_PASSWORD}
    volumes:
      - mysql_data:/var/lib/mysql
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "localhost", "-u", "root", "-p${MYSQL_ROOT_PASSWORD}"]
      interval: 10s
      timeout: 5s
      retries: 10
      start_period: 30s
    networks:
      - journal-numerique-net

  # ── strapi-abonnement-numerique (Strapi) ─────────────────────────────────────────────
  strapi:
    image: ghcr.io/theophile67446/strapi-abonnement-numerique:latest
    container_name: ct-strapi-1
    restart: always
    environment:
      HOST: 0.0.0.0
      PORT: 1337
      NODE_ENV: production
      DATABASE_CLIENT: postgres
      DATABASE_HOST: postgres
      DATABASE_PORT: 5432
      DATABASE_NAME: ${POSTGRES_DB}
      DATABASE_USERNAME: ${POSTGRES_USER}
      DATABASE_PASSWORD: ${POSTGRES_PASSWORD}
      APP_KEYS: ${STRAPI_APP_KEYS}
      API_TOKEN_SALT: ${STRAPI_API_TOKEN_SALT}
      ADMIN_JWT_SECRET: ${STRAPI_ADMIN_JWT_SECRET}
      TRANSFER_TOKEN_SALT: ${STRAPI_TRANSFER_TOKEN_SALT}
      JWT_SECRET: ${STRAPI_JWT_SECRET}
      FRONTEND_URL: ${FRONTEND_URL}
      SMTP_EMAIL: ${SMTP_EMAIL}
      SMTP_PASSWORD: ${SMTP_PASSWORD}
      R2_ACCESS_KEY_ID: ${R2_ACCESS_KEY_ID}
      R2_SECRET_ACCESS_KEY: ${R2_SECRET_ACCESS_KEY}
      R2_BUCKET: ${R2_BUCKET}
      R2_ENDPOINT: ${R2_ENDPOINT}
      R2_PUBLIC_URL: ${R2_PUBLIC_URL}
      STRAPI_RUN_MODE: ${STRAPI_RUN_MODE}
    volumes:
      - strapi_uploads:/app/public/uploads
    depends_on:
      postgres:
        condition: service_healthy
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://localhost:1337/_health"]
      interval: 30s
      timeout: 10s
      retries: 5
      start_period: 60s
    networks:
      - journal-numerique-net

  # ── Front Abonnement (Next.js) ───────────────────────────────────────────
  nextjs:
    image: ghcr.io/theophile67446/next-abonnement-numerique:latest
    container_name: ct-nextjs-1
    restart: always
    environment:
      NODE_ENV: production
      PORT: 3000
      # NEXT_PUBLIC_STRAPI_URL est bakée dans l'image au build
      STRAPI_API_TOKEN: ${STRAPI_API_TOKEN}
    networks:
      - journal-numerique-net

  # ── PostgreSQL (BDD abonnement) ──────────────────────────────────────────
  postgres:
    image: postgres:16-alpine
    container_name: ct-postgres-1
    restart: always
    environment:
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
      POSTGRES_DB: ${POSTGRES_DB}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER} -d ${POSTGRES_DB}"]
      interval: 10s
      timeout: 5s
      retries: 10
      start_period: 20s
    networks:
      - journal-numerique-net

# ── Volumes persistants ──────────────────────────────────────────────────────
volumes:
  mysql_data:
    name: ct_mysql_data
  strapi_journal_numerique_uploads:
    name: ct_strapi_journal_numerique_uploads
  postgres_data:
    name: ct_postgres_data
  strapi_uploads:
    name: ct_strapi_uploads

# ── Réseau interne ───────────────────────────────────────────────────────────
networks:
  journal-numerique-net:
    driver: bridge
    name: journal-numerique-net
```

---

## 5. nginx.conf — Configuration reverse proxy

Ce fichier vit à `/opt/ct/nginx.conf`. Voici le template de référence :

```nginx
events {
    worker_connections 1024;
}

http {
    # ── Timeouts et tailles ────────────────────────────────────────────────
    client_max_body_size 100M;
    proxy_connect_timeout 60s;
    proxy_send_timeout    60s;
    proxy_read_timeout    120s;

    # ── Résolution DNS dynamique (critique pour Docker) ───────────────────
    # Sans resolver, Nginx résout les noms au démarrage uniquement.
    # Avec resolver, il re-résout régulièrement → supporte les IPs qui changent.
    resolver 127.0.0.11 valid=30s;

    # ── Headers de sécurité communs ────────────────────────────────────────
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    # ── Redirection HTTP → HTTPS ───────────────────────────────────────────
    server {
        listen 80;
        server_name srv1603650.hstgr.cloud;
        return 301 https://$host$request_uri;
    }

    # ── Front Abonnement — :443 ───────────────────────────────────────────
    server {
        listen 443 ssl;
        server_name srv1603650.hstgr.cloud;

        ssl_certificate     /etc/letsencrypt/live/srv1603650.hstgr.cloud/fullchain.pem;
        ssl_certificate_key /etc/letsencrypt/live/srv1603650.hstgr.cloud/privkey.pem;
        ssl_protocols       TLSv1.2 TLSv1.3;
        ssl_ciphers         HIGH:!aNULL:!MD5;

        location / {
            set $upstream nextjs:3000;
            proxy_pass http://$upstream;
            proxy_set_header Host              $host;
            proxy_set_header X-Real-IP         $remote_addr;
            proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }
    }

    # ── next-journal-numerique Éditorial — :444 ─────────────────────────────────────────
    server {
        listen 444 ssl;
        server_name srv1603650.hstgr.cloud;

        ssl_certificate     /etc/letsencrypt/live/srv1603650.hstgr.cloud/fullchain.pem;
        ssl_certificate_key /etc/letsencrypt/live/srv1603650.hstgr.cloud/privkey.pem;
        ssl_protocols       TLSv1.2 TLSv1.3;
        ssl_ciphers         HIGH:!aNULL:!MD5;

        location / {
            set $upstream next-journal-numerique:3000;
            proxy_pass http://$upstream;
            proxy_set_header Host              $host;
            proxy_set_header X-Real-IP         $remote_addr;
            proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }
    }

    # ── strapi-abonnement-numerique (Strapi API + Admin) — :1337 ──────────────────────
    server {
        listen 1337 ssl;
        server_name srv1603650.hstgr.cloud;

        ssl_certificate     /etc/letsencrypt/live/srv1603650.hstgr.cloud/fullchain.pem;
        ssl_certificate_key /etc/letsencrypt/live/srv1603650.hstgr.cloud/privkey.pem;
        ssl_protocols       TLSv1.2 TLSv1.3;
        ssl_ciphers         HIGH:!aNULL:!MD5;

        location / {
            set $upstream strapi:1337;
            proxy_pass http://$upstream;
            proxy_set_header Host              $host;
            proxy_set_header X-Real-IP         $remote_addr;
            proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
            # Nécessaire pour les uploads Strapi (fichiers volumineux)
            client_max_body_size 100M;
        }
    }

    # ── strapi-journal-numerique (Strapi API + Admin) — :1338 ─────────────────────────────
    server {
        listen 1338 ssl;
        server_name srv1603650.hstgr.cloud;

        ssl_certificate     /etc/letsencrypt/live/srv1603650.hstgr.cloud/fullchain.pem;
        ssl_certificate_key /etc/letsencrypt/live/srv1603650.hstgr.cloud/privkey.pem;
        ssl_protocols       TLSv1.2 TLSv1.3;
        ssl_ciphers         HIGH:!aNULL:!MD5;

        location / {
            set $upstream strapi-journal-numerique:1337;
            proxy_pass http://$upstream;
            proxy_set_header Host              $host;
            proxy_set_header X-Real-IP         $remote_addr;
            proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
            client_max_body_size 100M;
        }
    }
}
```

> **Pourquoi `set $upstream` au lieu de `proxy_pass` direct ?**  
> Avec `proxy_pass http://next-abonnement-numerique:3000`, Nginx résout le nom DNS **une seule fois** au démarrage.  
> Après un `docker compose up --no-deps next-journal-numerique`, le container reçoit une nouvelle IP.  
> Nginx pointe alors vers l'ancienne IP → **502 Bad Gateway**.  
> La syntaxe `set $upstream <nom>:port; proxy_pass http://$upstream;` force Nginx à utiliser le resolver dynamique (127.0.0.11 = DNS interne Docker) à chaque requête.

---

## 6. Variables d'environnement — Référence complète

**Fichier** : `/opt/ct/.env` (sur le VPS uniquement, ne pas committer)

```env
# ════════════════════════════════════════════════════════════════════════════
# MySQL — strapi-journal-numerique (strapi-journal-numerique)
# ════════════════════════════════════════════════════════════════════════════
MYSQL_ROOT_PASSWORD=<mot_de_passe_root_fort>
MYSQL_DATABASE=strapi_ct
MYSQL_USER=strapi_ct_user
MYSQL_PASSWORD=<mot_de_passe_user_fort>

# ════════════════════════════════════════════════════════════════════════════
# PostgreSQL — Abonnement (strapi)
# ════════════════════════════════════════════════════════════════════════════
POSTGRES_USER=strapi_ab_user
POSTGRES_PASSWORD=<mot_de_passe_fort>
POSTGRES_DB=strapi_abonnement

# ════════════════════════════════════════════════════════════════════════════
# Strapi strapi-journal-numerique — Secrets cryptographiques
# Générer : node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
# ════════════════════════════════════════════════════════════════════════════
STRAPI_JOURNAL_NUMERIQUE_APP_KEYS=<32b_base64>,<32b_base64>,<32b_base64>,<32b_base64>
STRAPI_JOURNAL_NUMERIQUE_API_TOKEN_SALT=<32b_base64>
STRAPI_JOURNAL_NUMERIQUE_ADMIN_JWT_SECRET=<32b_base64>
STRAPI_JOURNAL_NUMERIQUE_TRANSFER_TOKEN_SALT=<32b_base64>
STRAPI_JOURNAL_NUMERIQUE_JWT_SECRET=<32b_base64>
# Token généré dans l'admin Strapi après première connexion :
# Settings → API Tokens → Create → Type: Full Access → Copier le token
STRAPI_JOURNAL_NUMERIQUE_API_TOKEN=<token_api_strapi_ct>

# ════════════════════════════════════════════════════════════════════════════
# Strapi strapi-abonnement-numerique — Secrets cryptographiques
# ════════════════════════════════════════════════════════════════════════════
STRAPI_APP_KEYS=<32b_base64>,<32b_base64>,<32b_base64>,<32b_base64>
STRAPI_API_TOKEN_SALT=<32b_base64>
STRAPI_ADMIN_JWT_SECRET=<32b_base64>
STRAPI_TRANSFER_TOKEN_SALT=<32b_base64>
STRAPI_JWT_SECRET=<32b_base64>
STRAPI_API_TOKEN=<token_api_strapi_abonnement>
STRAPI_RUN_MODE=start

# URL publique du frontend abonnement (utilisée pour les liens dans les emails)
FRONTEND_URL=https://srv1603650.hstgr.cloud

# ════════════════════════════════════════════════════════════════════════════
# SMTP — Emails transactionnels (abonnement)
# ════════════════════════════════════════════════════════════════════════════
SMTP_EMAIL=noreply@cameroun-tribune.cm
SMTP_PASSWORD=<mot_de_passe_smtp>

# ════════════════════════════════════════════════════════════════════════════
# Cloudflare R2 — Stockage médias (strapi-abonnement-numerique)
# ════════════════════════════════════════════════════════════════════════════
R2_ACCESS_KEY_ID=<cle_acces_r2>
R2_SECRET_ACCESS_KEY=<secret_r2>
R2_BUCKET=sopecam
R2_ENDPOINT=https://<account_id>.r2.cloudflarestorage.com
R2_PUBLIC_URL=https://pub-<hash>.r2.dev
```

### 6.1 Génération des clés Strapi

```bash
# Générer une clé aléatoire (répéter pour chaque secret)
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"

# Générer les 4 APP_KEYS d'un coup
node -e "
  const crypto = require('crypto');
  const keys = Array.from({length:4}, () => crypto.randomBytes(32).toString('base64'));
  console.log(keys.join(','));
"
```

### 6.2 Sécurisation du fichier .env

```bash
# Restreindre les droits de lecture (root uniquement)
chmod 600 /opt/ct/.env
chown root:root /opt/ct/.env
```

---

## 7. Réseau Docker et topologie

Tous les services partagent un réseau bridge interne `journal-numerique-net`. Seul Nginx expose des ports vers l'extérieur. Les bases de données ne sont **pas** accessibles depuis l'hôte.

```
Hôte VPS
├── :80   → ct-nginx-1
├── :443  → ct-nginx-1
├── :444  → ct-nginx-1
├── :1337 → ct-nginx-1
└── :1338 → ct-nginx-1

journal-numerique-net (bridge Docker interne)
├── ct-nginx-1        → proxy vers ct-nextjs-1:3000, ct-next-journal-numerique-1:3000
│                     → proxy vers ct-strapi-1:1337, ct-strapi-journal-numerique-1:1337
├── ct-nextjs-1       (stateless, aucune connexion BDD directe)
├── ct-next-journal-numerique-1    (stateless, aucune connexion BDD directe)
├── ct-strapi-journal-numerique-1    → ct-mysql-1:3306
├── ct-strapi-1       → ct-postgres-1:5432
├── ct-mysql-1        (non exposé à l'hôte)
└── ct-postgres-1     (non exposé à l'hôte)
```

---

## 8. Volumes persistants

| Volume Docker | Chemin dans le container | Contenu | Service |
|---|---|---|---|
| `ct_mysql_data` | `/var/lib/mysql` | Données MySQL — articles, rubriques, auteurs, etc. | `mysql` |
| `ct_strapi_journal_numerique_uploads` | `/app/public/uploads` | Médias uploadés dans le CMS éditorial (images articles) | `strapi-journal-numerique` |
| `ct_postgres_data` | `/var/lib/postgresql/data` | Données PostgreSQL — abonnés, paiements, éditions, etc. | `postgres` |
| `ct_strapi_uploads` | `/app/public/uploads` | Médias uploadés dans le CMS abonnement (si stockage local activé) | `strapi` |

> **Note strapi-abonnement-numerique** : les médias sont stockés sur **Cloudflare R2** (config `R2_*`). Le volume `ct_strapi_uploads` n'est donc utilisé qu'en fallback local (si R2 non configuré).

### 8.1 Inspecter les volumes

```bash
# Lister les volumes
docker volume ls | grep ct_

# Taille d'un volume
docker run --rm -v ct_mysql_data:/data alpine du -sh /data
docker run --rm -v ct_strapi_journal_numerique_uploads:/data alpine du -sh /data
```

---

## 9. Déploiement initial (première fois)

### 9.1 Prérequis VPS

```bash
# Versions minimales requises
docker --version         # >= 24.0
docker compose version   # >= 2.20
git --version            # >= 2.x

# Installer Docker si absent (Ubuntu/Debian)
curl -fsSL https://get.docker.com | sh
systemctl enable --now docker
```

### 9.2 Structure des répertoires

```bash
mkdir -p /opt/ct/backup
mkdir -p /tmp/strapi-journal-numerique /tmp/next-journal-numerique /tmp/strapi-abonnement-numerique /tmp/next-abonnement-numerique
```

### 9.3 Déposer les fichiers de config sur le VPS

```bash
# Depuis votre machine locale
scp docker-compose.yml root@srv1603650.hstgr.cloud:/opt/ct/docker-compose.yml
scp nginx.conf         root@srv1603650.hstgr.cloud:/opt/ct/nginx.conf

# Créer et sécuriser le .env sur le VPS
ssh root@srv1603650.hstgr.cloud
nano /opt/ct/.env        # coller le contenu de la section 6
chmod 600 /opt/ct/.env
```

### 9.4 Cloner les repos sources

```bash
# Repos publics
git clone https://github.com/theophile67446/strapi-journal-numerique.git /tmp/strapi-journal-numerique
git clone https://github.com/theophile67446/next-journal-numerique.git /tmp/next-journal-numerique

# Repos privés (PAT requis — scope: repo)
git config --global credential.helper store
git clone https://theophile67446:<GH_TOKEN>@github.com/theophile67446/strapi-abonnement-numerique.git /tmp/strapi-abonnement-numerique
git clone https://theophile67446:<GH_TOKEN>@github.com/theophile67446/next-abonnement-numerique.git /tmp/next-abonnement-numerique
```

### 9.5 Certificat SSL Let's Encrypt

```bash
apt install -y certbot

# Générer le certificat (port 80 doit être libre)
certbot certonly --standalone \
  -d srv1603650.hstgr.cloud \
  --email admin@cameroun-tribune.cm \
  --agree-tos --non-interactive

# Vérifier
ls /etc/letsencrypt/live/srv1603650.hstgr.cloud/
# → cert.pem  chain.pem  fullchain.pem  privkey.pem
```

### 9.6 Builder les images Docker

```bash
# 1. strapi-journal-numerique
cd /tmp/strapi-journal-numerique
docker build -t ghcr.io/theophile67446/strapi-journal-numerique:latest .

# 2. next-journal-numerique (NEXT_PUBLIC_STRAPI_URL bakée dans l'image)
cd /tmp/next-journal-numerique
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  -t ghcr.io/theophile67446/next-journal-numerique:latest .

# 3. strapi-abonnement-numerique
cd /tmp/strapi-abonnement-numerique
docker build -t ghcr.io/theophile67446/strapi-abonnement-numerique:latest .

# 4. abonnement
cd /tmp/next-abonnement-numerique
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1337 \
  -t ghcr.io/theophile67446/next-abonnement-numerique:latest .
```

### 9.7 Démarrer la plateforme

```bash
cd /opt/ct
docker compose up -d

# Attendre ~60s que Strapi et les BDD soient prêts
docker compose ps
# → Tous "running" ou "healthy"
```

### 9.8 Première configuration Strapi

```bash
# 1. Créer les comptes admin
# strapi-journal-numerique : https://srv1603650.hstgr.cloud:1338/admin
# strapi-abonnement-numerique : https://srv1603650.hstgr.cloud:1337/admin

# 2. Générer les tokens API dans chaque admin :
#    Settings → API Tokens → Create → Type: Full Access → copier

# 3. Mettre à jour le .env avec les tokens
nano /opt/ct/.env
# STRAPI_JOURNAL_NUMERIQUE_API_TOKEN=<token_strapi-journal-numerique>
# STRAPI_API_TOKEN=<token_strapi-abonnement-numerique>

# 4. Redémarrer les services front (qui lisent les tokens via env)
cd /opt/ct
docker compose up -d --no-deps next-journal-numerique nextjs
docker compose restart nginx
```

### 9.9 Seed des données initiales (strapi-journal-numerique)

```bash
# Injecter les données éditoriales de base (rubriques, auteurs, articles)
docker exec -it ct-strapi-journal-numerique-1 npm run seed:ct

# Vérifier (80 articles attendus)
docker exec -it ct-strapi-journal-numerique-1 \
  node -e "console.log('Seed OK')"
```

---

## 10. Mises à jour (déploiements continus)

### 10.1 Procédure générale

Chaque mise à jour suit le même schéma :

```
git pull → docker build → docker compose up --no-deps → docker compose restart nginx → docker image prune
```

> `--no-deps` : redémarre uniquement le service cible, pas ses dépendances (BDD, nginx).  
> `restart nginx` : obligatoire pour forcer la re-résolution DNS des nouvelles IPs Docker.

### 10.2 Mettre à jour strapi-journal-numerique uniquement

```bash
cd /tmp/strapi-journal-numerique && git pull
docker build -t ghcr.io/theophile67446/strapi-journal-numerique:latest .
cd /opt/ct
docker compose up -d --no-deps strapi-journal-numerique
docker compose restart nginx
docker image prune -f
```

### 10.3 Mettre à jour next-journal-numerique uniquement

```bash
cd /tmp/next-journal-numerique && git pull
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  -t ghcr.io/theophile67446/next-journal-numerique:latest .
cd /opt/ct
docker compose up -d --no-deps next-journal-numerique
docker compose restart nginx
docker image prune -f
```

### 10.4 Mettre à jour strapi-abonnement-numerique uniquement

```bash
cd /tmp/strapi-abonnement-numerique && git pull
docker build -t ghcr.io/theophile67446/strapi-abonnement-numerique:latest .
cd /opt/ct
docker compose up -d --no-deps strapi
docker compose restart nginx
docker image prune -f
```

### 10.5 Mettre à jour le front abonnement uniquement

```bash
cd /tmp/next-abonnement-numerique && git pull
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1337 \
  -t ghcr.io/theophile67446/next-abonnement-numerique:latest .
cd /opt/ct
docker compose up -d --no-deps nextjs
docker compose restart nginx
docker image prune -f
```

### 10.6 Mettre à jour toute la plateforme

```bash
# ── 1. Pull + build tous les repos ────────────────────────────────────────
cd /tmp/strapi-journal-numerique && git pull
docker build -t ghcr.io/theophile67446/strapi-journal-numerique:latest .

cd /tmp/next-journal-numerique && git pull
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  -t ghcr.io/theophile67446/next-journal-numerique:latest .

cd /tmp/strapi-abonnement-numerique && git pull
docker build -t ghcr.io/theophile67446/strapi-abonnement-numerique:latest .

cd /tmp/next-abonnement-numerique && git pull
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1337 \
  -t ghcr.io/theophile67446/next-abonnement-numerique:latest .

# ── 2. Redémarrer les services (BDD non touchées) ─────────────────────────
cd /opt/ct
docker compose up -d --no-deps strapi-journal-numerique next-journal-numerique strapi nextjs

# ── 3. Recharger nginx (re-résolution IPs Docker) ─────────────────────────
docker compose restart nginx

# ── 4. Nettoyage des anciennes images ─────────────────────────────────────
docker image prune -f
```

---

## 11. Rollback

### 11.1 Rollback via tag Docker (instantané)

```bash
# Identifier les images disponibles
docker images ghcr.io/theophile67446/next-journal-numerique

# Retagger une ancienne image comme latest
docker tag ghcr.io/theophile67446/next-journal-numerique:<ANCIEN_TAG> \
           ghcr.io/theophile67446/next-journal-numerique:latest

# Redémarrer le service
cd /opt/ct
docker compose up -d --no-deps next-journal-numerique
docker compose restart nginx
```

### 11.2 Rollback via Git

```bash
cd /tmp/next-journal-numerique
git log --oneline -10

# Revenir à un commit précédent
git checkout <COMMIT_HASH>

# Rebuilder et redéployer
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  -t ghcr.io/theophile67446/next-journal-numerique:latest .
cd /opt/ct && docker compose up -d --no-deps next-journal-numerique
docker compose restart nginx

# Revenir sur main après correction
cd /tmp/next-journal-numerique && git checkout main
```

### 11.3 Rollback base de données MySQL

```bash
# Restaurer depuis un backup
docker exec -i ct-mysql-1 mysql \
  -u strapi_ct_user -p<MYSQL_PASSWORD> strapi_ct \
  < /opt/ct/backup/mysql_ct_<DATE>.sql
```

### 11.4 Rollback base de données PostgreSQL

```bash
docker exec -i ct-postgres-1 psql \
  -U strapi_ab_user strapi_abonnement \
  < /opt/ct/backup/postgres_abonnement_<DATE>.sql
```

---

## 12. SSL — Let's Encrypt

### 12.1 Renouvellement automatique via cron

```bash
crontab -e

# Renouvellement quotidien à 3h00
0 3 * * * certbot renew --quiet && \
          docker compose -f /opt/ct/docker-compose.yml restart nginx >> \
          /var/log/certbot_renew.log 2>&1
```

### 12.2 Renouvellement manuel

```bash
# Arrêter nginx pour libérer le port 80
cd /opt/ct && docker compose stop nginx

certbot renew

docker compose start nginx
```

### 12.3 Vérification de l'expiration

```bash
certbot certificates
# Affiche : Expiry Date: YYYY-MM-DD (VALID: XX days)

# Vérification SSL en ligne de commande
openssl s_client -connect srv1603650.hstgr.cloud:443 -showcerts 2>/dev/null | \
  openssl x509 -noout -dates
```

---

## 13. Sauvegardes

### 13.1 Script de sauvegarde MySQL (strapi-journal-numerique)

**Fichier** : `/opt/ct/backup/backup_mysql.sh`

```bash
#!/bin/bash
set -e

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR=/opt/ct/backup

mkdir -p $BACKUP_DIR

# Dump avec transaction cohérente (ne bloque pas les lectures)
docker exec ct-mysql-1 mysqldump \
  -u root -p${MYSQL_ROOT_PASSWORD} \
  --single-transaction \
  --routines \
  --triggers \
  strapi_ct > $BACKUP_DIR/mysql_ct_$DATE.sql

# Compresser
gzip $BACKUP_DIR/mysql_ct_$DATE.sql

# Supprimer les backups de plus de 30 jours
find $BACKUP_DIR -name "mysql_ct_*.sql.gz" -mtime +30 -delete

echo "[$(date)] Backup MySQL CT OK : mysql_ct_$DATE.sql.gz"
```

### 13.2 Script de sauvegarde PostgreSQL (abonnement)

**Fichier** : `/opt/ct/backup/backup_postgres.sh`

```bash
#!/bin/bash
set -e

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR=/opt/ct/backup

mkdir -p $BACKUP_DIR

docker exec ct-postgres-1 pg_dump \
  -U strapi_ab_user \
  -F c \
  strapi_abonnement > $BACKUP_DIR/postgres_abonnement_$DATE.dump

# Format custom pg_dump (plus efficace que SQL brut)
gzip $BACKUP_DIR/postgres_abonnement_$DATE.dump 2>/dev/null || true

find $BACKUP_DIR -name "postgres_abonnement_*.dump*" -mtime +30 -delete

echo "[$(date)] Backup PostgreSQL abonnement OK : postgres_abonnement_$DATE.dump"
```

### 13.3 Sauvegarde des volumes médias

```bash
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR=/opt/ct/backup

# Médias strapi-journal-numerique (images articles)
docker run --rm \
  -v ct_strapi_journal_numerique_uploads:/data \
  -v $BACKUP_DIR:/backup \
  alpine tar czf /backup/uploads_ct_$DATE.tar.gz /data

# Médias strapi-abonnement-numerique (si stockage local)
docker run --rm \
  -v ct_strapi_uploads:/data \
  -v $BACKUP_DIR:/backup \
  alpine tar czf /backup/uploads_ab_$DATE.tar.gz /data

echo "[$(date)] Backup volumes médias OK"
```

### 13.4 Automatisation cron

```bash
chmod +x /opt/ct/backup/backup_mysql.sh
chmod +x /opt/ct/backup/backup_postgres.sh

crontab -e

# MySQL — chaque jour à 02h00
0 2 * * * /opt/ct/backup/backup_mysql.sh >> /var/log/backup_ct.log 2>&1

# PostgreSQL — chaque jour à 02h30
30 2 * * * /opt/ct/backup/backup_postgres.sh >> /var/log/backup_ct.log 2>&1

# Médias — chaque dimanche à 03h00
0 3 * * 0 /opt/ct/backup/backup_media.sh >> /var/log/backup_ct.log 2>&1
```

---

## 14. Monitoring et dépannage

### 14.1 État de la plateforme

```bash
# Vue d'ensemble de tous les services
docker compose -f /opt/ct/docker-compose.yml ps

# Ressources en temps réel (CPU, mémoire, réseau)
docker stats

# Snapshot instantané des ressources
docker stats --no-stream
```

### 14.2 Logs des services

```bash
# Logs en continu (Ctrl+C pour arrêter)
docker compose -f /opt/ct/docker-compose.yml logs -f <service>

# 50 dernières lignes
docker compose -f /opt/ct/docker-compose.yml logs --tail=50 strapi-journal-numerique
docker compose -f /opt/ct/docker-compose.yml logs --tail=50 next-journal-numerique
docker compose -f /opt/ct/docker-compose.yml logs --tail=50 strapi
docker compose -f /opt/ct/docker-compose.yml logs --tail=50 nextjs
docker compose -f /opt/ct/docker-compose.yml logs --tail=50 nginx

# Chercher des erreurs HTTP 5xx dans nginx
docker logs ct-nginx-1 2>&1 | grep " 5[0-9][0-9] " | tail -30

# Chercher des erreurs Strapi
docker logs ct-strapi-journal-numerique-1 2>&1 | grep -i "error\|fatal" | tail -30
```

### 14.3 Tests HTTP de santé

```bash
# next-journal-numerique éditorial
curl -sk -o /dev/null -w "%{http_code}" https://srv1603650.hstgr.cloud:444
# → 200

# API strapi-journal-numerique
curl -sk https://srv1603650.hstgr.cloud:1338/api/articles?pagination[limit]=1 | python3 -m json.tool | head -10

# Front abonnement
curl -sk -o /dev/null -w "%{http_code}" https://srv1603650.hstgr.cloud:443
# → 200

# API strapi-abonnement-numerique
curl -sk -o /dev/null -w "%{http_code}" https://srv1603650.hstgr.cloud:1337/api
# → 200 ou 401
```

### 14.4 Problèmes fréquents et solutions

#### Erreur 502 Bad Gateway

```
Cause : Nginx garde l'ancienne IP Docker d'un container recréé.
Solution :
  docker compose restart nginx
```

#### Container redémarre en boucle

```bash
# Identifier le service
docker compose ps

# Lire les logs d'erreur
docker compose logs --tail=100 <service>

# Causes fréquentes :
# - Variable d'environnement manquante dans .env
# - BDD pas encore prête (strapi-journal-numerique attend mysql "healthy")
# - Port déjà utilisé sur l'hôte : ss -tlnp | grep <port>
```

#### Strapi refuse de démarrer (BDD not ready)

```bash
# Vérifier l'état de MySQL
docker compose ps mysql
# → doit afficher "healthy"

# Si MySQL démarre lentement
docker compose restart strapi-journal-numerique
```

#### Certificat SSL expiré

```bash
certbot certificates
cd /opt/ct && docker compose stop nginx
certbot renew
docker compose start nginx
```

#### Espace disque plein

```bash
# Identifier les gros consommateurs
df -h /
du -sh /var/lib/docker/volumes/*
du -sh /opt/ct/backup/*

# Nettoyer les images Docker inutilisées
docker image prune -a -f

# Nettoyer les anciens backups (garder les 7 derniers)
ls -t /opt/ct/backup/mysql_ct_*.sql.gz | tail -n +8 | xargs rm -f
```

#### Accès perdu à l'admin Strapi

```bash
# Réinitialiser le mot de passe admin strapi-journal-numerique
docker exec -it ct-strapi-journal-numerique-1 \
  npx strapi admin:reset-user-password \
  --email=admin@cameroun-tribune.cm \
  --password=NouveauMotDePasse123!

# Réinitialiser le mot de passe admin strapi-abonnement-numerique
docker exec -it ct-strapi-1 \
  npx strapi admin:reset-user-password \
  --email=admin@cameroun-tribune.cm \
  --password=NouveauMotDePasse123!
```

### 14.5 Espace disque — Seuils d'alerte

| Métrique | Seuil WARNING | Seuil CRITIQUE | Action |
|---|---|---|---|
| Disque `/` | 70% | 85% | Nettoyer images Docker, vieux backups |
| Volume `mysql_data` | 5 GB | 10 GB | Archiver ou purger vieilles données |
| Volume `strapi_journal_numerique_uploads` | 10 GB | 20 GB | Transférer vers R2 ou S3 |
| Mémoire RAM | 80% | 90% | Identifier container gourmand avec `docker stats` |

---

## 15. Référence rapide des commandes

```bash
# ── État et supervision ───────────────────────────────────────────────────
docker compose -f /opt/ct/docker-compose.yml ps                    # état services
docker stats --no-stream                                            # CPU/RAM instantané
df -h /                                                             # espace disque

# ── Logs ──────────────────────────────────────────────────────────────────
docker compose -f /opt/ct/docker-compose.yml logs -f strapi-journal-numerique     # logs Strapi CT
docker compose -f /opt/ct/docker-compose.yml logs -f nginx         # logs Nginx

# ── Gestion des services ──────────────────────────────────────────────────
docker compose -f /opt/ct/docker-compose.yml restart <service>     # redémarrer 1 service
docker compose -f /opt/ct/docker-compose.yml restart nginx         # OBLIGATOIRE après update
cd /opt/ct && docker compose down                                   # arrêter tout
cd /opt/ct && docker compose up -d                                  # démarrer tout

# ── Accès shell ───────────────────────────────────────────────────────────
docker exec -it ct-strapi-journal-numerique-1 sh                                  # shell strapi-journal-numerique
docker exec -it ct-strapi-1 sh                                     # shell back-abo
docker exec -it ct-mysql-1 mysql -u strapi_ct_user -p strapi_ct   # MySQL CLI
docker exec -it ct-postgres-1 psql -U strapi_ab_user strapi_abonnement # PG CLI

# ── Seed et maintenance strapi-journal-numerique ───────────────────────────────────────────
docker exec -it ct-strapi-journal-numerique-1 npm run seed:ct                     # seed données CT
docker exec -it ct-strapi-journal-numerique-1 npx strapi admin:reset-user-password # reset admin

# ── Nettoyage Docker ──────────────────────────────────────────────────────
docker image prune -f                                               # supprimer images inutilisées
docker system prune -f                                              # nettoyage complet (hors volumes)

# ── Sauvegardes manuelles ─────────────────────────────────────────────────
/opt/ct/backup/backup_mysql.sh                                     # backup MySQL maintenant
/opt/ct/backup/backup_postgres.sh                                  # backup PG maintenant
```

### 15.1 Noms de containers (référence)

| Container | Service Compose | Rôle |
|---|---|---|
| `ct-nginx-1` | `nginx` | Reverse proxy SSL |
| `ct-strapi-journal-numerique-1` | `strapi-journal-numerique` | API + Admin éditorial |
| `ct-next-journal-numerique-1` | `next-journal-numerique` | Front éditorial |
| `ct-mysql-1` | `mysql` | BDD strapi-journal-numerique |
| `ct-strapi-1` | `strapi` | API + Admin abonnement |
| `ct-nextjs-1` | `nextjs` | Front abonnement |
| `ct-postgres-1` | `postgres` | BDD abonnement |

### 15.2 Nomenclature des ports

| Port hôte | → Service interne | Description |
|---|---|---|
| `80` | nginx | Redirect HTTP → HTTPS |
| `443` | nextjs:3000 | Front abonnement (HTTPS) |
| `444` | next-journal-numerique:3000 | next-journal-numerique éditorial (HTTPS) |
| `1337` | strapi:1337 | strapi-abonnement-numerique — API + Admin |
| `1338` | strapi-journal-numerique:1337 | strapi-journal-numerique — API + Admin |

---

*Document technique de référence — Plateforme Numérique Cameroon Tribune — Mai 2026*  
*Référence : CT-DOC-DEPLOY-001*
