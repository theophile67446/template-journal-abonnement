# Guides de déploiement — Plateforme CT

Dossier de référence pour les déploiements sur le VPS `srv1603650.hstgr.cloud`.

## Fichiers

| Fichier | Description |
|---|---|
| `custom-back-ct.md` | Guide complet : local + VPS, première fois + mises à jour |
| `custom-back-ct.docker-compose.yml` | Snippet service à insérer dans `/opt/ct/docker-compose.yml` |
| `custom-back-ct.nginx.conf` | Bloc nginx à ajouter dans `/opt/ct/nginx.conf` (port 446) |

## Guide rapide — mettre à jour custom-back-ct sur le VPS

```bash
ssh root@srv1603650.hstgr.cloud

cd /tmp/custom-back-ct && git pull

docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  -t ghcr.io/theophile67446/custom-back-ct:latest .

cd /opt/ct
docker compose up -d --no-deps --force-recreate custom-back-ct
docker image prune -f
docker compose logs --tail=20 custom-back-ct
```

## État des services VPS

| Service | URL | Statut |
|---|---|---|
| Front CT | `https://srv1603650.hstgr.cloud:444` | déployé |
| Back CT Strapi | `https://srv1603650.hstgr.cloud:1338` | déployé |
| Abonnement | `https://srv1603650.hstgr.cloud:443` | déployé |
| Back Abonnement | `https://srv1603650.hstgr.cloud:1337` | déployé |
| **Custom Back CT** | **`https://srv1603650.hstgr.cloud:446`** | **à déployer** |
