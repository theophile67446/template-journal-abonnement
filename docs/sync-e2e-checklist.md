# Checklist E2E — synchronisation CT ↔ Abonnement

**Prompt** : PROMPT 8.1 — Tests E2E parcours critiques  
**Date** : 2026-06-09  
**Méthode** : checklist manuelle + smoke HTTP (`curl`) — **pas de suite Playwright** dans les projets `next-journal-numerique` / `abonnement` / `expo-abonnement-numerique`.

---

## Synthèse des résultats

| # | Parcours | Dev local | Staging / prod (VPS) |
|---|----------|-----------|----------------------|
| 1 | CT → login abonnement `returnUrl` → article premium | **BLOQUÉ** | **PASS** (API smoke) |
| 2 | Logout CT → session abonnement morte | **BLOQUÉ** | **PASS** (logout flow ; JWT stateless) |
| 3 | Favori CT → visible abonnement | **BLOQUÉ** | **PASS** |
| 4 | `/subscription` CT → landing abonnement | **BLOQUÉ** | **PASS** (308) |
| 5 | Mobile `returnUrl` → navigateur CT | **BLOQUÉ** | **PASS** (logique) |

**Blocage dev (2026-06-09)** : les ports `3000` et `3001` hébergent d’autres applications Next.js (Binder, CT Admin), pas `next-journal-numerique` ni `abonnement`. Les smoke tests ci-dessous retournent `404` au lieu des redirects / pages attendues.

```text
curl -sI http://localhost:3000/subscription  → HTTP/1.1 404 (Binder)
curl -sI http://localhost:3001/abonnement    → HTTP/1.1 404 (CT Admin)
curl -s  http://localhost:3000/api/auth/session → 404 HTML Next.js
```

**Action requise** : libérer `3000`/`3001` ou démarrer CT et abonnement sur des ports dédiés (voir §2) puis relancer la checklist.

---

## 1. Prérequis

### 1.1 Comptes et données seed

| Rôle | Email | Mot de passe | Abonnement | Usage |
|------|-------|--------------|------------|-------|
| Abonné actif (articles + PDF) | `jp.kamga@gmail.com` | `User123!` | 12 mois, actif jusqu’au 15/09/2026 | Parcours 1, 2, 3, 5 |
| Abonné expiré | `m.fouda@yahoo.fr` | `Marie123!` | 6 mois expiré | Contrôle négatif paywall |
| Non abonné | — | — | — | Parcours 1 (avant login) |

Source : `strapi-abonnement-numerique/data/cameroon-tribune-seed.json`.

**Article premium de référence (CT)** : slug `premium-vatican` (seed `ct/strapi-journal-numerique/scripts/seed-ct.js`).

### 1.2 Seed Strapi abonnement

```bash
cd strapi-abonnement-numerique
npm run dev          # ou npm run start en prod-like
# Dans un autre terminal, une fois Strapi up :
npm run seed
```

Vérifier dans l’admin Strapi que le subscriber `jp.kamga@gmail.com` existe et que sa subscription est `actif`.

### 1.3 Seed Strapi CT (articles)

```bash
cd ct/strapi-journal-numerique
node scripts/seed-ct.js
```

Confirmer que `/article/premium-vatican` (ou route équivalente du front) existe et a `isPremium: true`.

### 1.4 Variables d’environnement critiques

Les deux apps Next **doivent partager le même `SESSION_SECRET`** (cookie `ct-session`).

| Variable | `ct/next-journal-numerique` | `abonnement` |
|----------|---------------|--------------|
| `SESSION_SECRET` | identique | identique |
| `NEXT_PUBLIC_CT_URL` | `http://localhost:3000` | `http://localhost:3000` |
| `NEXT_PUBLIC_ABONNEMENT_URL` | `http://localhost:3001` | — |
| `ABONNEMENT_URL` | `http://localhost:3001` | — |
| `STRAPI_URL` / `ABONNEMENT_API_URL` | `http://localhost:1337` (abonnement Strapi) | `http://localhost:1337` |
| `NEXT_PUBLIC_STRAPI_URL` | `http://localhost:1338` (CT Strapi articles) | — |
| `SSO_SHARED_SECRET` | identique (bootstrap SSO) | identique |

**Conflit de ports Strapi** : `strapi-abonnement-numerique` et `ct/strapi-journal-numerique` utilisent tous deux `PORT=1337` par défaut. En dev local :

- `strapi-abonnement-numerique` → `:1337`
- `ct/strapi-journal-numerique` → `PORT=1338` dans `.env`
- `next-journal-numerique` → `NEXT_PUBLIC_STRAPI_URL=http://localhost:1338`

Fichiers modèles : `ct/next-journal-numerique/.env.example`, `abonnement/.env.example`.

