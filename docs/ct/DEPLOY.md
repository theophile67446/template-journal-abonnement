# Déploiement VPS — strapi-journal-numerique & next-journal-numerique
cd /opt/ct && docker compose restart nginx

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
  --build-arg NEXT_PUBLIC_ABONNEMENT_API_URL=https://srv1603650.hstgr.cloud:1337 \
  --build-arg NEXT_PUBLIC_ABONNEMENT_URL=https://srv1603650.hstgr.cloud \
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
  --build-arg NEXT_PUBLIC_ABONNEMENT_API_URL=https://srv1603650.hstgr.cloud:1337 \
  --build-arg NEXT_PUBLIC_ABONNEMENT_URL=https://srv1603650.hstgr.cloud \
  -t ghcr.io/theophile67446/next-journal-numerique:latest .

cd /opt/ct
docker compose up -d --no-deps strapi-journal-numerique next-journal-numerique
docker image prune -f
```

---

## Déployer admin-journal-numerique (interface éditoriale custom)

Service Docker : `admin-journal-numerique`  
Repo VPS : `/tmp/admin-journal-numerique`  
URL : `https://srv1603650.hstgr.cloud:445`

> Repo **privé** — PAT GitHub requis (même token que strapi-abonnement-numerique).

### Première fois

```bash
[ -d /tmp/admin-journal-numerique ] || git clone https://theophile67446:GH_TOKEN@github.com/theophile67446/admin-journal-numerique.git /tmp/admin-journal-numerique
```

### Mettre à jour

```bash
cd /tmp/admin-journal-numerique && git pull
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  -t ghcr.io/theophile67446/admin-journal-numerique:latest .
cd /opt/ct && docker compose up -d --no-deps --force-recreate admin-journal-numerique
docker image prune -f
```

### Variable d'environnement requise dans `/opt/ct/.env`

```bash
ADMIN_JOURNAL_NUMERIQUE_SESSION_SECRET=changeme-min-32-chars-random-secret!!
```

---

## Déployer react-dashboard-journal-numerique (nouvelle interface éditoriale custom pour CT)

**Service Docker** : `react-dashboard-journal-numerique`  
**Repo VPS** : `/tmp/react-dashboard-journal-numerique`  
**URL publique** : `https://srv1603650.hstgr.cloud:446`  
**Port interne** : 3000 (container)

> ⚠️ **RÈGLE ABSOLUE — NE JAMAIS OMETTRE `--no-cache`**
>
> Tout rebuild de `react-dashboard-journal-numerique` **doit** utiliser `--no-cache`.  
> Sans ce flag, Docker réutilise des layers anciens qui ne contiennent pas les dernières
> modifications de `ArticleForm.tsx` et d'autres composants partagés compilés tôt dans
> le build (chunks `6415.js`, `5569.js`…). Résultat : des fonctionnalités comme
> **"Mise en avant (Hero)"** disparaissent silencieusement de l'interface, même si
> les sources VPS sont à jour.
>
> **Commande correcte :**
> ```bash
> docker build --no-cache -f react-dashboard-journal-numerique-src/Dockerfile -t react-dashboard-journal-numerique:latest ./react-dashboard-journal-numerique-src
> ```
> **Commande à ne JAMAIS utiliser :**
> ```bash
> docker build -f react-dashboard-journal-numerique-src/Dockerfile ...   # ← manque --no-cache → BUG GARANTI
> ```

> Le code source se trouve dans ce workspace : `ct/react-dashboard-journal-numerique/`.  
> Pour cohérence avec `admin-journal-numerique`, poussez ce dossier dans un dépôt Git dédié (privé ou public) : `github.com/theophile67446/react-dashboard-journal-numerique`.

### ✅ Fonctionne en LOCAL + PRODUCTION (config unique)

**En local (développement) :**

```bash
cd ct/react-dashboard-journal-numerique

# 1. Préparer l'env (une seule fois)
cp .env.example .env.local

# 2. Éditer .env.local avec les valeurs locales :
# STRAPI_URL=http://localhost:1337
# NEXT_PUBLIC_STRAPI_URL=http://localhost:1337
# SESSION_SECRET=dev-secret-minimum-32-caracteres-!!!!!!!!

npm install
npm run dev
# → Ouvre http://localhost:3001
```

