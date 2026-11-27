# Déploiement VPS — back-ct & front-ct

Serveur : `srv1603650.hstgr.cloud`  
Répertoire docker : `/opt/ct`  
Repos : `/tmp/back-ct` et `/tmp/front-ct`

---

## Mettre à jour back-ct (Strapi)

```bash
cd /tmp/back-ct
git pull
docker build -t ghcr.io/theophile67446/back-blog-ct:latest .
cd /opt/ct
docker compose up -d --no-deps strapi-ct
docker image prune -f
```

---

## Mettre à jour front-ct (Next.js)

```bash
cd /tmp/front-ct
git pull
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  -t ghcr.io/theophile67446/front-blog-ct:latest .
cd /opt/ct
docker compose up -d --no-deps nextjs-ct
docker image prune -f
```

---

## Mettre à jour back-ct & front-ct en même temps

```bash
cd /tmp/back-ct && git pull
docker build -t ghcr.io/theophile67446/back-blog-ct:latest .

cd /tmp/front-ct && git pull
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  -t ghcr.io/theophile67446/front-blog-ct:latest .

cd /opt/ct
docker compose up -d --no-deps strapi-ct nextjs-ct
docker image prune -f
```

---

## Déployer abonnement & back-abonnement

Services Docker : `strapi` = back-abonnement · `nextjs` = abonnement  
Repos VPS : `/tmp/back-abonnement` et `/tmp/abonnement`

> Ces repos sont **privés** — un Personal Access Token (PAT) GitHub est requis.  
> Le clone dans `/tmp/` ne touche pas les containers en cours.

### Première fois — configurer l'authentification GitHub sur le VPS

```bash
# Stocker les identifiants GitHub (à faire une seule fois)
git config --global credential.helper store

# Cloner avec le token (remplacer GH_TOKEN par ton PAT GitHub)
git clone https://theophile67446:GH_TOKEN@github.com/theophile67446/back-abonnement-ct.git /tmp/back-abonnement
git clone https://theophile67446:GH_TOKEN@github.com/theophile67446/abonnement-cameroun-tribune.git /tmp/abonnement
```

> Créer un PAT : GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic) → scope `repo`

### Mettre à jour back-abonnement (Strapi)

```bash
cd /tmp/back-abonnement && git pull
docker build -t ghcr.io/theophile67446/back-abonnement-ct:latest .
cd /opt/ct && docker compose up -d --no-deps strapi
docker image prune -f
```

### Mettre à jour abonnement (Next.js)

```bash
cd /tmp/abonnement && git pull
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1337 \
  -t ghcr.io/theophile67446/abonnement-cameroun-tribune:latest .
cd /opt/ct && docker compose up -d --no-deps nextjs
docker image prune -f
```

### Mettre à jour les deux en même temps

```bash
cd /tmp/back-abonnement && git pull
docker build -t ghcr.io/theophile67446/back-abonnement-ct:latest .

cd /tmp/abonnement && git pull
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1337 \
  -t ghcr.io/theophile67446/abonnement-cameroun-tribune:latest .

cd /opt/ct && docker compose up -d --no-deps strapi nextjs
docker image prune -f
```

cd /opt/ct && docker compose restart nginx





---

## Déployer toute la plateforme en même temps

### Première fois — cloner les repos (à faire une seule fois)

```bash
# Repos publics
[ -d /tmp/back-ct ]    || git clone https://github.com/theophile67446/back-blog-ct.git /tmp/back-ct
[ -d /tmp/front-ct ]   || git clone https://github.com/theophile67446/front-blog-ct.git /tmp/front-ct

# Repos privés (remplacer GH_TOKEN par ton PAT GitHub)
[ -d /tmp/back-abonnement ] || git clone https://theophile67446:GH_TOKEN@github.com/theophile67446/back-abonnement-ct.git /tmp/back-abonnement
[ -d /tmp/abonnement ]      || git clone https://theophile67446:GH_TOKEN@github.com/theophile67446/abonnement-cameroun-tribune.git /tmp/abonnement
```

### Mettre à jour et rebuild

```bash
cd /tmp/back-abonnement && git pull
docker build -t ghcr.io/theophile67446/back-abonnement-ct:latest .

cd /tmp/abonnement && git pull
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1337 \
  -t ghcr.io/theophile67446/abonnement-cameroun-tribune:latest .

cd /tmp/back-ct && git pull
docker build -t ghcr.io/theophile67446/back-blog-ct:latest .

cd /tmp/front-ct && git pull
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  -t ghcr.io/theophile67446/front-blog-ct:latest .

cd /opt/ct && docker compose up -d --no-deps strapi nextjs strapi-ct nextjs-ct
docker image prune -f
```

### Vérifier abonnement

```bash
docker compose -f /opt/ct/docker-compose.yml ps strapi nextjs
docker compose -f /opt/ct/docker-compose.yml logs --tail=50 strapi
docker compose -f /opt/ct/docker-compose.yml logs --tail=50 nextjs
```

---

