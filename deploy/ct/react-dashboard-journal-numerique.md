# Déploiement — react-dashboard-journal-numerique

**Service** : Interface d'administration éditoriale Cameroun Tribune  
**URL prod** : `https://srv1603650.hstgr.cloud:446`  
**Repo** : `github.com/theophile67446/react-dashboard-journal-numerique`  
**VPS clone** : `/tmp/react-dashboard-journal-numerique`  
**Port interne container** : `3000`  
**Framework** : Next.js 15 · output standalone

---

## 1. Développement local

### 1.1 Prérequis

- Node.js ≥ 20
- strapi-journal-numerique (Strapi) qui tourne localement sur le port `1337`
  ```bash
  cd ct/strapi-journal-numerique && npm run develop
  ```

### 1.2 Premier lancement

```bash
cd ct/react-dashboard-journal-numerique

# Copier le template d'environnement
cp .env.example .env.local

# Éditer .env.local — valeurs locales :
#   STRAPI_URL=http://localhost:1337
#   NEXT_PUBLIC_STRAPI_URL=http://localhost:1337
#   SESSION_SECRET=dev-secret-au-moins-32-caracteres-!!!!!

npm install
npm run dev
# → http://localhost:3001
```

> Les valeurs par défaut du code pointent déjà sur `localhost:1337` :
> aucune config supplémentaire si Strapi écoute sur ce port.

### 1.3 Variables locales (`.env.local`)

| Variable | Valeur locale | Description |
|---|---|---|
| `STRAPI_URL` | `http://localhost:1337` | URL interne Strapi (serveur → serveur) |
| `NEXT_PUBLIC_STRAPI_URL` | `http://localhost:1337` | URL publique Strapi (navigateur) |
| `SESSION_SECRET` | chaîne ≥ 32 chars | Secret de signature du cookie JWT |

---

## 2. Première mise en production (VPS)

> **Contexte VPS** : Les services existants tournent dans `/opt/ct/`.  
> Le VPS expose déjà les ports 443, 444, 445, 1337, 1338.  
> Le port **446** est réservé à `react-dashboard-journal-numerique`.

### 2.1 Se connecter au VPS

```bash
ssh root@srv1603650.hstgr.cloud
```

### 2.2 Cloner le repo

```bash
# Repo public → pas de PAT nécessaire
# Si le repo est privé, remplacer l'URL par :
# https://theophile67446:GH_TOKEN@github.com/theophile67446/react-dashboard-journal-numerique.git

[ -d /tmp/react-dashboard-journal-numerique ] \
  || git clone https://github.com/theophile67446/react-dashboard-journal-numerique.git /tmp/react-dashboard-journal-numerique

cd /tmp/react-dashboard-journal-numerique
git log --oneline -3   # vérifier que le code est là
```

### 2.3 Ajouter le secret dans `/opt/ct/.env`

```bash
# Générer un secret aléatoire sécurisé
openssl rand -hex 32

# Ouvrir le fichier .env
nano /opt/ct/.env
```

Ajouter à la fin :

```dotenv
# react-dashboard-journal-numerique
REACT_DASHBOARD_JOURNAL_NUMERIQUE_SESSION_SECRET=<coller-le-secret-généré-ci-dessus>
```

### 2.4 Ajouter le service dans `/opt/ct/docker-compose.yml`

Ouvrir le fichier :
```bash
nano /opt/ct/docker-compose.yml
```

Ajouter le bloc suivant dans la section `services:`, **après** le service `strapi-journal-numerique`
(voir aussi le fichier de référence `deploys/react-dashboard-journal-numerique.docker-compose.yml`) :

```yaml
  react-dashboard-journal-numerique:
    image: ghcr.io/theophile67446/react-dashboard-journal-numerique:latest
    restart: unless-stopped
    environment:
      NODE_ENV: production
      STRAPI_URL: http://strapi-journal-numerique:1337
      NEXT_PUBLIC_STRAPI_URL: https://srv1603650.hstgr.cloud:1338
      SESSION_SECRET: ${REACT_DASHBOARD_JOURNAL_NUMERIQUE_SESSION_SECRET}
    depends_on:
      - strapi-journal-numerique
    networks:
      - journal-numerique-net
```

### 2.5 Ajouter le port 446 au service nginx dans docker-compose.yml

Dans le service `nginx`, ajouter `"446:446"` aux ports :

