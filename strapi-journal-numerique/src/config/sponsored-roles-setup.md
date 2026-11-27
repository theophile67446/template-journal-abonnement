# CT-DOC-SPONSOR-001 §M11.1 — Configuration des rôles Strapi

## Rôles à créer dans Strapi Admin → Settings → Users & Permissions → Roles

### 1. Rôle `regie` (Régie publicitaire)

**Accès complet au module sponsoring — lecture + écriture, sans accès aux réglages système.**

Permissions à activer :

| Collection              | find | findOne | create | update | delete |
|-------------------------|------|---------|--------|--------|--------|
| Advertiser              | ✓    | ✓       | ✓      | ✓      | ✓      |
| Sponsored Campaign      | ✓    | ✓       | ✓      | ✓      | ✗      |
| Sponsored Analytics Ev. | ✓    | ✓       | ✗      | ✗      | ✗      |
| Sponsored Analytics Day.| ✓    | ✓       | ✓      | ✓      | ✗      |
| Sponsored Lifecycle Log | ✓    | ✓       | ✗      | ✗      | ✗      |
| Sponsored Reboost       | ✓    | ✓       | ✓      | ✗      | ✗      |
| Ad Package              | ✓    | ✓       | ✗      | ✗      | ✗      |
| Article                 | ✓    | ✓       | ✗      | ✓      | ✗      |

### 2. Rôle `redacteur` (Rédacteur)

**Lecture seule sur les données sponsoring (pour consultation dans ArticleForm).**

| Collection              | find | findOne | create | update | delete |
|-------------------------|------|---------|--------|--------|--------|
| Advertiser              | ✓    | ✓       | ✗      | ✗      | ✗      |
| Sponsored Campaign      | ✓    | ✓       | ✗      | ✗      | ✗      |
| Sponsored Analytics Ev. | ✓    | ✓       | ✗      | ✗      | ✗      |
| Sponsored Analytics Day.| ✓    | ✓       | ✗      | ✗      | ✗      |
| Sponsored Lifecycle Log | ✓    | ✓       | ✗      | ✗      | ✗      |
| Sponsored Reboost       | ✓    | ✓       | ✗      | ✗      | ✗      |
| Article                 | ✓    | ✓       | ✗      | ✓      | ✗      |

### 3. Rôle `Public` (non authentifié)

**Seule la route collect est publique.**

| Endpoint                              | Accès |
|---------------------------------------|-------|
| POST /api/sponsored-analytics/collect | ✓     |
| Toutes les autres routes sponsoring   | ✗     |

> Cette route est protégée applicativement par :
> - Vérification de l'origine (`NEXT_PUBLIC_FRONT_URL`)
> - Rate limit par `sessionId` (60 événements/min)
> - Validation que la campagne est active

## Implémentation middleware

Le middleware `global::sponsored-auth` (`src/middlewares/sponsored-auth.ts`) :
- Vérifie `ctx.state.user.role.type` (Users & Permissions JWT)
- Accepte aussi `ctx.state.isAuthenticatedAdmin` (token panel admin Strapi)
- Retourne 401 si non authentifié, 403 si rôle insuffisant
- Les rôles autorisés sont configurables par route via `config: { roles: [...] }`

## Référence dans les routes

```typescript
// Lecture (regie + super_admin + redacteur)
middlewares: [{ name: 'global::sponsored-auth', config: { roles: ['super_admin', 'regie', 'redacteur'] } }]

// Écriture (regie + super_admin)
middlewares: [{ name: 'global::sponsored-auth', config: { roles: ['super_admin', 'regie'] } }]

// Super admin uniquement
middlewares: [{ name: 'global::sponsored-auth', config: { roles: ['super_admin'] } }]
```

## Routes appliquées (§M11.1)

| Route                                    | Méthode | Rôles                              |
|------------------------------------------|---------|------------------------------------|
| /api/sponsored-campaigns                 | GET     | super_admin, regie, redacteur      |
| /api/sponsored-campaigns                 | POST    | super_admin, regie                 |
| /api/sponsored-campaigns/:id             | GET     | super_admin, regie, redacteur      |
| /api/sponsored-campaigns/:id             | PUT     | super_admin, regie                 |
| /api/sponsored-campaigns/:id             | DELETE  | super_admin, regie                 |
| /api/sponsored-campaigns/run-lifecycle   | POST    | admin scope (token Strapi admin)   |
| /api/sponsored-campaigns/:id/reboost     | POST    | super_admin, regie                 |
| /api/sponsored-analytics-events          | GET     | super_admin, regie, redacteur      |
| /api/sponsored-analytics-events          | POST    | super_admin, regie                 |
| /api/sponsored-analytics-events/:id      | GET     | super_admin, regie, redacteur      |
| /api/sponsored-analytics/collect         | POST    | **PUBLIC** (rate-limited)          |
| /api/sponsored-analytics-dailies         | GET     | super_admin, regie, redacteur      |
| /api/sponsored-analytics-dailies         | POST    | super_admin, regie                 |
| /api/sponsored-analytics-dailies         | DELETE  | super_admin uniquement             |
| /api/sponsored-lifecycle-logs            | GET     | super_admin, regie, redacteur      |
| /api/sponsored-lifecycle-logs            | POST    | super_admin uniquement             |
| /api/advertisers                         | GET     | super_admin, regie, redacteur      |
| /api/advertisers                         | POST    | super_admin, regie                 |
| /api/advertisers/:id                     | PUT     | super_admin, regie                 |
| /api/advertisers/:id                     | DELETE  | super_admin, regie                 |
| /api/sponsored-reboosts                  | GET     | super_admin, regie, redacteur      |
| /api/sponsored-reboosts/:id/reboost      | POST    | super_admin, regie                 |
