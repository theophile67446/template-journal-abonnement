# PLAN DE DÉPLOIEMENT
## Plateforme Numérique Cameroon Tribune (CT)

**Version** : 1.0  
**Date** : Mai 2026  
**Environnement cible** : VPS Hostinger `srv1603650.hstgr.cloud`  
**Répertoire de travail VPS** : `/opt/ct/`  

---

# PARTIE I — ARCHITECTURE DE L'INFRASTRUCTURE

## 1.1 Vue d'ensemble des services

```
INTERNET
    │ HTTPS
    ▼
┌─────────────────────────────────────────────┐
│           NGINX (Reverse Proxy + SSL)        │
│  :80  → redirect HTTPS                      │
│  :443 → nextjs:3000      (abonnement)        │
│  :444 → next-journal-numerique:3000   (next-journal-numerique)          │
│  :1337 → strapi:1337     (strapi-abonnement-numerique)   │
│  :1338 → strapi-journal-numerique:1337  (strapi-journal-numerique)           │
└──────────────────────────────────────────────┘
         │          │          │          │
    nextjs      next-journal-numerique   strapi    strapi-journal-numerique
  (abonnement)  (next-journal-numerique)  (abonnt)  (strapi-journal-numerique)
         │                     │          │
    postgres              postgres     mysql
  (abonnement)            (abonnt)   (strapi-journal-numerique)
```

## 1.2 Services Docker Compose

| Service | Image | Port interne | Rôle |
|---|---|---|---|
| `nginx` | `nginx:alpine` | 80, 443, 444, 1337, 1338 | Reverse proxy + SSL |
| `next-journal-numerique` | `ghcr.io/theophile67446/next-journal-numerique:latest` | 3000 | Front-end éditorial CT |
| `strapi-journal-numerique` | `ghcr.io/theophile67446/strapi-journal-numerique:latest` | 1337 | CMS éditorial CT |
| `mysql` | `mysql:8.0` | 3306 | Base de données strapi-journal-numerique |
| `nextjs` | `ghcr.io/theophile67446/next-abonnement-numerique:latest` | 3000 | Front-end abonnement |
| `strapi` | `ghcr.io/theophile67446/strapi-abonnement-numerique:latest` | 1337 | CMS abonnement |
| `postgres` | `postgres:16-alpine` | 5432 | Base de données abonnement |

## 1.3 URLs de production

| Service | URL publique |
|---|---|
| next-journal-numerique (éditorial) | `https://srv1603650.hstgr.cloud:444` |
| strapi-journal-numerique — Admin Strapi | `https://srv1603650.hstgr.cloud:1338/admin` |
| strapi-journal-numerique — API REST | `https://srv1603650.hstgr.cloud:1338/api` |
| Abonnement (front) | `https://srv1603650.hstgr.cloud:443` |
| Abonnement — Admin Strapi | `https://srv1603650.hstgr.cloud:1337/admin` |
| Abonnement — API REST | `https://srv1603650.hstgr.cloud:1337/api` |

## 1.4 Volumes persistants

| Volume Docker | Contenu | Service |
|---|---|---|
| `mysql_data` | Tables et données MySQL strapi-journal-numerique | `mysql` |
| `strapi_journal_numerique_uploads` | Médias uploadés dans strapi-journal-numerique | `strapi-journal-numerique` |
| `postgres_data` | Tables et données PostgreSQL abonnement | `postgres` |
| `strapi_uploads` | Médias uploadés dans strapi-abonnement-numerique | `strapi` |

## 1.5 Repos sources sur le VPS

| Répertoire VPS | Repo GitHub | Branche |
|---|---|---|
| `/tmp/strapi-journal-numerique` | `theophile67446/strapi-journal-numerique` | `main` |
| `/tmp/next-journal-numerique` | `theophile67446/next-journal-numerique` | `main` |
| `/tmp/strapi-abonnement-numerique` | `theophile67446/strapi-abonnement-numerique` *(privé)* | `main` |
| `/tmp/next-abonnement-numerique` | `theophile67446/next-abonnement-numerique` *(privé)* | `main` |