```yaml
  nginx:
    ports:
      - "80:80"
      - "443:443"
      - "444:444"
      - "445:445"
      - "446:446"      # ← ajouter cette ligne
      - "1337:1337"
      - "1338:1338"
```

Et dans `depends_on` du service `nginx`, ajouter `react-dashboard-journal-numerique` :

```yaml
    depends_on:
      - nextjs
      - next-journal-numerique
      - strapi
      - strapi-journal-numerique
      - admin-journal-numerique
      - react-dashboard-journal-numerique   # ← ajouter
```

### 2.6 Ajouter le bloc nginx dans `/opt/ct/nginx.conf`

```bash
nano /opt/ct/nginx.conf
```

Ajouter ce bloc serveur (voir aussi `deploys/react-dashboard-journal-numerique.nginx.conf`) :

```nginx
# ── react-dashboard-journal-numerique — Interface éditoriale CT (port 446) ──────────────────────
server {
    listen 446 ssl;
    server_name srv1603650.hstgr.cloud;

    ssl_certificate     /etc/ssl/certs/srv1603650.hstgr.cloud.crt;
    ssl_certificate_key /etc/ssl/private/srv1603650.hstgr.cloud.key;

    # Sécurité de base
    add_header X-Frame-Options SAMEORIGIN;
    add_header X-Content-Type-Options nosniff;
    add_header Referrer-Policy strict-origin-when-cross-origin;

    # Upload de fichiers (médias)
    client_max_body_size 50M;

    location / {
        proxy_pass         http://react-dashboard-journal-numerique:3000;
        proxy_http_version 1.1;
        proxy_set_header   Upgrade $http_upgrade;
        proxy_set_header   Connection "upgrade";
        proxy_set_header   Host $host;
        proxy_set_header   X-Real-IP $remote_addr;
        proxy_set_header   X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto $scheme;
        proxy_read_timeout 60s;
    }
}
```