## Sauvegarde automatique des bases de données (Cloudflare R2)

Les deux bases de données (MySQL back-ct · PostgreSQL back-abonnement) sont sauvegardées
automatiquement toutes les **3 jours à 2h00** vers le bucket R2 configuré dans `.env`.

### Installation initiale (à faire une seule fois)

**1. Installer AWS CLI**
```bash
apt update && apt install -y awscli
aws --version
```

**2. Copier le script de sauvegarde**
```bash
mkdir -p /opt/ct/scripts
# Copier le fichier scripts/backup-db.sh du repo ici
chmod +x /opt/ct/scripts/backup-db.sh
```

**3. Vérifier que les variables R2 sont dans `/opt/ct/.env`**
```bash
grep "^R2_" /opt/ct/.env
# Doit afficher : R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_ENDPOINT
```

**4. Tester le script manuellement**
```bash
bash /opt/ct/scripts/backup-db.sh
```

**5. Activer le cron (toutes les 3 jours à 2h00)**
```bash
crontab -e
```
Ajouter :
```
MAILTO=ton-email@sopecam.cm
0 2 */3 * * /opt/ct/scripts/backup-db.sh >> /var/log/ct-backup.log 2>&1
```

### Fonctionnement automatique

Une fois configuré, aucune intervention n'est requise. Le cron tourne en permanence,
même si tu es déconnecté du VPS.

```
Jour 1   02:00  → dump MySQL + dump PostgreSQL → upload R2 ✅
Jour 4   02:00  → dump MySQL + dump PostgreSQL → upload R2 ✅
Jour 7   02:00  → ...
```

Rétention : **10 sauvegardes** conservées (~30 jours). Les plus anciennes sont supprimées automatiquement.

### Consulter les logs

```bash
tail -50 /var/log/ct-backup.log
```

### Structure dans le bucket R2

```
R2_BUCKET/
└── db-backups/
    ├── mysql/
    │   └── mysql_<DB>_YYYY-MM-DD_HHMMSS.sql.gz
    └── postgres/
        └── postgres_<DB>_YYYY-MM-DD_HHMMSS.sql.gz
```

### Restaurer une sauvegarde

**MySQL (back-ct) :**
```bash
# Récupérer les variables
source <(grep -E "^(MYSQL_|R2_)" /opt/ct/.env)

# Télécharger depuis R2
aws --endpoint-url $R2_ENDPOINT s3 cp \
  s3://$R2_BUCKET/db-backups/mysql/mysql_<DB>_<DATE>.sql.gz /tmp/restore.sql.gz

# Restaurer
gunzip -c /tmp/restore.sql.gz | \
  docker exec -i $(docker ps --format '{{.Names}}' | grep mysql) \
  mysql -u$MYSQL_USER -p$MYSQL_PASSWORD $MYSQL_DATABASE
```

**PostgreSQL (back-abonnement) :**
```bash
source <(grep -E "^(POSTGRES_|R2_)" /opt/ct/.env)

aws --endpoint-url $R2_ENDPOINT s3 cp \
  s3://$R2_BUCKET/db-backups/postgres/postgres_<DB>_<DATE>.sql.gz /tmp/restore.sql.gz

gunzip -c /tmp/restore.sql.gz | \
  docker exec -i -e PGPASSWORD=$POSTGRES_PASSWORD \
  $(docker ps --format '{{.Names}}' | grep postgres) \
  psql -U $POSTGRES_USER $POSTGRES_DB
```

---

## Vérifications

```bash
# État des services
docker compose -f /opt/ct/docker-compose.yml ps

# Logs strapi-ct
docker compose -f /opt/ct/docker-compose.yml logs --tail=50 strapi-ct

# Logs front-ct
docker compose -f /opt/ct/docker-compose.yml logs --tail=50 nextjs-ct
```

---

## Seed (données initiales)

```bash
# Seed données CT
docker exec -it ct-strapi-ct-1 npm run seed:ct

# Seed données exemple
docker exec -it ct-strapi-ct-1 npm run seed:example
```

---

## URLs

| Service      | URL                                       |
|--------------|-------------------------------------------|
| Front CT     | https://srv1603650.hstgr.cloud:444        |
| Back CT      | https://srv1603650.hstgr.cloud:1338       |
| Admin Strapi | https://srv1603650.hstgr.cloud:1338/admin |

---

## Déploiement one-command depuis Windows (local)

Depuis `ct/front-ct` (même machine que le clone git) :

```powershell
powershell -ExecutionPolicy Bypass -File scripts/deploy-vps.ps1
# ou sans pousser (si déjà pushé) :
powershell -ExecutionPolicy Bypass -File scripts/deploy-vps.ps1 -SkipGitPush
```

Le script :
1. (optionnel) `git push origin main`
2. Upload un petit script shell sur le VPS
3. Sur VPS : `cd /tmp/front-ct && git reset --hard origin/main && docker build ... && docker compose up -d --no-deps nextjs-ct`

C'est l'équivalent des étapes manuelles ci-dessus, déclenchable directement depuis ton poste.
