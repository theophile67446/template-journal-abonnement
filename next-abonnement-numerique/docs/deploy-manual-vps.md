# Déploiement manuel (GitHub + VPS)

Les workflows GitHub Actions ne se déclenchent **plus au push**.  
Flux recommandé :

## 1. Pousser le code sur GitHub

```powershell
# Frontend
cd c:\Users\MN COMPUTERS\Documents\next-abonnement-numerique
git add .
git commit -m "votre message"
git push origin main

# Backend (dépôt séparé dans backend/)
cd backend
git add .
git commit -m "votre message"
git push origin main
```

Dépôts :

| Projet | Remote |
|--------|--------|
| Front | `theophile67446/next-abonnement-numerique` |
| Back | `theophile67446/strapi-abonnement-numerique` |

## 2. Déployer sur le VPS (une commande)

Depuis la racine du projet front :

```powershell
powershell -ExecutionPolicy Bypass -File scripts/deploy-vps-manual.ps1
```

Ce script :

1. `git push` front + back (sauf `-SkipGitPush`)
2. Envoie le **backend** sur le VPS, `docker build`, redémarre **strapi**
3. Build **Next.js** en local et déploie le bundle sur le VPS (`deploy-nextjs-vps.ps1`)

Options :

| Option | Effet |
|--------|--------|
| `-SkipGitPush` | Ne pas pousser sur GitHub |
| `-StrapiOnly` | Strapi seulement |
| `-NextOnly` | Next.js seulement |

## 3. Vérifications générales

- Site : https://srv1603650.hstgr.cloud  
- Admin org : https://srv1603650.hstgr.cloud/admin/organisations  
- API Strapi (interne VPS) : conteneur `ct-strapi-1`

```bash
ssh -i ~/.ssh/id_ed25519 root@72.61.138.149 "cd /opt/ct && docker compose ps && docker logs ct-strapi-1 --tail 20"
```

Variables **obligatoires** côté Next.js (VPS) : `STRAPI_URL`, `STRAPI_API_TOKEN` (sinon `/api/admin/organizations` échoue).

## 4. Après déploiement B2B (checklist)

Ordre recommandé : **Strapi d’abord**, puis **Next.js**.

| Étape | Action | Où |
|-------|--------|-----|
| 1 | Vérifier que Strapi démarre sans erreur de schéma | `docker logs ct-strapi-1` |
| 2 | Admin → **Organisations** → créer une org test | doit apparaître dans la liste |
| 3 | **Simuler migration** puis **Migrer depuis abonnés** | boutons sur la page Organisations |
| 4 | Admin → **Finances** → offres avec `billingType` org / sièges | selon `docs/organizations-b2b-roadmap.md` |
| 5 | Rattacher un abonné test : catégorie Entreprise + org + rôle `org_admin` | fiche abonné |
| 6 | Connexion abonné → **Organisation** (équipe, facturation) | `/espace-abonne/organisation` |
| 7 | Paiement scope **Organisation** (compte `org_admin` ou `billing`) | page abonnement |
| 8 | Analytics → onglet **Organisations B2B** | export CSV ARR |
| 9 | (Optionnel) Domaines e-mail sur une org + inscription test | auto-rattachement |

Tests locaux avant déploiement :

```powershell
npm run test:all
```

## 5. Dépannage rapide

| Symptôme | Cause probable | Action |
|----------|----------------|--------|
| « Organisation créée » mais liste vide | `STRAPI_API_TOKEN` manquant / schéma Strapi pas à jour | Redéployer Strapi ; vérifier `.env` Next |
| Erreur 400 à la création org | Champs Phase 4 absents sur Strapi Cloud | Redéployer backend avec schéma `organization` à jour |
| Espace org 403 pour un membre | Rôle ≠ `org_admin` / `billing` | Modifier `organizationRole` sur l’abonné |
| Quota appareils org | `deviceLimit` renseigné sur l’org | Pool partagé entre tous les membres |

## Workflows GitHub (optionnel)

Si besoin de relancer un build CI à la main : onglet **Actions** → **Run workflow** (déclenchement `workflow_dispatch`).