> **Chemin SSL** : utiliser les mêmes certificats que les autres services
> (ex: Let's Encrypt → `/etc/letsencrypt/live/srv1603650.hstgr.cloud/`).
> Adapter les chemins en fonction de la config existante sur le VPS.

### 2.7 Construire l'image Docker

```bash
cd /tmp/react-dashboard-journal-numerique

docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  -t ghcr.io/theophile67446/react-dashboard-journal-numerique:latest \
  .
```

> ⏱ Le build prend ~3-5 minutes la première fois (installation npm + compilation Next.js).

### 2.8 Démarrer le service

```bash
cd /opt/ct

# Démarrer uniquement react-dashboard-journal-numerique
docker compose up -d react-dashboard-journal-numerique

# Recharger nginx pour prendre en compte le port 446
docker compose up -d nginx
docker compose exec nginx nginx -s reload

# Nettoyer les images intermédiaires
docker image prune -f
```

### 2.9 Vérifier que tout fonctionne

```bash
# 1. État du container
docker compose ps react-dashboard-journal-numerique

# 2. Logs de démarrage (chercher "ready" ou "started")
docker compose logs --tail=30 react-dashboard-journal-numerique

# 3. Test local sur le VPS (HTTP direct, bypass nginx)
curl -s -o /dev/null -w "%{http_code}" http://localhost:3000
# → doit retourner 200 ou 307

# 4. Test HTTPS depuis l'extérieur
curl -I -k https://srv1603650.hstgr.cloud:446
# → HTTP/1.1 200 ou 307 (redirect /connexion)
```

---

## 3. Mises à jour (workflow normal)

> Après chaque modification du code en local, pousser sur GitHub puis déployer.

### 3.1 En local — pousser les changements

```bash
cd ct/react-dashboard-journal-numerique
git add .
git commit -m "feat: description du changement"
git push origin main
```

### 3.2 Sur le VPS — redéployer

```bash
# Connexion SSH
ssh root@srv1603650.hstgr.cloud

# Pull + rebuild + redémarrage
cd /tmp/react-dashboard-journal-numerique && git pull

docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  -t ghcr.io/theophile67446/react-dashboard-journal-numerique:latest \
  .

cd /opt/ct
docker compose up -d --no-deps --force-recreate react-dashboard-journal-numerique
docker image prune -f

# Vérifier
docker compose logs --tail=20 react-dashboard-journal-numerique
```

---

## 4. Variables d'environnement — récapitulatif

### Local (`.env.local` — jamais commité)

```dotenv
STRAPI_URL=http://localhost:1337
NEXT_PUBLIC_STRAPI_URL=http://localhost:1337
SESSION_SECRET=dev-secret-minimum-32-caracteres-exemple!!
```

### Production (dans `/opt/ct/.env` sur le VPS)

```dotenv
REACT_DASHBOARD_JOURNAL_NUMERIQUE_SESSION_SECRET=<secret-aléatoire-32-chars-minimum>
```

### Variables injectées dans le container (docker-compose.yml)

```dotenv
NODE_ENV=production
STRAPI_URL=http://strapi-journal-numerique:1337          # réseau Docker interne
NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338   # côté navigateur
SESSION_SECRET=${REACT_DASHBOARD_JOURNAL_NUMERIQUE_SESSION_SECRET}
```

> **Important** : `NEXT_PUBLIC_STRAPI_URL` est baked au `docker build` (ARG)
> **et** injecté à runtime (ENV). Le `ARG` sert à next.js lors du build
> pour les composants client. Le `ENV` runtime garantit qu'il est disponible
> côté serveur. Les deux doivent correspondre.

---

## 5. Architecture des images Next.js standalone

Le `Dockerfile` utilise un build multi-stage :

```
Stage 1 — deps    : npm ci (installe node_modules)
Stage 2 — builder : npm run build → .next/standalone
Stage 3 — runner  : copie uniquement .next/standalone + .next/static
                    → image finale légère (~200 Mo)
```

Le `output: "standalone"` dans `next.config.ts` est indispensable :
il génère un `server.js` autonome qui n'a pas besoin de `node_modules` complet.

---

## 6. Dépendance avec strapi-journal-numerique

`react-dashboard-journal-numerique` appelle l'API Strapi **admin** (`/content-manager/...`)
avec le token JWT de l'utilisateur admin Strapi.

- En local : `http://localhost:1337` (strapi-journal-numerique tourne séparément)
- En prod Docker : `http://strapi-journal-numerique:1337` (réseau interne Docker, pas exposé)

Si `strapi-journal-numerique` redémarre, `react-dashboard-journal-numerique` perd temporairement la connectivité.
Le `depends_on: strapi-journal-numerique` dans docker-compose garantit l'ordre de démarrage.
En cas d'erreur 401, l'utilisateur est automatiquement redirigé vers `/connexion`.

---

## 7. Rollback

```bash
# Lister les images disponibles
docker images ghcr.io/theophile67446/react-dashboard-journal-numerique

# Tagger une ancienne image comme "latest" si nécessaire
docker tag ghcr.io/theophile67446/react-dashboard-journal-numerique:<ANCIEN_TAG> \
           ghcr.io/theophile67446/react-dashboard-journal-numerique:latest

# Redémarrer avec l'ancienne image
cd /opt/ct
docker compose up -d --no-deps --force-recreate react-dashboard-journal-numerique
```

---

## 8. Commandes utiles

```bash
# Logs en temps réel
docker compose -f /opt/ct/docker-compose.yml logs -f react-dashboard-journal-numerique

# Entrer dans le container
docker compose -f /opt/ct/docker-compose.yml exec react-dashboard-journal-numerique sh

# Variables d'environnement dans le container
docker compose -f /opt/ct/docker-compose.yml exec react-dashboard-journal-numerique env | grep -E "STRAPI|SESSION|NODE"

# Tester la connectivité interne vers strapi-journal-numerique
docker compose -f /opt/ct/docker-compose.yml exec react-dashboard-journal-numerique \
  wget -qO- http://strapi-journal-numerique:1337/admin/users/me --header="Authorization: Bearer TEST" 2>&1 | head -5

# Redémarrer sans rebuild
docker compose -f /opt/ct/docker-compose.yml restart react-dashboard-journal-numerique
```

---

## 9. Tableau de bord des services VPS après déploiement

| Service | URL | Port conteneur |
|---|---|---|
| next-journal-numerique (blog) | `https://srv1603650.hstgr.cloud:444` | 3000 |
| strapi-journal-numerique (Strapi API/Admin) | `https://srv1603650.hstgr.cloud:1338` | 1337 |
| Admin CT (ancienne interface) | `https://srv1603650.hstgr.cloud:445` | 3001 |
| **react-dashboard-journal-numerique (cette app)** | **`https://srv1603650.hstgr.cloud:446`** | 3000 |
| Front Abonnement | `https://srv1603650.hstgr.cloud:443` | 3000 |
| strapi-abonnement-numerique (Strapi) | `https://srv1603650.hstgr.cloud:1337` | 1337 |