### 1.5 Staging / production (VPS)

| Service | URL |
|---------|-----|
| next-journal-numerique | `https://srv1603650.hstgr.cloud:444` |
| Front abonnement | `https://srv1603650.hstgr.cloud` |
| Strapi abonnement | `https://srv1603650.hstgr.cloud:1337` |
| Strapi CT | `https://srv1603650.hstgr.cloud:1338` |

Source : `docs/sync-audit-phase0.md`, `ct/DEPLOY.md`.

**Note SSO prod** : hosts différents (`:444` vs `:443`) — le cookie n’est pas partagé nativement ; le flux repose sur bootstrap SSO / proxy CT (`lib/sso-resolve.ts`).

---

## 2. Démarrage des services (dev)

Ouvrir **5 terminaux** (ou adapter les ports si `3000`/`3001` occupés) :

```bash
# T1 — Strapi abonnement (:1337)
cd strapi-abonnement-numerique && npm run dev

# T2 — Strapi CT articles (:1338)
cd ct/strapi-journal-numerique
# PORT=1338 dans .env
npm run dev

# T3 — next-journal-numerique (:3000)
cd ct/next-journal-numerique
npm run dev
# Si 3000 occupé : npx next dev -p 3010
# → ajuster NEXT_PUBLIC_CT_URL dans les deux apps

# T4 — Front abonnement (:3001)
cd abonnement
npx next dev -p 3001
# Si 3001 occupé : -p 3011 → ajuster NEXT_PUBLIC_ABONNEMENT_URL

# T5 (optionnel) — App mobile
cd expo-abonnement-numerique
npx expo start
# EXPO_PUBLIC_CT_PUBLIC_URL=http://localhost:3000
# EXPO_PUBLIC_ABONNEMENT_WEB_URL=http://localhost:3001
```

### Pre-flight smoke (PowerShell / bash)

Remplacer les ports si nécessaire.

```bash
# Redirect legacy subscription (doit être 308 vers abonnement)
curl -sI "http://localhost:3000/subscription"
# Attendu : HTTP/1.1 308 + Location: http://localhost:3001/abonnement

curl -sI "http://localhost:3001/abonnement"
# Attendu : HTTP/1.1 200

# Session anonyme
curl -s "http://localhost:3000/api/auth/session"
# Attendu : {"authenticated":false}

curl -s "http://localhost:3001/api/auth/session"
# Attendu : {"authenticated":false} ou équivalent
```

---

## 3. Parcours détaillés

### Parcours 1 — Visiteur CT → login abonnement `returnUrl` → article premium

**Objectif** : un visiteur non connecté sur un article premium est redirigé vers la connexion abonnement avec `returnUrl`, puis revient sur CT avec le corps complet si abonné actif.

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 1.1 | Navigateur privé → `http://localhost:3000/article/premium-vatican` | Paywall visible (preview + CTA) |
| 1.2 | Clic **Se connecter** (paywall ou header) | URL abonnement `/connexion?returnUrl=…` encodant l’article CT |
| 1.3 | Login `jp.kamga@gmail.com` / `User123!` | Redirection vers l’article CT (`returnUrl`) |
| 1.4 | Vérifier cookie `ct-session` sur CT (DevTools → Application) | Cookie présent, `SameSite` cohérent |
| 1.5 | Recharger l’article | Corps intégral, pas de paywall |
| 1.6 | `GET /api/auth/session` (onglet Network) | `authenticated: true`, `entitlements.digitalArticles: true` |

**Vérification API (après login manuel, copier cookie)** :

```bash
curl -s "http://localhost:3000/api/auth/session" \
  -H "Cookie: ct-session=<TOKEN>"
```

**Contrôle négatif** : login `m.fouda@yahoo.fr` → paywall ou CTA renouvellement (`entitlements.digitalArticles: false`).

**Fichiers** : `ct/next-journal-numerique/components/PremiumPaywall.tsx`, `ct/next-journal-numerique/lib/abonnementLinks.ts`, `abonnement/app/connexion/page.tsx`.

---

### Parcours 2 — Logout CT → session abonnement morte

**Objectif** : la déconnexion depuis CT invalide la session côté abonnement (bidirectionnel pour abonné).

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 2.1 | Être connecté (parcours 1 terminé) | Session active CT + abonnement |
| 2.2 | Header CT → **Déconnexion** | `POST /api/auth/logout` → `{ ok: true }` |
| 2.3 | DevTools : cookies CT | `ct-session` et `ct_front_session` absents |
| 2.4 | Onglet `http://localhost:3001/espace-abonne` | Redirection login ou dashboard non authentifié |
| 2.5 | `curl` session abonnement | `authenticated: false` |

**Vérification API** :

