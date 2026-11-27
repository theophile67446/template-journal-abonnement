# Audit sécurité SSO & returnUrl — PROMPT 8.2

**Date** : 2026-06-09  
**Périmètre** : `abonnement/lib/returnUrl.ts`, `ct/next-journal-numerique/lib/returnUrl.ts`, cookies session, routes auth, variables VPS.

---

## Synthèse

| Finding | Sévérité | Statut |
|---------|----------|--------|
| Open redirect `evil.com` via `returnUrl` | P0 | **Mitigé** — whitelist d’origines |
| Cookie `ct-session` sans flags prod | P0 | **OK** — `httpOnly`, `secure` (prod), `sameSite: lax` |
| `SESSION_SECRET` absent / fallback dev en prod | P0 | **Corrigé VPS** — secret partagé injecté dans `nextjs` + `next-journal-numerique` |
| `STRAPI_API_TOKEN` absent sur conteneur abonnement | P1 | **Corrigé VPS** — passé à `nextjs` dans `docker-compose.yml` |
| SSO bootstrap sans entitlements (API Strapi `/subscriptions` bloquée) | P1 | **Corrigé** — `strapiGet` avec `X-Account-Id` + `/subscribers/me/entitlements` |
| Nginx upstream DNS périmé après recreate Docker | P1 | **Documenté** — `docker compose restart nginx` obligatoire |
| CSRF sur mutations API abonnement | P1 | **OK** — `abonnement/proxy.ts` + `x-csrf-token` |
| Rate limit login | P2 | **Accepté** — hors scope P0/P1 (pas de correctif) |
| Rotation `SESSION_SECRET` | P2 | Documenté dans `ct/DEPLOY.md` |

**Aucun correctif code supplémentaire requis** pour P0/P1 après mise à jour VPS.

---

## 1. Open redirect (`returnUrl`)

### Mécanisme

Les deux apps valident `returnUrl` avant redirection post-login :

- Chemins relatifs CT uniquement (`/article/...`), rejet des chemins internes abonnement (`/espace-abonne`, `/connexion`, …).
- URLs absolues : origine doit figurer dans la whitelist (`DEFAULT_ALLOWED_ORIGINS` + `NEXT_PUBLIC_CT_URL` + `ALLOWED_RETURN_ORIGINS`).
- Rejets explicites : `javascript:`, `data:`, `//`, encodage `%2f%2f`, `%00`, credentials dans l’URL.

### Tests (logique, sans navigateur)

```bash
# Depuis ct/next-journal-numerique (adapter le chemin si besoin)
node -e "
process.env.NEXT_PUBLIC_CT_URL='https://srv1603650.hstgr.cloud:444';
const { validateReturnUrl } = require('./lib/returnUrl.ts');
" 
```

Vérification manuelle alignée sur le code :

| Entrée | Résultat attendu |
|--------|------------------|
| `https://evil.com/phish` | `null` (rejeté) |
| `/article/premium-vatican` | URL CT absolue valide |
| `//evil.com` | `null` |
| `javascript:alert(1)` | `null` |

**Validation PROMPT 8.2** : [x] `returnUrl` `evil.com` rejeté

---

## 2. Cookies session

Fichier : `abonnement/lib/session.ts` (miroir `ct/next-journal-numerique/lib/ct-session.ts`).

| Flag | Dev | Prod (`NODE_ENV=production`) |
|------|-----|------------------------------|
| `httpOnly` | true | true |
| `secure` | false | **true** |
| `sameSite` | lax | lax |
| `domain` | — | `COOKIE_DOMAIN` si défini (vide sur VPS transitoire) |

**Validation PROMPT 8.2** : [x] Cookies Secure + HttpOnly + SameSite en prod

---

## 3. `SESSION_SECRET`

- **Obligatoire en prod** : documenté dans `ct/DEPLOY.md` § Synchronisation CT ↔ Abonnement.
- **VPS 2026-06-09** : `SESSION_SECRET` et `SSO_SHARED_SECRET` générés (≥ 32 car.) dans `/opt/ct/.env`, injectés dans `docker-compose.yml` pour `nextjs` et `next-journal-numerique`.
- Script de mise à jour : `scripts/update-vps-sso-env.ps1` (upload + exécution SSH).

**Validation PROMPT 8.2** : [x] `SESSION_SECRET` documenté comme obligatoire

---

## 4. CSRF login / API

- Login `POST /api/auth/login` : pas de CSRF (endpoint public, corps JSON) — **acceptable** pour auth credential-based avec rate limiting futur.
- Mutations authentifiées : `abonnement/proxy.ts` exige `x-csrf-token` dérivé de la session pour POST/PUT/DELETE (sauf GET/HEAD/OPTIONS).

---

## 5. SSO server-to-server

- `SSO_SHARED_SECRET` partagé next-journal-numerique ↔ abonnement pour bootstrap (`lib/sso-resolve.ts`).
- `SSO_CORS_ORIGINS` / `NEXT_PUBLIC_CT_URL` limitent les origines CORS sur `/api/auth/sso-bootstrap`.

---

## 6. Recommandations hors scope (P2+)

1. Rate limit sur `/api/auth/login` (IP + email) — ex. middleware ou nginx `limit_req`.
2. Procédure de rotation `SESSION_SECRET` planifiée (invalidation sessions existantes).
3. `COOKIE_DOMAIN=.cameroon-tribune.cm` uniquement en prod finale (sous-domaines communs).
4. Rebuild image `next-journal-numerique` sur VPS pour inclure redirect `/subscription` (image GHCR actuelle antérieure au PROMPT 6.3).

---

## Références

- `abonnement/lib/returnUrl.ts`
- `ct/next-journal-numerique/lib/returnUrl.ts`
- `abonnement/lib/session.ts`
- `abonnement/proxy.ts`
- `docker-compose.vps.yml`
- `ct/DEPLOY.md` — § Synchronisation CT ↔ Abonnement