---

# PARTIE II — PRÉREQUIS

## 2.1 Outils requis sur le VPS

```bash
# Vérifier la présence des outils
docker --version          # ≥ 24.0
docker compose version    # ≥ 2.20
git --version             # ≥ 2.x
certbot --version         # pour Let's Encrypt
```

## 2.2 Accès requis

- **SSH** au VPS en tant que `root` ou utilisateur `sudo`
- **Token GitHub** (PAT) pour les repos privés (strapi-abonnement-numerique, abonnement)
- **Accès Cloudflare R2** (clés R2_ACCESS_KEY_ID / R2_SECRET_ACCESS_KEY) pour les médias abonnement

## 2.3 Fichiers présents sur le VPS (non versionnés)

Ces fichiers vivent uniquement sur le VPS et ne sont **pas** dans les repos Git :

```
/opt/ct/
├── docker-compose.yml      # Orchestration de tous les services
├── nginx.conf              # Configuration Nginx (reverse proxy)
└── .env                    # Variables d'environnement (secrets)
```

---

# PARTIE III — VARIABLES D'ENVIRONNEMENT

## 3.1 Fichier `/opt/ct/.env` — template complet

```env
# ── MySQL (strapi-journal-numerique) ──────────────────────────────────────────────────────────
MYSQL_ROOT_PASSWORD=CHANGER_MOI
MYSQL_DATABASE=strapi_ct
MYSQL_USER=strapi_ct_user
MYSQL_PASSWORD=CHANGER_MOI

# ── PostgreSQL (abonnement) ──────────────────────────────────────────────────
POSTGRES_USER=strapi_ab_user
POSTGRES_PASSWORD=CHANGER_MOI
POSTGRES_DB=strapi_abonnement

# ── Strapi strapi-journal-numerique ───────────────────────────────────────────────────────────
STRAPI_JOURNAL_NUMERIQUE_APP_KEYS=cle1,cle2,cle3,cle4
STRAPI_JOURNAL_NUMERIQUE_API_TOKEN_SALT=CHANGER_MOI_32_CHARS
STRAPI_JOURNAL_NUMERIQUE_ADMIN_JWT_SECRET=CHANGER_MOI_32_CHARS
STRAPI_JOURNAL_NUMERIQUE_TRANSFER_TOKEN_SALT=CHANGER_MOI_32_CHARS
STRAPI_JOURNAL_NUMERIQUE_JWT_SECRET=CHANGER_MOI_32_CHARS
STRAPI_JOURNAL_NUMERIQUE_API_TOKEN=TOKEN_GENERE_DANS_ADMIN_STRAPI

# ── Strapi strapi-abonnement-numerique ───────────────────────────────────────────────────
STRAPI_APP_KEYS=cle1,cle2,cle3,cle4
STRAPI_API_TOKEN_SALT=CHANGER_MOI_32_CHARS
STRAPI_ADMIN_JWT_SECRET=CHANGER_MOI_32_CHARS
STRAPI_TRANSFER_TOKEN_SALT=CHANGER_MOI_32_CHARS
STRAPI_JWT_SECRET=CHANGER_MOI_32_CHARS
STRAPI_API_TOKEN=TOKEN_GENERE_DANS_ADMIN_STRAPI
STRAPI_RUN_MODE=start
FRONTEND_URL=https://srv1603650.hstgr.cloud

# ── SMTP (emails transactionnels) ────────────────────────────────────────────
SMTP_EMAIL=noreply@cameroun-tribune.cm
SMTP_PASSWORD=MOT_DE_PASSE_SMTP

# ── Cloudflare R2 (médias strapi-abonnement-numerique) ───────────────────────────────────
R2_ACCESS_KEY_ID=VOTRE_CLE_R2
R2_SECRET_ACCESS_KEY=VOTRE_SECRET_R2
R2_BUCKET=sopecam
R2_ENDPOINT=https://ACCOUNT_ID.r2.cloudflarestorage.com
R2_PUBLIC_URL=https://pub-XXXX.r2.dev
```

