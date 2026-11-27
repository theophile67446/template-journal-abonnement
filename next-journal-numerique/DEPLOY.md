# Déploiement VPS — strapi-journal-numerique & next-journal-numerique

Serveur : `srv1603650.hstgr.cloud`  
Répertoire docker : `/opt/ct`  
Repos : `/tmp/strapi-journal-numerique` et `/tmp/next-journal-numerique`

---

## Mettre à jour strapi-journal-numerique (Strapi)

```bash
cd /tmp/strapi-journal-numerique
git pull
docker build -t ghcr.io/theophile67446/strapi-journal-numerique:latest .
cd /opt/ct
docker compose up -d --no-deps strapi-journal-numerique
docker image prune -f
```

---

## Mettre à jour next-journal-numerique (Next.js)

```bash
cd /tmp/next-journal-numerique
git pull
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  -t ghcr.io/theophile67446/next-journal-numerique:latest .
cd /opt/ct
docker compose up -d --no-deps next-journal-numerique
docker image prune -f
```

---

## Mettre à jour strapi-journal-numerique & next-journal-numerique en même temps

```bash
cd /tmp/strapi-journal-numerique && git pull
docker build -t ghcr.io/theophile67446/strapi-journal-numerique:latest .

cd /tmp/next-journal-numerique && git pull
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  -t ghcr.io/theophile67446/next-journal-numerique:latest .

cd /opt/ct
docker compose up -d --no-deps strapi-journal-numerique next-journal-numerique
docker image prune -f
```

---

## Déployer abonnement & strapi-abonnement-numerique

Services Docker : `strapi` = strapi-abonnement-numerique · `nextjs` = abonnement  
Repos VPS : `/tmp/strapi-abonnement-numerique` et `/tmp/next-abonnement-numerique`

> Ces repos sont **privés** — un Personal Access Token (PAT) GitHub est requis.  
> Le clone dans `/tmp/` ne touche pas les containers en cours.

### Première fois — configurer l'authentification GitHub sur le VPS

```bash
# Stocker les identifiants GitHub (à faire une seule fois)
git config --global credential.helper store

# Cloner avec le token (remplacer GH_TOKEN par ton PAT GitHub)
git clone https://theophile67446:GH_TOKEN@github.com/theophile67446/strapi-abonnement-numerique.git /tmp/strapi-abonnement-numerique
git clone https://theophile67446:GH_TOKEN@github.com/theophile67446/next-abonnement-numerique.git /tmp/next-abonnement-numerique
```

> Créer un PAT : GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic) → scope `repo`

### Mettre à jour strapi-abonnement-numerique (Strapi)

```bash
cd /tmp/strapi-abonnement-numerique && git pull
docker build -t ghcr.io/theophile67446/strapi-abonnement-numerique:latest .
cd /opt/ct && docker compose up -d --no-deps strapi
docker image prune -f
```

### Mettre à jour abonnement (Next.js)

```bash
cd /tmp/next-abonnement-numerique && git pull
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1337 \
  -t ghcr.io/theophile67446/next-abonnement-numerique:latest .
cd /opt/ct && docker compose up -d --no-deps nextjs
docker image prune -f
```

### Mettre à jour les deux en même temps

```bash
cd /tmp/strapi-abonnement-numerique && git pull
docker build -t ghcr.io/theophile67446/strapi-abonnement-numerique:latest .

cd /tmp/next-abonnement-numerique && git pull
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1337 \
  -t ghcr.io/theophile67446/next-abonnement-numerique:latest .

cd /opt/ct && docker compose up -d --no-deps strapi nextjs
docker image prune -f
```

cd /opt/ct && docker compose restart nginx





---

## Déployer toute la plateforme en même temps

### Première fois — cloner les repos (à faire une seule fois)

```bash
# Repos publics
[ -d /tmp/strapi-journal-numerique ]    || git clone https://github.com/theophile67446/strapi-journal-numerique.git /tmp/strapi-journal-numerique
[ -d /tmp/next-journal-numerique ]   || git clone https://github.com/theophile67446/next-journal-numerique.git /tmp/next-journal-numerique

# Repos privés (remplacer GH_TOKEN par ton PAT GitHub)
[ -d /tmp/strapi-abonnement-numerique ] || git clone https://theophile67446:GH_TOKEN@github.com/theophile67446/strapi-abonnement-numerique.git /tmp/strapi-abonnement-numerique
[ -d /tmp/next-abonnement-numerique ]      || git clone https://theophile67446:GH_TOKEN@github.com/theophile67446/next-abonnement-numerique.git /tmp/next-abonnement-numerique
```

### Mettre à jour et rebuild

```bash
cd /tmp/strapi-abonnement-numerique && git pull
docker build -t ghcr.io/theophile67446/strapi-abonnement-numerique:latest .

cd /tmp/next-abonnement-numerique && git pull
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1337 \
  -t ghcr.io/theophile67446/next-abonnement-numerique:latest .

cd /tmp/strapi-journal-numerique && git pull
docker build -t ghcr.io/theophile67446/strapi-journal-numerique:latest .

cd /tmp/next-journal-numerique && git pull
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  -t ghcr.io/theophile67446/next-journal-numerique:latest .

cd /opt/ct && docker compose up -d --no-deps strapi nextjs strapi-journal-numerique next-journal-numerique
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

Les deux bases de données (MySQL strapi-journal-numerique · PostgreSQL strapi-abonnement-numerique) sont sauvegardées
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

**MySQL (strapi-journal-numerique) :**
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

**PostgreSQL (strapi-abonnement-numerique) :**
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

# Logs strapi-journal-numerique
docker compose -f /opt/ct/docker-compose.yml logs --tail=50 strapi-journal-numerique

# Logs next-journal-numerique
docker compose -f /opt/ct/docker-compose.yml logs --tail=50 next-journal-numerique
```

---

## Seed (données initiales)

```bash
# Seed données CT
docker exec -it ct-strapi-journal-numerique-1 npm run seed:ct

# Seed données exemple
docker exec -it ct-strapi-journal-numerique-1 npm run seed:example
```

---

## URLs

| Service      | URL                                       |
|--------------|-------------------------------------------|
| next-journal-numerique     | https://srv1603650.hstgr.cloud:444        |
| strapi-journal-numerique      | https://srv1603650.hstgr.cloud:1338       |
| Admin Strapi | https://srv1603650.hstgr.cloud:1338/admin |

---

## Déploiement one-command depuis Windows (local)

Depuis `ct/next-journal-numerique` (même machine que le clone git) :

```powershell
powershell -ExecutionPolicy Bypass -File scripts/deploy-vps.ps1
# ou sans pousser (si déjà pushé) :
powershell -ExecutionPolicy Bypass -File scripts/deploy-vps.ps1 -SkipGitPush
```

Le script :
1. (optionnel) `git push origin main`
2. Upload un petit script shell sur le VPS
3. Sur VPS : `cd /tmp/next-journal-numerique && git reset --hard origin/main && docker build ... && docker compose up -d --no-deps next-journal-numerique`

C'est l'équivalent des étapes manuelles ci-dessus, déclenchable directement depuis ton poste.