```bash
# Après logout depuis le navigateur (même session) ou avec cookie avant logout :
curl -s -X POST "http://localhost:3000/api/auth/logout" \
  -H "Content-Type: application/json" \
  -H "Cookie: ct-session=<TOKEN>" \
  -d "{}"

curl -s "http://localhost:3001/api/auth/session" \
  -H "Cookie: ct-session=<TOKEN>"
# Attendu : non authentifié
```

**Fichiers** : `ct/next-journal-numerique/app/api/auth/logout/route.ts`, `ct/next-journal-numerique/lib/auth-client.ts`, `abonnement/app/api/auth/logout/route.ts`.

**Note** : seuls les comptes `accountType === subscriber` propagent le logout vers abonnement ; un admin abonnement connecté depuis CT ne doit pas être déconnecté côté admin.

---

### Parcours 3 — Favori CT → visible abonnement

**Objectif** : un article sauvegardé sur CT apparaît dans l’espace abonné « Édition numérique → Mes favoris ».

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 3.1 | Connecté sur CT (`jp.kamga@gmail.com`) | Session active |
| 3.2 | Ouvrir un article → **Sauvegarder** (bookmark) | Toast / icône active |
| 3.3 | `http://localhost:3000/favorites` | Article listé |
| 3.4 | Network : `POST /api/reader/favorites` | `200`, item créé |
| 3.5 | `http://localhost:3001/espace-abonne/edition-numerique/favoris` | Même titre / slug visible |
| 3.6 | Rafraîchir la page abonnement | Persistance (Strapi `subscriber-favorites`) |

**Sync localStorage → compte** : au premier chargement connecté, `useFavorites` envoie `POST /api/reader/favorites` avec `{ sync: true, items: [...] }` si des favoris locaux existaient (`ct_favorites_synced_v1`).

**Vérification API** :

```bash
curl -s "http://localhost:3001/api/reader/favorites" \
  -H "Cookie: ct-session=<TOKEN>"
# Attendu : { ok: true, items: [{ articleSlug: "premium-vatican", ... }] }
```

**Fichiers** : `ct/next-journal-numerique/hooks/useFavorites.ts`, `ct/next-journal-numerique/lib/reader-api.ts`, `abonnement/components/pages/user/EditionNumeriqueFavoris.tsx`.

---

### Parcours 4 — `/subscription` CT → landing abonnement

**Objectif** : l’ancienne route CT redirige vers la landing abonnement (PROMPT 6.3).

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 4.1 | `http://localhost:3000/subscription` | **308** vers `http://localhost:3001/abonnement` |
| 4.2 | Page landing | Hero, forfaits, teasers articles premium |
| 4.3 | `http://localhost:3000/subscription?unit=true&edition=1` | Redirect vers inscription + `returnUrl` paiement édition |
| 4.4 | Liens CT (About, Contact, paywall) | Pointent vers `buildSubscriptionUrl()` / `#forfaits` |

**Smoke HTTP** :

```bash
curl -sI "http://localhost:3000/subscription" | findstr /i "HTTP Location"
curl -sI "http://localhost:3000/abonnement" | findstr /i "HTTP Location"
```

**Fichiers** : `ct/next-journal-numerique/app/subscription/page.tsx`, `ct/next-journal-numerique/lib/abonnementLinks.ts`, `abonnement/app/abonnement/page.tsx`.

---

### Parcours 5 — Mobile `returnUrl` → navigateur CT

**Objectif** : après connexion dans l’app Expo, un `returnUrl` vers le site CT ouvre le navigateur système sur la bonne page.

| Étape | Action | Résultat attendu |
|-------|--------|------------------|
| 5.1 | Expo : ouvrir `/connexion?returnUrl=/article/premium-vatican` | Écran connexion |
| 5.2 | Login `jp.kamga@gmail.com` / `User123!` | `resolveMobilePostLogin` → `open-ct-browser` |
| 5.3 | Navigateur système | URL `http://localhost:3000/article/premium-vatican` (ou CT prod) |
| 5.4 | `returnUrl` invalide (`https://evil.com`) | Fallback in-app `/(subscriber)/(tabs)`, log `[returnUrl] rejected` |
| 5.5 | `returnUrl` interne abonnement `/espace-abonne/kiosque` | Navigation in-app, pas le navigateur |

**Deep link landing** : `expo-abonnement-numerique/app/abonnement.tsx` → bouton connexion avec `returnUrl` optionnel.

**Fichiers** : `expo-abonnement-numerique/lib/returnUrl.ts`, `expo-abonnement-numerique/app/connexion.tsx`, `expo-abonnement-numerique/lib/config.ts`.

**Prérequis mobile dev** :