> **Sécurité** : Ce fichier ne doit jamais être commité dans un repo Git.  
> Le sécuriser : `chmod 600 /opt/ct/.env`

## 3.2 Génération des clés Strapi

```bash
# Générer des clés aléatoires (exécuter pour chaque valeur CHANGER_MOI)
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

---

# PARTIE IV — DÉPLOIEMENT INITIAL (PREMIÈRE FOIS)

## 4.1 Connexion au VPS

```bash
ssh root@srv1603650.hstgr.cloud
```

## 4.2 Créer la structure de répertoires

```bash
mkdir -p /opt/ct
```

## 4.3 Déposer les fichiers de configuration

Copier depuis votre machine locale vers le VPS :

```bash
# Depuis votre machine locale
scp docker-compose.vps.yml root@srv1603650.hstgr.cloud:/opt/ct/docker-compose.yml
scp nginx.vps.conf root@srv1603650.hstgr.cloud:/opt/ct/nginx.conf
```

Créer et remplir le fichier `.env` sur le VPS :

```bash
nano /opt/ct/.env
# Coller le contenu du template section 3.1 avec les vraies valeurs
chmod 600 /opt/ct/.env
```

## 4.4 Cloner les repos sources

```bash
# Repos publics — clonage direct
git clone https://github.com/theophile67446/strapi-journal-numerique.git /tmp/strapi-journal-numerique
git clone https://github.com/theophile67446/next-journal-numerique.git /tmp/next-journal-numerique

# Repos privés — authentification PAT requise
git config --global credential.helper store
git clone https://theophile67446:GH_TOKEN@github.com/theophile67446/strapi-abonnement-numerique.git /tmp/strapi-abonnement-numerique
git clone https://theophile67446:GH_TOKEN@github.com/theophile67446/next-abonnement-numerique.git /tmp/next-abonnement-numerique
# Remplacer GH_TOKEN par votre Personal Access Token GitHub (scope : repo)
```

## 4.5 Installer Let's Encrypt (SSL)

```bash
# Installer certbot
apt install -y certbot

# Générer le certificat (port 80 doit être libre)
certbot certonly --standalone \
  -d srv1603650.hstgr.cloud \
  --email votre@email.com \
  --agree-tos --non-interactive

# Vérifier
ls /etc/letsencrypt/live/srv1603650.hstgr.cloud/
# → fullchain.pem  privkey.pem  cert.pem  chain.pem
```

## 4.6 Builder les images Docker

```bash
# strapi-journal-numerique (Strapi éditorial)
cd /tmp/strapi-journal-numerique
docker build -t ghcr.io/theophile67446/strapi-journal-numerique:latest .

# next-journal-numerique (Next.js éditorial) — NEXT_PUBLIC_STRAPI_URL baked au build
cd /tmp/next-journal-numerique
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  -t ghcr.io/theophile67446/next-journal-numerique:latest .

# strapi-abonnement-numerique (Strapi abonnement)
cd /tmp/strapi-abonnement-numerique
docker build -t ghcr.io/theophile67446/strapi-abonnement-numerique:latest .

# abonnement (Next.js abonnement)
cd /tmp/next-abonnement-numerique
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1337 \
  -t ghcr.io/theophile67446/next-abonnement-numerique:latest .
```

## 4.7 Démarrer tous les services

```bash
cd /opt/ct
docker compose up -d
```

## 4.8 Vérifier que tout est actif

```bash
docker compose ps
# Tous les services doivent afficher "running" ou "healthy"
```

## 4.9 Configurer les admins Strapi (première connexion)

```bash
# Accéder à l'admin strapi-journal-numerique
open https://srv1603650.hstgr.cloud:1338/admin
# → Créer le premier compte administrateur

