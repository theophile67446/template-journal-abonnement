# Guides de déploiement — Plateforme CT

Dossier de référence pour les déploiements sur le VPS `srv1603650.hstgr.cloud`.

## Fichiers

| Fichier | Description |
|---|---|
| `react-dashboard-journal-numerique.md` | Guide complet : local + VPS, première fois + mises à jour |
| `react-dashboard-journal-numerique.docker-compose.yml` | Snippet service à insérer dans `/opt/ct/docker-compose.yml` |
| `react-dashboard-journal-numerique.nginx.conf` | Bloc nginx à ajouter dans `/opt/ct/nginx.conf` (port 446) |

## Guide rapide — mettre à jour react-dashboard-journal-numerique sur le VPS

```bash
ssh root@srv1603650.hstgr.cloud

cd /tmp/react-dashboard-journal-numerique && git pull

docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  -t ghcr.io/theophile67446/react-dashboard-journal-numerique:latest .

cd /opt/ct
docker compose up -d --no-deps --force-recreate react-dashboard-journal-numerique
docker image prune -f
docker compose logs --tail=20 react-dashboard-journal-numerique
```

## État des services VPS

| Service | URL | Statut |
|---|---|---|
| next-journal-numerique | `https://srv1603650.hstgr.cloud:444` | déployé |
| strapi-journal-numerique Strapi | `https://srv1603650.hstgr.cloud:1338` | déployé |
| Abonnement | `https://srv1603650.hstgr.cloud:443` | déployé |
| strapi-abonnement-numerique | `https://srv1603650.hstgr.cloud:1337` | déployé |
| **react-dashboard-journal-numerique** | **`https://srv1603650.hstgr.cloud:446`** | **à déployer** |