**Prérequis local :** Un Strapi CT (strapi-journal-numerique) doit tourner sur `localhost:1337` (ex: `cd ct/strapi-journal-numerique && npm run develop`).

Les valeurs par défaut dans le code pointent maintenant toutes sur `localhost:1337` → zéro config si Strapi local écoute sur 1337.

**En production (VPS) :** voir ci-dessous. Le même `.env` + build args gèrent tout.

### Première fois — cloner le repo sur VPS

```bash
# Remplacer GH_TOKEN par ton PAT GitHub (scope: repo)
[ -d /tmp/react-dashboard-journal-numerique ] || git clone https://theophile67446:GH_TOKEN@github.com/theophile67446/react-dashboard-journal-numerique.git /tmp/react-dashboard-journal-numerique
```

### Mettre à jour / redéployer (manuel, fallback)

```bash
cd /opt/ct-build/react-dashboard-journal-numerique-src  # ou /tmp/react-dashboard-journal-numerique selon le contexte

# ⚠️ --no-cache OBLIGATOIRE — voir règle absolue ci-dessus
docker build \
  --no-cache \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  -t react-dashboard-journal-numerique:latest .

cd /opt/ct
docker compose up -d react-dashboard-journal-numerique --force-recreate
docker image prune -f
```

> **Recommandé** : Utilise le workflow GitHub Actions (`.github/workflows/deploy.yml` dans le repo react-dashboard-journal-numerique).
> Push sur `main` → build + push GHCR auto → VPS pull + restart via SSH.
> Le workflow utilise le secret `NEXT_PUBLIC_STRAPI_CT_URL` pour le build-arg.

Le manuel clone/build sur VPS reste utile pour tests ou si CI indisponible.

### Variables d'environnement requises dans `/opt/ct/.env`

```bash
REACT_DASHBOARD_JOURNAL_NUMERIQUE_SESSION_SECRET=un-secret-aleatoire-d-au-moins-32-caracteres!!
```

### 1ère fois : mettre à jour la config VPS (docker-compose + nginx)

Les fichiers de référence sont dans ce repo :

- `docker-compose.vps.yml`
- `nginx.vps.conf`

Sur le VPS (`/opt/ct`) :

1. Ajouter le service `react-dashboard-journal-numerique` dans `docker-compose.yml` (copier depuis `docker-compose.vps.yml` du repo)
2. Ajouter le bloc serveur port **446** dans `nginx.conf`
3. Ajouter `446:446` dans les ports du service nginx
4. Ajouter `react-dashboard-journal-numerique` dans `depends_on` de nginx
5. Ajouter la variable `REACT_DASHBOARD_JOURNAL_NUMERIQUE_SESSION_SECRET` dans `.env`
6. Recharger :

```bash
cd /opt/ct
docker compose up -d nginx
docker compose restart nginx
```

### Vérification

```bash
# Logs
docker compose -f /opt/ct/docker-compose.yml logs --tail=50 react-dashboard-journal-numerique

# Test direct (depuis VPS)
curl -I http://localhost:3000   # devrait répondre depuis le container (via docker network)

# Depuis ta machine
curl -I -k https://srv1603650.hstgr.cloud:446
```

---

## Landing Promote `/promote`

> **Périmètre** : `next-journal-numerique` (next-journal-numerique) + `strapi` (strapi-abonnement-numerique).  
> La route `/promote` est **toujours active** — aucun feature flag, aucune nginx spéciale.  
> ⚠️ Ne jamais redémarrer les autres services du VPS.

### Variables à ajouter dans `/opt/ct/.env`

```bash
# ── next-journal-numerique (next-journal-numerique) ────────────────────────────────────────────────────
# URL publique du next-journal-numerique, lue à RUNTIME par /api/ct-url (non baked au build)
CT_URL=https://srv1603650.hstgr.cloud:444

# URL interne de strapi-abonnement-numerique pour le proxy lead (résolution Docker)
STRAPI_ABONNEMENT_NUMERIQUE_PROMOTE_URL=http://strapi-abonnement-numerique:1337

# ── strapi-abonnement-numerique (strapi) ────────────────────────────────────────────────
# Les emails de notification lead SOPECAM sont désormais gérés en base de données.
# Configurer depuis : Admin abonnement > Paramètres > Lead Manager Email
# (plus besoin de SOPECAM_LEAD_NOTIFY_EMAIL dans .env)

# URL de l'admin abonnement dans les emails de notification (lien "Voir la demande")
ABONNEMENT_ADMIN_URL=https://srv1603650.hstgr.cloud
```

