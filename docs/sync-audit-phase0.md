# Audit Phase 0 — Auth & Session (CT ↔ Abonnement)

> **Prompt** : PROMPT 0.1 (`promp-synchronisation.md`)  
> **Date** : analyse lecture seule du code existant  
> **Objectif cible** : session partagée, utilisateur unique (`subscriber` strapi-abonnement-numerique), SSO CT ↔ abonnement

---

## 1. Synthèse exécutive

| Constat | Détail |
|---|---|
| **Table utilisateur** | Une seule source de vérité : `subscriber` / `admin-account` dans **strapi-abonnement-numerique** |
| **Sessions** | **Trois mécanismes parallèles** : `ct-session` (abonnement web), `ct_front_session` (next-journal-numerique), SecureStore mobile |
| **Secrets** | `SESSION_SECRET` **non aligné** par défaut entre abonnement et next-journal-numerique |
| **Login CT public** | `/connexion` next-journal-numerique = page **mock** (`Auth.tsx`) ; Header pointe vers cette page |
| **Login premium** | Seul flux CT **réel** : `PremiumLoginModal` → proxy Strapi direct (pas cookie abonnement) |
| **Statut abonnement** | next-journal-numerique : `accountStatus === "actif"` ; mobile : `deriveEffectiveSubscriptionStatus` sur collection `subscription` |
| **returnUrl** | **Absent** sur login abonnement ; seul `redirect` utilisé (invitations org) |

---

## 2. Tableau par projet

### 2.1 `strapi-abonnement-numerique/` (Strapi — port **1337** prod)

| Élément | Valeur actuelle |
|---|---|
| **Rôle auth** | API métier ; pas de cookie HTTP émis par Strapi |
| **Endpoint login** | `POST /api/auth/login` — `src/api/auth/controllers/auth.ts` |
| **Comptes** | `subscriber`, `admin-account` (collections custom, pas users-permissions) |
| **Réponse login abonné** | `{ ok, account: { id, name, email, category, accountStatus, subscription, expiry }, accountType, mustChangePassword }` |
| **Sécurité login** | Blacklist, verrouillage 5 échecs / 1 h, default password, codes reset, 2FA admin |
| **Auth API ultérieure** | `Bearer STRAPI_API_TOKEN` + `X-Account-Id` / `X-Account-Type` (middleware `auth-check.ts`) |
| **Abonnement réel** | Collection `subscription` + `subscription-offer` — **non renvoyée** dans la session next-journal-numerique |

**Écart vs session partagée** : Strapi authentifie mais ne pose pas de cookie navigateur ; les apps Next.js créent leurs propres sessions côté client.

---

### 2.2 `abonnement/` (Next.js — port **443** prod)

| Élément | Valeur actuelle |
|---|---|
| **Cookie** | `ct-session` |
| **Algorithme** | JWT **HS256** via `jose` (`lib/session.ts`) |
| **Durée** | **30 jours** ; refresh automatique si < 7 jours restants (`maybeRefreshSession`) |
| **Flags cookie** | `httpOnly`, `secure` (prod), `sameSite: lax`, `path: /` — **pas de `Domain` cross-subdomain** |
| **Secret** | `SESSION_SECRET` \|\| `STRAPI_API_TOKEN` \|\| `"ct-dev-secret-change-me"` (tronqué 64 chars) |
| **Payload** | `userId`, `email`, `accountType`, `role?`, `mustChangePassword?`, `organizationId?`, `organizationRole?` |

#### Routes auth (Next.js)

| Route | Méthode | Fichier | Comportement |
|---|---|---|---|
| `/api/auth/login` | POST | `app/api/auth/login/route.ts` | Proxy Strapi `/api/auth/login` ou fallback REST ; pose `ct-session` |
| `/api/auth/logout` | POST | `app/api/auth/logout/route.ts` | Efface `ct-session` |
| `/api/auth/session` | GET | `app/api/auth/session/route.ts` | Lit JWT ; retourne session |
| `/api/auth/session` | PATCH | idem | Remet `mustChangePassword: false` après changement mdp |
| `/api/auth/2fa/*` | — | `app/api/auth/2fa/` | TOTP admin |
| `/api/auth/signup/*` | — | `app/api/auth/signup/` | Inscription OTP |
| `/api/auth/csrf` | — | `app/api/auth/csrf/route.ts` | CSRF |