# Accéder à l'admin strapi-abonnement-numerique
open https://srv1603650.hstgr.cloud:1337/admin
# → Créer le premier compte administrateur
```

## 4.10 Générer et configurer les tokens API

Après la première connexion à chaque Strapi admin :

```
Settings → API Tokens → + Create new API Token
  Nom : next-journal-numerique-token (ou abonnement-token)
  Type : Read-only
  Durée : Unlimited
→ Copier le token généré
```

Mettre à jour `/opt/ct/.env` avec les tokens :
```env
STRAPI_JOURNAL_NUMERIQUE_API_TOKEN=token_copie_depuis_admin_strapi-journal-numerique
STRAPI_API_TOKEN=token_copie_depuis_admin_strapi-abonnement-numerique
```

Redémarrer les services front :
```bash
cd /opt/ct
docker compose up -d --no-deps next-journal-numerique nextjs
```

## 4.11 Injecter les données initiales (seed)

```bash
# Seed strapi-journal-numerique (articles, rubriques, personnalités)
docker exec -it ct-strapi-journal-numerique-1 npm run seed:ct

# Seed données d'exemple (optionnel)
docker exec -it ct-strapi-journal-numerique-1 npm run seed:example
```

---

# PARTIE V — MISES À JOUR

## 5.1 Mettre à jour strapi-journal-numerique uniquement

```bash
cd /tmp/strapi-journal-numerique && git pull
docker build -t ghcr.io/theophile67446/strapi-journal-numerique:latest .
cd /opt/ct && docker compose up -d --no-deps strapi-journal-numerique
docker image prune -f
docker compose restart nginx
```

## 5.2 Mettre à jour next-journal-numerique uniquement

```bash
cd /tmp/next-journal-numerique && git pull
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  -t ghcr.io/theophile67446/next-journal-numerique:latest .
cd /opt/ct && docker compose up -d --no-deps next-journal-numerique
docker image prune -f
docker compose restart nginx
```

## 5.3 Mettre à jour strapi-abonnement-numerique uniquement

```bash
cd /tmp/strapi-abonnement-numerique && git pull
docker build -t ghcr.io/theophile67446/strapi-abonnement-numerique:latest .
cd /opt/ct && docker compose up -d --no-deps strapi
docker image prune -f
docker compose restart nginx
```

## 5.4 Mettre à jour abonnement (front) uniquement

```bash
cd /tmp/next-abonnement-numerique && git pull
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1337 \
  -t ghcr.io/theophile67446/next-abonnement-numerique:latest .
cd /opt/ct && docker compose up -d --no-deps nextjs
docker image prune -f
docker compose restart nginx
```

## 5.5 Mettre à jour toute la plateforme

```bash
# 1. Pull et build tous les repos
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

# 2. Redémarrer tous les services applicatifs
cd /opt/ct
docker compose up -d --no-deps strapi-journal-numerique next-journal-numerique strapi nextjs

# 3. OBLIGATOIRE : recharger Nginx pour re-résoudre les IPs Docker
docker compose restart nginx

# 4. Nettoyer les anciennes images
docker image prune -f
```

> **Pourquoi `docker compose restart nginx` est obligatoire ?**  
> Quand un container est recréé, il obtient une nouvelle IP interne Docker.  
> Nginx cache les IPs DNS au démarrage → sans restart, il envoie les requêtes  
> à l'ancienne IP → erreur **502 Bad Gateway**.

---

# PARTIE VI — ROLLBACK

## 6.1 Rollback rapide (retour au dernier état stable)

```bash
# Identifier la version précédente d'une image
docker images ghcr.io/theophile67446/next-journal-numerique

# En cas de plantage du next-journal-numerique, revenir à l'image précédente
# (si elle est encore dans le cache local)
docker tag ghcr.io/theophile67446/next-journal-numerique:<OLD_TAG> \
           ghcr.io/theophile67446/next-journal-numerique:latest