Vérifier après édition :

```bash
grep -E "^(CT_URL|STRAPI_ABONNEMENT_NUMERIQUE_PROMOTE_URL|SOPECAM_LEAD_NOTIFY_EMAIL|ABONNEMENT_ADMIN_URL)" /opt/ct/.env
```

### 1 — Rebuild et redémarrage strapi-abonnement-numerique (Strapi)

> Nouveaux handlers `adminGetOne`, `adminList`, `adminUpdateStatus` + modèle `subscription-lead`.

```bash
cd /tmp/strapi-abonnement-numerique && git pull
docker build -t ghcr.io/theophile67446/strapi-abonnement-numerique:latest .
cd /opt/ct && docker compose up -d --no-deps strapi
docker image prune -f

# Vérifier le démarrage (attendre ~30s)
docker compose logs --tail=40 strapi
```

Signe de succès : `Strapi is running on http://0.0.0.0:1337` sans erreur de migration.

### 2 — Rebuild next-journal-numerique (Next.js)

> Nouveau proxy route `/api/promote/subscription-lead` + hook `useCTUrl` + page `/promote`.  
> `CT_URL` est lu à runtime — pas besoin de le passer en `--build-arg`.

```bash
cd /tmp/next-journal-numerique && git pull
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  --build-arg NEXT_PUBLIC_ABONNEMENT_API_URL=https://srv1603650.hstgr.cloud:1337 \
  --build-arg NEXT_PUBLIC_ABONNEMENT_URL=https://srv1603650.hstgr.cloud \
  -t ghcr.io/theophile67446/next-journal-numerique:latest .
cd /opt/ct && docker compose up -d --no-deps next-journal-numerique
docker image prune -f

# Vérifier
docker compose logs --tail=40 next-journal-numerique
```

### 3 — Reload nginx (toujours après un up next-journal-numerique)

```bash
cd /opt/ct && docker compose restart nginx
```

### 4 — Vérification mailer

Le mailer strapi-abonnement-numerique réutilise la config SMTP déjà en place (`SMTP_EMAIL` / `SMTP_PASSWORD`).

**Option A — via l'admin abonnement (UI)** :

1. Ouvrir `https://srv1603650.hstgr.cloud/admin/parametres` (ou `/admin`).
2. Chercher la section « Email / Mailer ».
3. Utiliser le bouton « Envoyer un email de test » → vérifier réception sur `mimb.nout@gmail.com`.

**Option B — via cURL direct sur Strapi** :

```bash
# Depuis le VPS (ou via tunnel SSH)
curl -X POST http://localhost:1337/api/email-tester/test \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <STRAPI_ADMIN_TOKEN>" \
  -d '{"to": "mimb.nout@gmail.com", "subject": "Test mailer SOPECAM", "text": "Mailer opérationnel."}'
```

**Option C — soumission lead de test** :

```bash
curl -X POST https://srv1603650.hstgr.cloud:444/api/promote/subscription-lead \
  -H "Content-Type: application/json" \
  -d '{
    "fullName": "Test Recette",
    "email": "mimb.nout@gmail.com",
    "phone": "699000099",
    "productCode": "ABO-STANDARD-1M",
    "productLabel": "Standard 1 mois",
    "productCategory": "abonnement",
    "priceLabel": "10 000 FCFA HT / mois"
  }'
# Attendu : { "ok": true, "referenceId": "..." }
# Puis : email de notification sur mimb.nout@gmail.com
```

### 5 — Checklist de validation prod

```
[ ] https://srv1603650.hstgr.cloud:444/promote charge sans Header/Footer CT
[ ] Soumission lead de test → HTTP 201 { ok: true, referenceId: "..." }
[ ] Lead visible dans /admin/demandes-sopecam
[ ] Email de notification reçu sur mimb.nout@gmail.com
[ ] Email accusé réception reçu (adresse email du test)
[ ] Sticky bar mobile visible sur iPhone/Android
[ ] /promote exclu de Google (meta robots noindex confirmé dans le HTML)
```