#### UI login

| Élément | Détail |
|---|---|
| **Page** | `app/connexion/page.tsx` → `components/pages/LoginPage.tsx` |
| **Flux post-login** | `mustChangePassword` → `/changer-mot-de-passe` ; admin → `/admin` ; abonné → `/espace-abonne` |
| **Param redirect** | `redirect` utilisé dans `app/invitation-organisation/[token]/page.tsx` uniquement |
| **returnUrl** | **Non implémenté** |
| **AppContext** | `contexts/AppContext.tsx` — `login()` appelle `POST /api/auth/login` avec `credentials: include` |

**Écart vs session partagée** : cookie limité au host abonnement ; CT ne reçoit pas `ct-session` ; pas de retour vers next-journal-numerique après login.

---

### 2.3 `ct/next-journal-numerique/` (Next.js — port **444** prod)

| Élément | Valeur actuelle |
|---|---|
| **Cookie** | `ct_front_session` (export `SESSION_COOKIE` dans `app/api/auth/login/route.ts`) |
| **Algorithme** | **HMAC-SHA256** sur JSON payload (pas JWT) — `createHmac` + base64url |
| **Durée** | **7 jours** (`SESSION_TTL_DAYS`) |
| **Flags cookie** | `httpOnly`, `secure` (prod), `sameSite: lax`, `path: /` — **pas de `Domain`** |
| **Secret** | `SESSION_SECRET` \|\| `"ct-front-dev-secret-change-in-production"` — **différent** de abonnement |
| **Payload** | `subscriberId`, `email`, `name`, `accountStatus`, `expiresAt` (timestamp ms) |

#### Routes auth (Next.js)

| Route | Méthode | Fichier | Comportement |
|---|---|---|---|
| `/api/auth/login` | POST | `app/api/auth/login/route.ts` | Appelle **`ABONNEMENT_API_URL`/api/auth/login** (Strapi **1337**, pas Next abonnement) ; crée `ct_front_session` |
| `/api/auth/session` | GET | `app/api/auth/session/route.ts` | Vérifie HMAC + expiry |
| `/api/auth/logout` | POST | `app/api/auth/logout/route.ts` | Supprime `ct_front_session` uniquement |

#### UI & navigation