cd /opt/ct && docker compose up -d --no-deps next-journal-numerique
docker compose restart nginx
```

## 6.2 Rollback via Git

```bash
cd /tmp/next-journal-numerique

# Voir les commits disponibles
git log --oneline -10

# Revenir au commit précédent
git checkout <COMMIT_HASH>

# Rebuilder
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  -t ghcr.io/theophile67446/next-journal-numerique:latest .

cd /opt/ct && docker compose up -d --no-deps next-journal-numerique
docker compose restart nginx

# Remettre sur main après correction
cd /tmp/next-journal-numerique && git checkout main
```

## 6.3 Rollback base de données

```bash
# Restaurer un backup MySQL (voir section Sauvegardes)
docker exec -i ct-mysql-1 mysql \
  -u strapi_ct_user -p<PASSWORD> strapi_ct \
  < /backup/mysql_backup_YYYYMMDD.sql
```

---

# PARTIE VII — SSL — RENOUVELLEMENT LET'S ENCRYPT

## 7.1 Renouvellement automatique (recommandé)

```bash
# Configurer le renouvellement automatique via cron
crontab -e

# Ajouter cette ligne (renouvellement tous les jours à 3h00)
0 3 * * * certbot renew --quiet && docker compose -f /opt/ct/docker-compose.yml restart nginx
```

## 7.2 Renouvellement manuel

```bash
# Arrêter Nginx pour libérer le port 80
cd /opt/ct && docker compose stop nginx

# Renouveler
certbot renew

# Redémarrer Nginx
docker compose start nginx
```

## 7.3 Vérifier la date d'expiration

```bash
certbot certificates
# Affiche : "Expiry Date: YYYY-MM-DD"
```

---

# PARTIE VIII — SAUVEGARDES

## 8.1 Sauvegarde MySQL (strapi-journal-numerique)

```bash
#!/bin/bash
# /opt/ct/backup/backup_mysql.sh

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR=/opt/ct/backup

mkdir -p $BACKUP_DIR

docker exec ct-mysql-1 mysqldump \
  -u root -p${MYSQL_ROOT_PASSWORD} \
  --single-transaction \
  strapi_ct > $BACKUP_DIR/mysql_ct_$DATE.sql

# Compresser
gzip $BACKUP_DIR/mysql_ct_$DATE.sql

# Supprimer les sauvegardes de plus de 30 jours
find $BACKUP_DIR -name "mysql_ct_*.sql.gz" -mtime +30 -delete

echo "Backup MySQL CT terminé : mysql_ct_$DATE.sql.gz"
```

## 8.2 Sauvegarde PostgreSQL (abonnement)

```bash
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR=/opt/ct/backup

docker exec ct-postgres-1 pg_dump \
  -U strapi_ab_user strapi_abonnement \
  > $BACKUP_DIR/postgres_abonnement_$DATE.sql

gzip $BACKUP_DIR/postgres_abonnement_$DATE.sql
find $BACKUP_DIR -name "postgres_abonnement_*.sql.gz" -mtime +30 -delete
```

## 8.3 Sauvegarde des volumes médias

```bash
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR=/opt/ct/backup

# Médias strapi-journal-numerique
docker run --rm \
  -v strapi_journal_numerique_uploads:/data \
  -v $BACKUP_DIR:/backup \
  alpine tar czf /backup/uploads_ct_$DATE.tar.gz /data

# Médias abonnement (si stockage local et non R2)
docker run --rm \
  -v strapi_uploads:/data \
  -v $BACKUP_DIR:/backup \
  alpine tar czf /backup/uploads_ab_$DATE.tar.gz /data
```

## 8.4 Automatisation des sauvegardes

```bash
# Rendre les scripts exécutables
chmod +x /opt/ct/backup/backup_mysql.sh
chmod +x /opt/ct/backup/backup_postgres.sh

# Ajouter au cron (sauvegarde quotidienne à 2h00)
crontab -e