### Rollback rapide

Si la landing cause une régression sur le site CT :

```bash
# Aucune feature flag à basculer — la route /promote est isolée.
# En cas de bug critique uniquement : rebuilder next-journal-numerique sur le commit précédent.
cd /tmp/next-journal-numerique && git log --oneline -5
git checkout <commit-before-promote>
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  --build-arg NEXT_PUBLIC_ABONNEMENT_API_URL=https://srv1603650.hstgr.cloud:1337 \
  --build-arg NEXT_PUBLIC_ABONNEMENT_URL=https://srv1603650.hstgr.cloud \
  -t ghcr.io/theophile67446/next-journal-numerique:latest .
cd /opt/ct && docker compose up -d --no-deps next-journal-numerique && docker compose restart nginx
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
[ -d /tmp/react-dashboard-journal-numerique ]  || git clone https://theophile67446:GH_TOKEN@github.com/theophile67446/react-dashboard-journal-numerique.git /tmp/react-dashboard-journal-numerique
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
  --build-arg NEXT_PUBLIC_ABONNEMENT_API_URL=https://srv1603650.hstgr.cloud:1337 \
  --build-arg NEXT_PUBLIC_ABONNEMENT_URL=https://srv1603650.hstgr.cloud \
  -t ghcr.io/theophile67446/next-journal-numerique:latest .

cd /tmp/react-dashboard-journal-numerique && git pull
docker build \
  --no-cache \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  -t react-dashboard-journal-numerique:latest .    # ⚠️ --no-cache OBLIGATOIRE

cd /opt/ct && docker compose up -d --no-deps --force-recreate strapi nextjs strapi-journal-numerique next-journal-numerique admin-journal-numerique react-dashboard-journal-numerique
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

## Synchronisation CT ↔ Abonnement (SSO)

> Spec complète : `promp-synchronisation.md` (Annexe A) · Audit : `docs/sync-audit-phase0.md`

### Variables d'environnement (VPS `/opt/ct/.env`)

Les deux apps Next.js (**nextjs** = abonnement, **next-journal-numerique** = next-journal-numerique) doivent partager le **même** `SESSION_SECRET` (≥ 32 caractères).

| Variable | Service | Exemple VPS | Rôle |
|---|---|---|---|
| `SESSION_SECRET` | abonnement + next-journal-numerique | secret identique | Signature JWT cookie `ct-session` |
| `SSO_SHARED_SECRET` | abonnement + next-journal-numerique | secret identique | Server-to-server dev/VPS (bootstrap) |
| `NEXT_PUBLIC_ABONNEMENT_URL` | next-journal-numerique (build-arg) | `https://srv1603650.hstgr.cloud` | Liens login / redirect abonnement |
| `ABONNEMENT_URL` | next-journal-numerique (runtime) | `https://srv1603650.hstgr.cloud` | Bootstrap SSO server-to-server |
| `NEXT_PUBLIC_CT_URL` | abonnement (runtime) | `https://srv1603650.hstgr.cloud:444` | CORS SSO + returnUrl |
| `SSO_CORS_ORIGINS` | abonnement | `https://srv1603650.hstgr.cloud:444` | Origines next-journal-numerique (CSV, optionnel) |
| `COOKIE_DOMAIN` | abonnement | *(vide sur VPS)* | Prod cible : `.cameroon-tribune.cm` |

**VPS actuel (ports différents)** : ne pas définir `COOKIE_DOMAIN`. Le cookie `ct-session` reste host-only sur abonnement (`:443`). next-journal-numerique (`:444`) résout la session via **bootstrap server-to-server** (`ABONNEMENT_URL` + cookie forwardé quand présent).

**Prod cible** (`www` + `abonnement` sous-domaines) : `COOKIE_DOMAIN=.cameroon-tribune.cm` sur abonnement → cookie partagé, pas d'échange token.

### Flux SSO pas à pas

#### Développement local (next-journal-numerique `:3000`, abonnement `:3001`)