| Élément | Détail |
|---|---|
| **Header connexion** | `components/Header.tsx` → `href="/connexion"` (lignes ~131, ~354) |
| **Page /connexion** | `app/connexion/page.tsx` → `src-pages/Auth.tsx` — **login simulé** (`setTimeout`, pas d'API) |
| **Hook session** | `lib/premiumAuth.ts` — `useSubscriberSession()` |
| **isSubscribed** | `subscriber?.accountStatus === "actif"` — **pas** vérification `subscription` active |

#### Variables d'environnement (observées)

| Variable | Usage | Défaut code |
|---|---|---|
| `ABONNEMENT_API_URL` | Login proxy → Strapi | `http://localhost:1337` |
| `NEXT_PUBLIC_ABONNEMENT_API_URL` | Éditions kiosque (`lib/hooks.ts`, `lib/strapi.ts`) | `localhost:1337` |
| `NEXT_PUBLIC_ABONNEMENT_URL` | Liens lecteur PDF | `http://localhost:3001` |
| `SESSION_SECRET` | Signature `ct_front_session` | secret dev distinct |
| `NEXT_PUBLIC_STRAPI_URL` | strapi-journal-numerique articles | `.env.example` : `localhost:1337` (strapi-journal-numerique en pratique **1338** prod) |

**Écart vs session partagée** : double session isolée ; logout CT n'affecte pas abonnement ; login Header ne mène pas à abonnement ; secret et durée différents.

---

### 2.4 `expo-abonnement-numerique/` (Expo)

| Élément | Valeur actuelle |
|---|---|
| **Cookie** | **Aucun** |
| **Stockage session** | `SecureStore` clé `ct.mobile.session` (`lib/storage.ts`) |
| **Structure** | `SessionState` : `accountId`, `accountType`, `email`, `mustChangePassword?` |
| **API base** | `EXPO_PUBLIC_STRAPI_BASE_URL` → défaut `https://srv1603650.hstgr.cloud:1337` |
| **Auth** | `POST /api/auth/login` **direct Strapi** (`lib/api.ts` `loginRequest`) |
| **Headers requêtes** | `Authorization: Bearer EXPO_PUBLIC_STRAPI_API_TOKEN` + `X-Account-Id` / `X-Account-Type` |
| **Logout** | `logoutRequest()` = **no-op** ; effacement local SecureStore seulement (`app-context.tsx`) |
| **2FA** | `verify2FARequest` → Strapi |

#### Statut abonnement mobile

| Élément | Détail |
|---|---|
| **Logique** | `lib/helpers.ts` — `deriveEffectiveSubscriptionStatus()`, `getActiveReadableSubscription()` |
| **Critères** | Dates `startDate` / `endDate`, statuts `actif` / `expiré` / `en_attente` / `suspendu` / `annulé` |
| **Source données** | `platform-state/bootstrap` → `subscriptions[]` |

**Écart vs session partagée** : pas de lien avec cookie web ; pas de returnUrl vers site CT ; logique abonnement **plus riche** que next-journal-numerique.

---

## 3. Flux `PremiumLoginModal` — trace bout en bout

```
┌─────────────────────────────────────────────────────────────────────────┐
│ 1. Article premium verrouillé                                           │
│    src-pages/Article.tsx                                                │
│    isLocked = article.isPremium && !isSubscribed && !sessionLoading     │
│    isSubscribed = accountStatus === "actif"  (premiumAuth.ts)           │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │ CTA « Se connecter »
                                ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ 2. Modal                                                                │
│    components/PremiumLoginModal.tsx                                     │
│    POST /api/auth/login  { email, password }                            │
│    Lien secondaire : ABONNEMENT_PORTAL (NEXT_PUBLIC_ABONNEMENT_URL)      │
└───────────────────────────────┬─────────────────────────────────────────┘
                                ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ 3. Route Next next-journal-numerique                                                  │
│    app/api/auth/login/route.ts                                          │
│    POST {ABONNEMENT_API_URL}/api/auth/login                             │
│         → strapi-abonnement-numerique Strapi :1337 (PAS abonnement Next :443)       │
│    accountType: "subscriber"                                            │
└───────────────────────────────┬─────────────────────────────────────────┘
                                ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ 4. Strapi auth                                                          │
│    strapi-abonnement-numerique/src/api/auth/controllers/auth.ts                     │
│    Vérifie subscriber, password, statuts, mustChangePassword           │
│    Retourne account.accountStatus (champ subscriber, pas subscription)  │
└───────────────────────────────┬─────────────────────────────────────────┘
                                ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ 5. Cookie next-journal-numerique uniquement                                           │
│    Set-Cookie: ct_front_session (HMAC 7j)                               │
│    PAS de ct-session abonnement                                         │
└───────────────────────────────┬─────────────────────────────────────────┘
                                ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ 6. Retour modal → onSuccess → refetchSession()                          │
│    GET /api/auth/session → lit ct_front_session                         │
│    Si accountStatus === "actif" → déverrouille article                  │
└─────────────────────────────────────────────────────────────────────────┘
```

**Points critiques** :
- Le modal **ne crée pas** de session abonnement web (`ct-session`).
- Un abonné connecté sur **abonnement.cm** reste **déconnecté** sur CT (et inversement sauf via modal).
- `mustChangePassword` retourné par Strapi est **ignoré** par le flux modal (pas de redirect).

---

## 4. Écarts `isSubscribed` vs statut abonnement réel

| Critère | next-journal-numerique (`premiumAuth.ts`) | mobile (`helpers.ts`) | strapi-abonnement-numerique (données) |
|---|---|---|---|
| **Champ utilisé** | `subscriber.accountStatus === "actif"` | `subscription.status` + dates début/fin | `subscriber.accountStatus` + collection `subscription` |
| **Offre / plan** | Non vérifié | `subscription.offer` | `subscription-offer` (digital/pdf) |
| **Expiration** | Non vérifiée sur CT | `endDate < today` → `expiré` | `subscription.endDate`, `subscriber.expiry` |
| **Compte inactif** | Implicite si status ≠ actif | Géré via bootstrap + middleware | `isActive`, `accountStatus: inactif/suspendu` |
| **Risque** | Abonné **expiré** mais `accountStatus` encore `actif` → accès premium CT | Plus fiable | Source de vérité = jointure subscriber + subscription active |

**Recommandation Phase 3** : exposer `entitlements.digitalArticles` depuis strapi-abonnement-numerique (aligné sur mobile) ; ne plus utiliser seul `accountStatus` sur next-journal-numerique.

---

## 5. Domaines & ports (production VPS)

Source : `ct/DEPLOY.md`

| Service | URL prod | Cookie / session |
|---|---|---|
| next-journal-numerique | `https://srv1603650.hstgr.cloud:444` | `ct_front_session` |
| strapi-journal-numerique (Strapi) | `:1338` | — |
| Custom strapi-journal-numerique | `:446` | `ct-admin-session` (admin éditorial, hors périmètre) |
| Front Abonnement | `https://srv1603650.hstgr.cloud` (:443) | `ct-session` |
| strapi-abonnement-numerique | `:1337` | — (API) |

**Implication SSO** : hosts différents (`:444` vs `:443`) → cookie **non partagé** sans `Domain` parent ou mécanisme d'échange (token, proxy, subdomain unifié).

Variables build documentées :
- `NEXT_PUBLIC_ABONNEMENT_API_URL` → `:1337`
- `NEXT_PUBLIC_ABONNEMENT_URL` → host abonnement (443)
- `SESSION_SECRET` — mentionné DEPLOY, **pas** dans `next-journal-numerique/.env.example` actuel

---

## 6. Matrice des écarts vs objectif « session partagée »

| # | Écart | Sévérité | Prompt cible |
|---|---|---|---|
| E1 | Deux cookies (`ct-session` / `ct_front_session`) | **P0** | 1.2, 1.3 |
| E2 | `SESSION_SECRET` et durées différentes (30j JWT vs 7j HMAC) | **P0** | 1.2, 1.3 |
| E3 | Login Header CT → `/connexion` mock | **P0** | 2.1 |
| E4 | Pas de `returnUrl` abonnement → CT | **P0** | 2.2, 2.3 |
| E5 | next-journal-numerique login appelle Strapi, pas Next abonnement | **P1** | 1.1, 1.2 |
| E6 | Logout non synchronisé entre apps | **P1** | 3.3 |
| E7 | `isSubscribed` ≠ abonnement réel | **P1** | 3.1, 3.2 |
| E8 | Mobile : pas de SSO web, logout serveur absent | **P2** | 2.3 |
| E9 | `Auth.tsx` CT inscription/connexion 100 % mock | **P2** | 2.1 |
| E10 | Pas de `Domain` cookie cross-subdomain | **P0** | 0.2, 1.3 |

---

## 7. Checklist validation PROMPT 0.1

- [x] Les deux cookies (`ct-session` vs `ct_front_session`) sont documentés  
- [x] Le flux `PremiumLoginModal` est tracé bout en bout  
- [x] Les écarts `isSubscribed` vs statut abonnement réel sont identifiés  

---

## 8. Prochaine étape recommandée

Exécuter **PROMPT 0.2** : spec `returnUrl` + stratégie cookie `Domain=.cameroon-tribune.cm` (ou échange server-to-server dev) avant toute implémentation Phase 1.