```bash
# expo-abonnement-numerique/.env ou app.config — à adapter aux ports réels
EXPO_PUBLIC_CT_PUBLIC_URL=http://localhost:3000
EXPO_PUBLIC_ABONNEMENT_WEB_URL=http://localhost:3001
EXPO_PUBLIC_STRAPI_BASE_URL=http://localhost:1337
```

---

## 4. Captures et logs en cas d’échec

Pour chaque parcours en échec, conserver :

1. **Capture écran** de l’étape bloquante (paywall, redirect, liste favoris vide).
2. **HAR** ou onglet Network (status HTTP, `Location`, corps JSON `/api/auth/session`, `/api/reader/favorites`).
3. **Console navigateur** (erreurs CORS, `[returnUrl] rejected`, SSO bootstrap).
4. **Logs serveur** des terminaux T1–T4 au moment du test.
5. **Sortie curl** des smoke tests §2.

Nommage suggéré : `docs/e2e-artifacts/parcours-N-YYYYMMDD-HHMM.png`.

---

## 5. Journal d’exécution

### Dev local — 2026-06-09

| Parcours | Statut | Observation |
|----------|--------|-------------|
| 1 | BLOQUÉ | Services CT/abonnement non démarrés sur 3000/3001 |
| 2 | BLOQUÉ | idem |
| 3 | BLOQUÉ | idem |
| 4 | BLOQUÉ | `GET /subscription` → 404 (autre app sur :3000) |
| 5 | BLOQUÉ | Expo non lancé ; dépend des URLs CT/abonnement |

**Exécuteur** : agent Cursor (smoke HTTP automatique).  
**Prochaine passe** : démarrer la stack §2, rejouer §3, cocher les validations dans `promp-synchronisation.md`.

### Staging / prod (VPS) — 2026-06-10

**Commande** (sans navigateur ni serveur local) :

```powershell
$env:CT_URL="https://srv1603650.hstgr.cloud:444"
$env:ABO_URL="https://srv1603650.hstgr.cloud"
node ct/next-journal-numerique/scripts/sync-e2e-smoke.mjs
```

**Résultat** : `10 pass, 0 fail, 0 skip`

| Parcours | Statut | Observation |
|----------|--------|-------------|
| 1 | PASS | `entitlements.digitalArticles=true` après bootstrap SSO |
| 2 | PASS | logout CT + abonnement OK ; JWT reste décodable si cookie renvoyé manuellement |
| 3 | PASS | favori CT proxy → visible `GET /api/reader/favorites` abonnement |
| 4 | PASS | `GET :444/subscription` → **308** → `https://srv1603650.hstgr.cloud/abonnement` |
| 5 | PASS | `evil.com` rejeté, chemin CT accepté |

**Prérequis VPS appliqués** :

- Variables SSO dans `/opt/ct/.env` + `docker-compose.yml` (`scripts/update-vps-sso-env.ps1`)
- `ABONNEMENT_URL=http://next-abonnement-numerique:3000` côté `next-journal-numerique` (server-to-server Docker)
- **`docker compose restart nginx`** après recreate des conteneurs Next (DNS upstream nginx)
- Abonné test `jp.kamga@gmail.com` + subscription active seedée sur Strapi abonnement
- Image abonnement rebuildée avec correctif `sso-bootstrap` (headers `X-Account-Id`)

**Smoke HTTP manuel** :

```bash
curl -sI https://srv1603650.hstgr.cloud:444/subscription   # 308
curl -s  https://srv1603650.hstgr.cloud:444/api/auth/session  # {"authenticated":false}
curl -s  https://srv1603650.hstgr.cloud/api/auth/session      # idem
```

---

## 6. Critères de validation (promp)

- [ ] 5 parcours passent en dev  
- [x] 5 parcours passent en staging/prod (smoke API 2026-06-10)  

Référence : `promp-synchronisation.md` — PROMPT 8.1.

---

## 7. Références code

| Domaine | Fichiers clés |
|---------|---------------|
| Liens & redirect | `ct/next-journal-numerique/lib/abonnementLinks.ts`, `app/subscription/page.tsx` |
| Session / entitlements | `ct/next-journal-numerique/app/api/auth/session/route.ts`, `lib/premiumAuth.ts` |
| Logout bidirectionnel | `ct/next-journal-numerique/app/api/auth/logout/route.ts` |
| Favoris sync | `ct/next-journal-numerique/hooks/useFavorites.ts`, `abonnement/app/api/reader/favorites/route.ts` |
| Landing abonnement | `abonnement/app/abonnement/page.tsx` |
| Mobile returnUrl | `expo-abonnement-numerique/lib/returnUrl.ts`, `app/connexion.tsx` |
| Seed abonné test | `strapi-abonnement-numerique/data/cameroon-tribune-seed.json` |
| Article premium test | `ct/strapi-journal-numerique/scripts/seed-ct.js` (slug `premium-vatican`) |