1. Copier les exemples : `abonnement/.env.example` → `.env.local`, `ct/next-journal-numerique/.env.example` → `.env.local`
2. Aligner `SESSION_SECRET` et `SSO_SHARED_SECRET` sur les deux apps
3. Démarrer Strapi `:1337`, abonnement `:3001`, next-journal-numerique `:3000`
4. **Parcours cible** (Phase 2+) : login abonnement avec `returnUrl` → échange token SSO → next-journal-numerique pose `ct-session`
5. **Aujourd'hui (Phase 1.2–1.3)** :
   - next-journal-numerique lit `ct-session` si cookie présent (même secret JWT)
   - Sinon appelle `ABONNEMENT_URL/api/auth/sso-bootstrap` côté serveur
   - Proxy dev same-origin : `GET http://localhost:3000/api/abonnement-proxy/auth/sso-bootstrap` (rewrite Next)
   - Legacy : `PremiumLoginModal` → cookie `ct_front_session`
6. Vérifier : `curl http://localhost:3000/api/auth/session` → `{ authenticated: false }` puis avec cookie session

#### VPS transitoire (`:444` CT, `:443` abonnement)

1. Ajouter dans `/opt/ct/.env` les secrets partagés (`SESSION_SECRET`, `SSO_SHARED_SECRET`)
2. Runtime abonnement : `NEXT_PUBLIC_CT_URL=https://srv1603650.hstgr.cloud:444`
3. Runtime next-journal-numerique : `ABONNEMENT_URL=https://srv1603650.hstgr.cloud`
4. Rebuild next-journal-numerique avec `--build-arg NEXT_PUBLIC_ABONNEMENT_URL=https://srv1603650.hstgr.cloud` (déjà en place)
5. Login sur abonnement → session sur host `:443` ; next-journal-numerique enrichit via bootstrap server-to-server
6. CORS : abonnement autorise `Origin: https://srv1603650.hstgr.cloud:444` sur `/api/auth/sso-bootstrap`

#### Production cible (`*.cameroon-tribune.cm`)

1. `COOKIE_DOMAIN=.cameroon-tribune.cm` sur abonnement
2. `SESSION_SECRET` identique sur les deux apps
3. `NEXT_PUBLIC_ABONNEMENT_URL=https://abonnement.cameroon-tribune.cm`
4. `NEXT_PUBLIC_CT_URL=https://www.cameroon-tribune.cm`
5. Login abonnement pose `ct-session` partagé → `GET next-journal-numerique/api/auth/session` reconnaît l'utilisateur sans token

### Ordre de déploiement (synchronisation)

Toujours dans cet ordre pour éviter une fenêtre où le next-journal-numerique pointe vers un abonnement non aligné :

1. **strapi-abonnement-numerique** (`strapi`)
2. **abonnement** (`nextjs`)
3. **next-journal-numerique** (`next-journal-numerique`)

```bash
cd /opt/ct
docker compose pull strapi
docker compose up -d --no-deps strapi

docker compose pull nextjs
docker compose up -d --no-deps nextjs

docker compose pull next-journal-numerique
docker compose up -d --no-deps next-journal-numerique

docker compose restart nginx
docker image prune -f
```

> **Important** : après tout `docker compose up -d --force-recreate nextjs` ou `next-journal-numerique`, exécuter **`docker compose restart nginx`**. Nginx résout les noms Docker (`nextjs`, `next-journal-numerique`) au démarrage ; sans reload, les ports 443/444 peuvent pointer vers d’anciennes IP de conteneurs.

Si `docker compose pull` échoue (`denied` GHCR), builder localement depuis `/tmp/*` puis `docker compose up -d --no-deps` comme ci-dessous.

### Mise à jour variables SSO (sans rebuild)

Depuis la machine de dev (PowerShell) :

```powershell
powershell -ExecutionPolicy Bypass -File scripts/update-vps-sso-env.ps1
```

Le script SSH :

- Génère ou conserve `SESSION_SECRET` + `SSO_SHARED_SECRET` dans `/opt/ct/.env`
- Aligne `NEXT_PUBLIC_CT_URL`, `ABONNEMENT_URL`, `NEXT_PUBLIC_ABONNEMENT_URL`, `SSO_CORS_ORIGINS`
- Laisse `COOKIE_DOMAIN` vide (VPS ports `:443` / `:444`)
- Injecte les variables dans `docker-compose.yml` (`nextjs`, `next-journal-numerique`, incl. `STRAPI_API_TOKEN` sur `nextjs`)
- Redémarre `nextjs` + `next-journal-numerique`

