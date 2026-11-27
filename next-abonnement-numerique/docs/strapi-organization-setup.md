# Strapi — Content-type `organization` (Phase 1 B2B)

Le schéma est défini dans le dépôt **`backend/`** (Strapi 5.45). Après modification, reconstruire et redéployer Strapi Cloud (ou `npm run build` en local).

## 1. Fichiers backend (déjà dans le repo)

| Élément | Chemin |
|---------|--------|
| CT `organization` | `backend/src/api/organization/content-types/organization/schema.json` |
| Relation abonné | `backend/src/api/subscriber/content-types/subscriber/schema.json` → `organization` |
| Sync `company` | `backend/src/utils/organization-link.ts` + lifecycles / controllers |
| Inscription | `backend/src/api/auth/controllers/auth.ts` → `organizationId` |
| Migration | `backend/scripts/migrate-companies-to-organizations.js` |
| API migration | `POST /api/organizations/migrate-companies` (header `x-account-type: admin`) |

## 2. Champs `organization`

| Champ | Type | Notes |
|-------|------|--------|
| `name` | string (required) | Raison sociale |
| `legalName` | string | Optionnel |
| `category` | enum | `entreprise`, `institution`, `organisation_internationale` |
| `email`, `phone`, `address`, `taxId`, `notes` | | Contact / interne |
| `isActive` | boolean | Default `true` |
| `deletedAt` | datetime | Corbeille |
| `subscribers` | relation oneToMany | Inverse de `subscriber.organization` |

## 3. Extension `subscriber`

| Champ | Type |
|-------|------|
| `organization` | manyToOne → `organization` |
| `company` | string (dénormalisé = nom org) |

## 4. Déploiement production

| Cible | Mécanisme |
|-------|-----------|
| **Strapi (VPS)** | Push sur `strapi-abonnement-numerique` → GitHub Actions `Deploy Strapi → VPS` (image Docker + `docker compose up strapi`) |
| **Strapi Cloud** | `cd backend && npx strapi login && npm run deploy` (token CLI requis) |
| **Next.js (VPS)** | `powershell scripts/deploy-nextjs-vps.ps1` après `npm run build` |

Après déploiement Strapi, vérifier :

```bash
curl -s "https://VOTRE_STRAPI/api/organizations?pagination[pageSize]=1"
```

Réponse attendue : HTTP **200** avec `"data": []` ou une liste (pas `404 Not Found`).

## 5. Déploiement local

```bash
cd backend
npm run build
npm run develop
```

Vérification :

```bash
curl -H "Authorization: Bearer $STRAPI_API_TOKEN" \
  "$STRAPI_URL/api/organizations?pagination[pageSize]=1"
```

## 6. Migration `company` → organisations

**Dry-run :**

```bash
cd backend
npm run migrate:organizations:dry
```

**Exécution :**

```bash
npm run migrate:organizations
```

Depuis l’admin Next.js (session admin) :

```http
POST /api/admin/organizations/migrate-companies?dryRun=1
```

## 7. Permissions token API (Strapi Cloud)

Pour `STRAPI_API_TOKEN` : CRUD sur `organization`, update `subscriber` (relation).

## 8. Next.js

L’app charge `/organizations`, lie les abonnés via `organizationId`, UI admin `/admin/organisations`.