0 2 * * * /opt/ct/backup/backup_mysql.sh >> /var/log/backup_ct.log 2>&1
30 2 * * * /opt/ct/backup/backup_postgres.sh >> /var/log/backup_ct.log 2>&1
```

---

# PARTIE IX — VÉRIFICATIONS POST-DÉPLOIEMENT

## 9.1 Checklist de validation

Après chaque déploiement, vérifier systématiquement :

```bash
# 1. État des containers
docker compose -f /opt/ct/docker-compose.yml ps
# → Tous les services : "running" ou "healthy"

# 2. Logs récents (30 dernières lignes)
docker compose -f /opt/ct/docker-compose.yml logs --tail=30 strapi-journal-numerique
docker compose -f /opt/ct/docker-compose.yml logs --tail=30 next-journal-numerique
docker compose -f /opt/ct/docker-compose.yml logs --tail=30 strapi
docker compose -f /opt/ct/docker-compose.yml logs --tail=30 nextjs
docker compose -f /opt/ct/docker-compose.yml logs --tail=30 nginx

# 3. Test HTTP des URLs publiques
curl -sk https://srv1603650.hstgr.cloud:444 | head -5
curl -sk https://srv1603650.hstgr.cloud:1338/api/articles?pagination\[limit\]=1 | head -5
curl -sk https://srv1603650.hstgr.cloud:443 | head -5
curl -sk https://srv1603650.hstgr.cloud:1337/api | head -5
```

## 9.2 Tests fonctionnels minimaux

| Test | URL à vérifier | Résultat attendu |
|---|---|---|
| Page d'accueil CT | `:444` | HTTP 200, page HTML |
| API articles CT | `:1338/api/articles` | JSON avec tableau data |
| Admin Strapi CT | `:1338/admin` | Page de connexion |
| Page abonnement | `:443` | HTTP 200, page HTML |
| API abonnement | `:1337/api` | JSON avec info API |
| Admin abonnement | `:1337/admin` | Page de connexion |

## 9.3 Surveillance des erreurs dans les logs

```bash
# Chercher des erreurs dans les logs Strapi CT
docker logs ct-strapi-journal-numerique-1 2>&1 | grep -i "error\|fatal\|warn" | tail -20

# Chercher des erreurs Nginx (502, 503, 404)
docker logs ct-nginx-1 2>&1 | grep " 5[0-9][0-9] " | tail -20
```

---

# PARTIE X — MONITORING

## 10.1 Surveiller l'espace disque

```bash
# Espace disque VPS
df -h /

# Taille des volumes Docker
docker system df -v

# Taille des images
docker images --format "table {{.Repository}}\t{{.Tag}}\t{{.Size}}"
```

## 10.2 Surveiller la mémoire et le CPU

```bash
# Ressources en temps réel par container
docker stats

# Snapshot instantané
docker stats --no-stream
```

## 10.3 Nettoyage Docker périodique

```bash
# Supprimer images non utilisées
docker image prune -f

# Nettoyage complet (images, containers arrêtés, réseaux orphelins)
# ATTENTION : ne supprime pas les volumes
docker system prune -f
```

## 10.4 Uptime monitoring externe

Configurer un outil externe de monitoring (ex. UptimeRobot, BetterUptime) :

| URL à surveiller | Intervalle | Alerte si |
|---|---|---|
| `https://srv1603650.hstgr.cloud:444` | 5 min | Status ≠ 200 |
| `https://srv1603650.hstgr.cloud:1338/api` | 5 min | Status ≠ 200 |
| `https://srv1603650.hstgr.cloud:443` | 5 min | Status ≠ 200 |
| `https://srv1603650.hstgr.cloud:1337/api` | 5 min | Status ≠ 200 |

---

# PARTIE XI — DÉPANNAGE

## 11.1 Erreur 502 Bad Gateway

**Symptôme** : L'une ou plusieurs des URLs répond 502.

**Cause la plus fréquente** : Nginx a démarré avant le service applicatif ou garde une ancienne IP en cache.