### Rebuild après changement SSO (code ou build-args)

```bash
# 1 — strapi-abonnement-numerique
cd /tmp/strapi-abonnement-numerique && git pull
docker build -t ghcr.io/theophile67446/strapi-abonnement-numerique:latest .
cd /opt/ct && docker compose up -d --no-deps strapi

# 2 — abonnement
cd /tmp/next-abonnement-numerique && git pull
docker build --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1337 \
  -t ghcr.io/theophile67446/next-abonnement-numerique:latest .
cd /opt/ct && docker compose up -d --no-deps nextjs

# 3 — next-journal-numerique
cd /tmp/next-journal-numerique && git pull
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  --build-arg NEXT_PUBLIC_ABONNEMENT_API_URL=https://srv1603650.hstgr.cloud:1337 \
  --build-arg NEXT_PUBLIC_ABONNEMENT_URL=https://srv1603650.hstgr.cloud \
  -t ghcr.io/theophile67446/next-journal-numerique:latest .
cd /opt/ct && docker compose up -d --no-deps next-journal-numerique

docker compose restart nginx
```

### Rollback

```bash
cd /opt/ct

# Restaurer le dernier docker-compose sauvegardé par le script SSO
ls -t docker-compose.yml.bak.* | head -1 | xargs -I{} cp {} docker-compose.yml

# Revenir aux images précédentes (si tag `:latest` écrasé, utiliser l'ID d'image listé par docker images)
docker images | grep -E 'next-abonnement-numerique|next-journal-numerique|strapi-abonnement-numerique'

# Exemple : recréer avec l'image ID précédente
# docker tag <OLD_IMAGE_ID> ghcr.io/theophile67446/next-journal-numerique:latest

docker compose up -d --no-deps strapi nextjs next-journal-numerique
docker compose restart nginx
```

En cas de secret compromis : regénérer `SESSION_SECRET` + `SSO_SHARED_SECRET` dans `.env`, redémarrer `nextjs` et `next-journal-numerique` (toutes les sessions seront invalidées).

### Tests rapides

```bash
# CORS preflight (depuis machine locale)
curl -i -X OPTIONS \
  -H "Origin: https://srv1603650.hstgr.cloud:444" \
  -H "Access-Control-Request-Method: GET" \
  https://srv1603650.hstgr.cloud/api/auth/sso-bootstrap

# Session next-journal-numerique
curl -s https://srv1603650.hstgr.cloud:444/api/auth/session
```

---

## URLs

| Service                  | URL                                          | Notes |
|--------------------------|----------------------------------------------|-------|
| next-journal-numerique (blog)          | https://srv1603650.hstgr.cloud:444           | Next.js public |
| strapi-journal-numerique (Strapi)         | https://srv1603650.hstgr.cloud:1338          | API + /admin |
| Admin CT (old custom)    | https://srv1603650.hstgr.cloud:445           | admin-journal-numerique |
| **react-dashboard-journal-numerique (new)** | **https://srv1603650.hstgr.cloud:446**       | react-dashboard-journal-numerique (recommandé) |
| Front Abonnement         | https://srv1603650.hstgr.cloud               | Port 443 |
| strapi-abonnement-numerique (Strapi) | https://srv1603650.hstgr.cloud:1337          | Port 1337 |

> **Note** : Le port 446 est réservé à la nouvelle interface react-dashboard-journal-numerique (plus moderne, design WordPress-like).



Comment extraire PLUS d'articles
Par défaut, le scraper a extrait 2 pages par catégorie (~125 articles). Le site a des milliers de pages par catégorie (ex: Politique = 2733 pages).

# Extraire 10 pages par catégorie (~600+ articles)
cd ct/strapi-journal-numerique && node scripts/scraper/index.js --limit=10

# Extraire 50 pages par catégorie (~3000+ articles)
cd ct/strapi-journal-numerique && node scripts/scraper/index.js --limit=50

# Reprendre une extraction interrompue
cd ct/strapi-journal-numerique && node scripts/scraper/index.js --limit=10 --resume