```bash
# Solution systématique
cd /opt/ct && docker compose restart nginx

# Si persiste, vérifier que le service applicatif est bien démarré
docker compose ps
docker compose logs --tail=50 next-journal-numerique
```

## 11.2 Container qui redémarre en boucle

```bash
# Identifier le service concerné
docker compose ps

# Lire les logs d'erreur
docker compose logs --tail=100 <nom_service>

# Causes fréquentes :
# - Variable d'environnement manquante dans .env
# - Base de données pas encore prête (strapi-journal-numerique attend mysql healthy)
# - Port déjà utilisé sur l'hôte
```

## 11.3 Strapi refuse de démarrer (MySQL not ready)

```bash
# Vérifier l'état de MySQL
docker compose ps mysql
# Doit afficher "healthy"

# Si MySQL démarre lentement, forcer strapi-journal-numerique à redémarrer après mysql
docker compose restart strapi-journal-numerique
```

## 11.4 Certificat SSL expiré

```bash
# Vérifier la date d'expiration
certbot certificates

# Renouveler manuellement
cd /opt/ct && docker compose stop nginx
certbot renew
docker compose start nginx
```

## 11.5 Espace disque plein

```bash
# Identifier les gros consommateurs
du -sh /var/lib/docker/volumes/*
du -sh /opt/ct/backup/*

# Nettoyer les vieilles images Docker
docker image prune -a -f

# Nettoyer les anciens backups (garder 7 derniers)
ls -t /opt/ct/backup/mysql_ct_*.sql.gz | tail -n +8 | xargs rm -f
```

## 11.6 Accès perdu à l'admin Strapi

```bash
# Réinitialiser via la CLI Strapi
docker exec -it ct-strapi-journal-numerique-1 \
  npx strapi admin:reset-user-password \
  --email=admin@cameroun-tribune.cm \
  --password=NouveauMotDePasse123!
```

---

# ANNEXE A — COMMANDES DE RÉFÉRENCE RAPIDE

```bash
# ── État de la plateforme ──────────────────────────────────────────────────
docker compose -f /opt/ct/docker-compose.yml ps

# ── Logs en temps réel ────────────────────────────────────────────────────
docker compose -f /opt/ct/docker-compose.yml logs -f <service>

# ── Redémarrer un service ─────────────────────────────────────────────────
docker compose -f /opt/ct/docker-compose.yml restart <service>

# ── Arrêter toute la plateforme ───────────────────────────────────────────
cd /opt/ct && docker compose down

# ── Démarrer toute la plateforme ──────────────────────────────────────────
cd /opt/ct && docker compose up -d

# ── Exécuter une commande dans un container ───────────────────────────────
docker exec -it ct-strapi-journal-numerique-1 <commande>

# ── Accéder au shell d'un container ──────────────────────────────────────
docker exec -it ct-strapi-journal-numerique-1 sh

# ── Seed données strapi-journal-numerique ──────────────────────────────────────────────────
docker exec -it ct-strapi-journal-numerique-1 npm run seed:ct

# ── Noms des containers (convention Docker Compose) ───────────────────────
# ct-nginx-1        ct-mysql-1         ct-postgres-1
# ct-strapi-journal-numerique-1    ct-next-journal-numerique-1
# ct-strapi-1       ct-nextjs-1
```

# ANNEXE B — NOMENCLATURE DES PORTS

| Port externe | Service interne | Description |
|---|---|---|
| 80 | nginx | Redirect HTTP → HTTPS |
| 443 | nextjs:3000 | Front abonnement |
| 444 | next-journal-numerique:3000 | next-journal-numerique éditorial |
| 1337 | strapi:1337 | strapi-abonnement-numerique (API + admin) |
| 1338 | strapi-journal-numerique:1337 | strapi-journal-numerique (API + admin) |

---

*Document technique — Plateforme Numérique Cameroon Tribune — Mai 2026*
