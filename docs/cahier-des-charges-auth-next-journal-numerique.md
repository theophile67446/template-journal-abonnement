# Cahier des Charges — Séparation des responsabilités Auth : next-journal-numerique / strapi-journal-numerique

**Version :** 1.0  
**Date :** 2026-06-29  
**Auteur :** Analyse codebase Cameroon Tribune  
**Périmètre :** next-journal-numerique · strapi-journal-numerique · react-dashboard-journal-numerique · migration depuis strapi-abonnement-numerique

---

## 1. Contexte et état actuel

### 1.1 Architecture actuelle (à faire évoluer)

```
┌─────────────┐   SSO bootstrap   ┌──────────────────┐   Strapi REST   ┌─────────────────────┐
│  next-journal-numerique   │ ────────────────► │   abonnement     │ ──────────────► │  strapi-abonnement-numerique    │
│  (port 444) │                   │   (port 443)     │                 │  Strapi v5 (p. 1337)│
│             │  cookie ct-session│                  │                 │  collection:         │
│  /connexion │ ◄──────────────── │  /connexion      │                 │  - subscriber        │
│  → redirect │                   │  LoginPage       │                 │  - subscription      │
│  vers abonnt│                   │  session.ts      │                 │  - organization      │
└─────────────┘                   └──────────────────┘                 └─────────────────────┘
```

**Problème :** next-journal-numerique délègue toute l'authentification et la gestion des abonnés à `abonnement`. Les utilisateurs de next-journal-numerique (lecteurs CT) partagent leur base avec le portail abonnement.

### 1.2 Ce qui existe déjà dans next-journal-numerique

| Fichier/Page | État | Usage actuel |
|---|---|---|
| `app/connexion/page.tsx` | Actif | Redirige vers `abonnement/connexion` |
| `app/account/page.tsx` | Actif | Redirige vers `abonnement/espace-abonne` |
| `app/inscription/page.tsx` | Actif | Redirige vers `abonnement/inscription` |
| `app/abonnement/page.tsx` | Actif | Landing locale + redirect |
| `src-pages/UserAccount.tsx` | **Existant, non utilisé** | Dashboard complet avec mock data |
| `src-pages/_deprecated/Subscription.tsx` | Déprécié | Ancienne page |
| `lib/auth-cookies.ts` | Actif | Définit `ct-session` + `ct_front_session` (legacy) |
| `lib/ct-session.ts` | Actif | Vérifie JWT `ct-session` |
| `lib/sso-resolve.ts` | Actif | Résout session : ct-session → bootstrap → legacy |
| `lib/entitlements.ts` | Actif | Calcule droits abonné depuis subscription |
| `app/api/auth/session/route.ts` | Actif | GET session courante |
| `app/api/auth/login/route.ts` | Actif | POST → proxy vers abonnement |
| `app/api/auth/logout/route.ts` | Actif | POST → efface cookies + notifie abonnement |
| `app/api/auth/sso/route.ts` | Actif | GET résolution SSO |

### 1.3 Ce qui existe dans strapi-journal-numerique (Strapi v5)

strapi-journal-numerique ne possède **aucune collection** pour les abonnés. Il gère uniquement :
- Contenu éditorial (articles, éditions, catégories, etc.)
- Auteurs
- Newsletter subscribers (email uniquement, pas de compte)
- Sponsoring (campagnes, analytics)

### 1.4 Ce qui existe dans react-dashboard-journal-numerique (admin Next.js)

Admin panel sur `strapi-journal-numerique` via login Strapi admin (`ct-admin-session` cookie).  
Pas de gestion d'abonnés/utilisateurs next-journal-numerique.

### 1.5 Ce qui existe dans abonnement / strapi-abonnement-numerique

- `strapi-abonnement-numerique` : Strapi v5 avec collections complètes :
  - `subscriber` (email, password, accountStatus, subscription, expiry, organization, etc.)
  - `subscription`, `subscription-offer`, `organization`, `invoice`, `payment-transaction`
- `abonnement` : Next.js avec login complet, espace abonné, gestion abonnement, kiosque, facturation

### 1.6 Mécanisme SSO actuel (à remplacer)

1. User se connecte sur `abonnement/connexion`
2. `abonnement/lib/session.ts` crée un JWT `ct-session` (HS256, secret `SESSION_SECRET`)
3. Cookie `ct-session` posé avec `domain=.srv1603650.hstgr.cloud` (partagé entre sous-domaines)
4. next-journal-numerique lit ce cookie → `sso-resolve.ts` appelle `abonnement/api/auth/sso-bootstrap` pour récupérer subscription + entitlements
5. next-journal-numerique retourne la session enrichie via `GET /api/auth/session`

---

## 2. Objectif

**Séparer les responsabilités** : next-journal-numerique et strapi-journal-numerique doivent avoir leur propre base d'abonnés, indépendante de `abonnement` / `strapi-abonnement-numerique`.

### 2.1 Cible

```
┌─────────────────────────────────────────────────────────────────┐
│  next-journal-numerique (port 444)                                             │
│                                                                  │
│  /connexion → LoginPage (local, nouveau)                        │
│  /inscription → SignupPage (local, nouveau)                     │
│  /mon-compte → UserAccount.tsx (existant, à activer + brancher) │
│  /api/auth/login → vérifie contre strapi-journal-numerique                       │
│  /api/auth/session → lit ct-session (même cookie, même format)  │
│  /api/auth/logout → efface cookies locaux (plus de proxy abonnt)│
└──────────────────────┬──────────────────────────────────────────┘
                       │ HTTP REST (interne Docker : http://strapi-journal-numerique:1337)
                       ▼
┌─────────────────────────────────────────────────────────────────┐
│  strapi-journal-numerique (Strapi v5, port 1337)                                  │
│                                                                  │
│  Nouvelle collection : ct-subscriber                            │
│  - email, password (bcrypt), name, phone                        │
│  - accountStatus, subscription, expiry                          │
│  - subscriptionPlan (relation → subscription-plan)              │
│  - isActive, deletedAt, mustChangePassword                      │
│                                                                  │
│  Nouvelle collection : ct-subscription                          │
│  - subscriber (relation), plan, status, startDate, endDate      │
│  - coversDigital, coversPdf, paymentMethod                      │
│                                                                  │
│  Routes API custom :                                             │
│  POST /api/ct-auth/login                                        │
│  POST /api/ct-auth/logout                                       │
│  GET  /api/ct-subscribers/me                                    │
│  GET  /api/ct-subscribers/me/entitlements                       │
└──────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│  react-dashboard-journal-numerique (admin Next.js)                                  │
│                                                                  │
│  /admin/abonnes → liste + recherche des ct-subscribers          │
│  /admin/abonnes/[id] → détail + édition                        │
│  /admin/abonnes/[id]/abonnement → gestion subscription          │
│  /admin/abonnes/creer → création manuelle                       │
└─────────────────────────────────────────────────────────────────┘
```

---

## 3. Périmètre détaillé

### 3.1 Ce qui NE change PAS

- L'interface next-journal-numerique (Header, Footer, composants existants)
- Le système d'entitlements (logique `digitalArticles`, `pdfEditions`)
- Le cookie `ct-session` (format JWT HS256 identique, même nom)
- `abonnement` et `strapi-abonnement-numerique` (inchangés, continuent pour leurs abonnés)
- Le SSO optionnel : si un utilisateur est connecté sur `abonnement`, next-journal-numerique peut toujours accepter son `ct-session` (compatibilité)
- L'accès aux articles premium (logique `entitlements`)

### 3.2 Ce qui change

| Composant | Avant | Après |
|---|---|---|
| `next-journal-numerique/app/connexion/page.tsx` | Redirect vers abonnement | LoginPage locale |
| `next-journal-numerique/app/inscription/page.tsx` | Redirect vers abonnement | SignupPage locale |
| `next-journal-numerique/app/account/page.tsx` | Redirect vers abonnement | UserAccount.tsx local |
| `next-journal-numerique/app/api/auth/login/route.ts` | Proxy vers abonnement | Authentifie contre strapi-journal-numerique |
| `next-journal-numerique/lib/sso-resolve.ts` | Appelle sso-bootstrap abonnement | Lit JWT local seulement |
| `next-journal-numerique/lib/entitlements.ts` | Appelle strapi-abonnement-numerique | Appelle strapi-journal-numerique |
| `strapi-journal-numerique` | Aucune collection abonné | Collections ct-subscriber + ct-subscription |
| `react-dashboard-journal-numerique` | Aucune page abonnés | Section Abonnés complète |

---

## 4. Base de données strapi-journal-numerique

### 4.1 Collection `ct-subscriber`

```json
{
  "kind": "collectionType",
  "collectionName": "ct_subscribers",
  "info": {
    "singularName": "ct-subscriber",
    "pluralName": "ct-subscribers",
    "displayName": "CT Subscriber"
  },
  "options": { "draftAndPublish": false },
  "attributes": {
    "name": { "type": "string", "required": true },
    "email": { "type": "email", "required": true, "unique": true },
    "phone": { "type": "string" },
    "password": { "type": "string", "private": true },
    "defaultPassword": { "type": "string", "private": true },
    "accountStatus": {
      "type": "enumeration",
      "enum": ["actif", "inactif", "suspendu"],
      "default": "actif"
    },
    "isActive": { "type": "boolean", "default": true },
    "mustChangePassword": { "type": "boolean", "default": false },
    "subscription": {
      "type": "relation",
      "relation": "hasOne",
      "target": "api::ct-subscription.ct-subscription"
    },
    "registeredAt": { "type": "datetime" },
    "lastAccess": { "type": "string" },
    "deletedAt": { "type": "datetime" },
    "resetToken": { "type": "string", "private": true },
    "resetTokenExpiry": { "type": "datetime" },
    "failedLoginAttempts": { "type": "integer", "default": 0 },
    "lockedUntil": { "type": "datetime" },
    "migratedFromAbonnement": { "type": "boolean", "default": false },
    "abonnementId": { "type": "string" }
  }
}
```

### 4.2 Collection `ct-subscription`

```json
{
  "kind": "collectionType",
  "collectionName": "ct_subscriptions",
  "info": {
    "singularName": "ct-subscription",
    "pluralName": "ct-subscriptions",
    "displayName": "CT Subscription"
  },
  "options": { "draftAndPublish": false },
  "attributes": {
    "subscriber": {
      "type": "relation",
      "relation": "oneToOne",
      "target": "api::ct-subscriber.ct-subscriber",
      "inversedBy": "subscription"
    },
    "planCode": { "type": "string" },
    "planLabel": { "type": "string" },
    "status": {
      "type": "enumeration",
      "enum": ["actif", "expiré", "suspendu", "annulé", "en_attente"],
      "default": "en_attente"
    },
    "coversDigital": { "type": "boolean", "default": true },
    "coversPdf": { "type": "boolean", "default": false },
    "startDate": { "type": "date" },
    "endDate": { "type": "date" },
    "autoRenew": { "type": "boolean", "default": false },
    "paymentMethod": { "type": "string" },
    "notes": { "type": "text" }
  }
}
```

### 4.3 Routes API custom dans strapi-journal-numerique

Créer `src/api/ct-auth/` avec :

```typescript
// routes/ct-auth.ts
export default {
  routes: [
    {
      method: 'POST',
      path: '/ct-auth/login',
      handler: 'ct-auth.login',
      config: { auth: false, policies: [], middlewares: [] },
    },
    {
      method: 'GET',
      path: '/ct-subscribers/me',
      handler: 'ct-subscriber.me',
      config: { auth: false, policies: [], middlewares: [] },
    },
    {
      method: 'GET',
      path: '/ct-subscribers/me/entitlements',
      handler: 'ct-subscriber.entitlements',
      config: { auth: false, policies: [], middlewares: [] },
    },
  ],
};
```

#### Handler `ct-auth.login`

```typescript
// controllers/ct-auth.ts
import bcrypt from 'bcryptjs';

export default {
  async login(ctx) {
    const { email, password } = ctx.request.body;

    if (!email || !password) {
      return ctx.badRequest('Email et mot de passe requis.');
    }

    const normalizedEmail = email.trim().toLowerCase();

    const result = await strapi.entityService.findMany('api::ct-subscriber.ct-subscriber', {
      filters: { email: { $eqi: normalizedEmail } },
      populate: ['subscription'],
      limit: 1,
    });

    const subscriber = result?.[0];
    if (!subscriber) {
      return ctx.unauthorized('Aucun compte associé à cette adresse e-mail.');
    }

    if (subscriber.deletedAt) {
      return ctx.forbidden('Ce compte a été supprimé.');
    }

    if (!subscriber.isActive || subscriber.accountStatus === 'inactif') {
      return ctx.forbidden('Votre compte est inactif.');
    }

    if (subscriber.accountStatus === 'suspendu') {
      return ctx.forbidden('Votre compte a été suspendu.');
    }

    // Vérification du mot de passe
    const stored = subscriber.password ?? '';
    if (!stored) {
      return ctx.unauthorized('Vous devez créer votre mot de passe.');
    }

    const valid = stored.startsWith('$2')
      ? await bcrypt.compare(password, stored)
      : stored === password;

    if (!valid) {
      return ctx.unauthorized('Mot de passe incorrect.');
    }

    // Migration plaintext → bcrypt
    if (!stored.startsWith('$2')) {
      const hashed = await bcrypt.hash(password, 12);
      await strapi.entityService.update('api::ct-subscriber.ct-subscriber', subscriber.id, {
        data: { password: hashed },
      });
    }

    // Mise à jour lastAccess
    const now = new Date().toLocaleString('fr-FR', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    }).replace(',', '');
    await strapi.entityService.update('api::ct-subscriber.ct-subscriber', subscriber.id, {
      data: { lastAccess: now },
    });

    return ctx.send({
      ok: true,
      account: {
        id: subscriber.documentId,
        name: subscriber.name,
        email: subscriber.email,
        accountStatus: subscriber.accountStatus,
        isActive: subscriber.isActive !== false,
      },
      accountType: 'subscriber',
      mustChangePassword: subscriber.mustChangePassword === true,
    });
  },
};
```

#### Handler `ct-subscriber.entitlements`

Lit l'en-tête `X-Account-Id` (posé par next-journal-numerique), charge la subscription liée, retourne les entitlements :

```typescript
async entitlements(ctx) {
  const accountId = ctx.request.headers['x-account-id'];
  if (!accountId) return ctx.badRequest('X-Account-Id requis.');

  const result = await strapi.entityService.findMany('api::ct-subscriber.ct-subscriber', {
    filters: { documentId: accountId },
    populate: ['subscription'],
    limit: 1,
  });

  const subscriber = result?.[0];
  if (!subscriber) return ctx.notFound('Abonné introuvable.');

  const sub = subscriber.subscription;
  const isActive = sub?.status === 'actif';

  return ctx.send({
    ok: true,
    entitlements: {
      digitalArticles: isActive ? (sub?.coversDigital ?? true) : false,
      pdfEditions: isActive ? (sub?.coversPdf ?? false) : false,
      status: sub?.status ?? 'aucun',
      expiresAt: sub?.endDate ?? null,
      planCode: sub?.planCode ?? null,
    },
  });
},
```

---

## 5. Modifications next-journal-numerique

### 5.1 `app/api/auth/login/route.ts` — réécrire

**Avant :** proxy vers `abonnement/api/auth/login`  
**Après :** appel direct à `strapi-journal-numerique/api/ct-auth/login`

```typescript
// Nouvelle variable env requise :
// STRAPI_JOURNAL_NUMERIQUE_URL=http://strapi-journal-numerique:1337 (interne Docker)
// STRAPI_JOURNAL_NUMERIQUE_API_TOKEN=<token API strapi-journal-numerique>

const STRAPI_JOURNAL_NUMERIQUE_URL = process.env.STRAPI_JOURNAL_NUMERIQUE_URL ?? "http://strapi-journal-numerique:1337";
const STRAPI_JOURNAL_NUMERIQUE_API_TOKEN = process.env.STRAPI_JOURNAL_NUMERIQUE_API_TOKEN;

export async function POST(req: NextRequest) {
  const { email, password } = await req.json();

  const upstream = await fetch(`${STRAPI_JOURNAL_NUMERIQUE_URL}/api/ct-auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(STRAPI_JOURNAL_NUMERIQUE_API_TOKEN ? { Authorization: `Bearer ${STRAPI_JOURNAL_NUMERIQUE_API_TOKEN}` } : {}),
    },
    body: JSON.stringify({ email, password }),
    signal: AbortSignal.timeout(10_000),
  });

  const data = await upstream.json().catch(() => null);
  if (!upstream.ok || !data?.ok) {
    return NextResponse.json({ ok: false, error: data?.error ?? 'Identifiants incorrects.' }, { status: upstream.status });
  }

  // Créer le JWT ct-session (même format que abonnement)
  const token = await createCtSession({
    userId: data.account.id,
    email: data.account.email,
    accountType: 'subscriber',
    mustChangePassword: !!data.mustChangePassword,
  });

  const response = NextResponse.json({ ok: true, account: data.account, mustChangePassword: !!data.mustChangePassword });
  setCtSessionCookie(response, token); // pose ct-session
  return response;
}
```

La fonction `createCtSession` doit signer avec `SESSION_SECRET` (même secret que `abonnement/lib/session.ts`) pour la rétrocompatibilité SSO.

### 5.2 `lib/sso-resolve.ts` — simplifier

Retirer l'appel à `sso-bootstrap` sur abonnement. Conserver uniquement :

1. Lecture du cookie `ct-session` → vérification JWT locale
2. Si `accountType === 'subscriber'` : charger les entitlements depuis strapi-journal-numerique
3. Cookie legacy `ct_front_session` : conserver en fallback

```typescript
// Nouveau flux (sans sso-bootstrap)
export async function resolveSsoAuth(cookieReader: CookieReader): Promise<SsoResolveResult> {
  const ctSessionToken = cookieReader.get(CT_SESSION_COOKIE)?.value;

  if (ctSessionToken) {
    const jwtSession = await verifyCtSession(ctSessionToken);
    if (jwtSession?.accountType === 'subscriber' && !jwtSession.mustChangePassword) {
      // Charger entitlements depuis strapi-journal-numerique (pas abonnement)
      const entitlements = await fetchCtEntitlements(jwtSession.userId);
      return {
        authenticated: true,
        source: 'ct-session',
        subscriber: {
          id: jwtSession.userId,
          email: jwtSession.email,
          name: jwtSession.email, // enrichi si besoin via /ct-subscribers/me
          accountStatus: 'actif',
        },
        entitlements,
      };
    }
  }

  // Fallback legacy
  const legacyToken = cookieReader.get(LEGACY_FRONT_SESSION_COOKIE)?.value;
  if (legacyToken) {
    const legacy = verifyLegacySession(legacyToken);
    if (legacy) {
      return { authenticated: true, source: 'legacy', subscriber: { ... } };
    }
  }

  return { authenticated: false };
}
```

### 5.3 `lib/entitlements.ts` — modifier `fetchSubscriberEntitlements`

Pointer vers strapi-journal-numerique au lieu de strapi-abonnement-numerique :

```typescript
const STRAPI_JOURNAL_NUMERIQUE_URL = process.env.STRAPI_JOURNAL_NUMERIQUE_URL ?? process.env.STRAPI_CT_URL ?? "http://strapi-journal-numerique:1337";
const STRAPI_JOURNAL_NUMERIQUE_API_TOKEN = process.env.STRAPI_JOURNAL_NUMERIQUE_API_TOKEN;

export async function fetchSubscriberEntitlements(subscriberId: string): Promise<SubscriberEntitlements> {
  const res = await fetch(`${STRAPI_JOURNAL_NUMERIQUE_URL}/api/ct-subscribers/me/entitlements`, {
    headers: {
      'X-Account-Id': subscriberId,
      'X-Account-Type': 'subscriber',
      ...(STRAPI_JOURNAL_NUMERIQUE_API_TOKEN ? { Authorization: `Bearer ${STRAPI_JOURNAL_NUMERIQUE_API_TOKEN}` } : {}),
    },
    cache: 'no-store',
    signal: AbortSignal.timeout(8_000),
  });
  // ... même parsing qu'avant
}
```

### 5.4 Pages next-journal-numerique à créer/activer

#### `/connexion` — LoginPage locale

Remplacer le redirect par un vrai formulaire. Créer `components/pages/LoginPage.tsx` (inspiré de celui d'abonnement) :

```tsx
"use client";
// Formulaire email + password
// POST /api/auth/login
// Gestion des erreurs : erreur champ par champ
// Lien "Mot de passe oublié" → /reinitialiser-mot-de-passe
// Lien "Inscription" → /inscription
// Redirect post-login vers returnUrl ou /
```

#### `/inscription` — SignupPage locale

Formulaire d'inscription :

```tsx
// Champs : nom, email, téléphone (optionnel), mot de passe, confirmation
// POST /api/auth/signup → nouveau route handler → appel strapi-journal-numerique pour créer ct-subscriber
// Email de confirmation (optionnel phase 1)
// Redirect vers /connexion après inscription réussie
```

#### `/mon-compte` — UserAccount.tsx (activer l'existant)

`src-pages/UserAccount.tsx` existe déjà avec toute la structure UI (mock data). Il faut :
1. Remplacer la mock data par des appels réels à `GET /api/auth/session` (infos user) et `GET /api/user/profile` (profil complet)
2. Ajouter route `GET /api/user/profile` → proxy vers strapi-journal-numerique `/api/ct-subscribers/me`
3. Connecter les onglets Abonnement, Sécurité, Notifications

#### `/reinitialiser-mot-de-passe` — ResetPasswordPage

```tsx
// Étape 1 : Saisie email → POST /api/auth/reset-password/request → envoie email avec token
// Étape 2 : Lien email → /reinitialiser-mot-de-passe?token=XXX → saisie nouveau mot de passe
// POST /api/auth/reset-password/confirm
```

### 5.5 Nouvelles routes API next-journal-numerique

| Route | Méthode | Description |
|---|---|---|
| `/api/auth/login` | POST | **Réécrire** : authentifie contre strapi-journal-numerique |
| `/api/auth/logout` | POST | **Simplifier** : efface cookies locaux seulement |
| `/api/auth/signup` | POST | **Créer** : inscription via strapi-journal-numerique |
| `/api/auth/session` | GET | Inchangé |
| `/api/user/profile` | GET | **Créer** : proxy → strapi-journal-numerique `/api/ct-subscribers/me` |
| `/api/user/profile` | PUT | **Créer** : mise à jour profil |
| `/api/auth/reset-password/request` | POST | **Créer** : demande reset |
| `/api/auth/reset-password/confirm` | POST | **Créer** : confirme reset |
| `/api/auth/change-password` | POST | **Créer** : changement mdp (authentifié) |

---

## 6. react-dashboard-journal-numerique — Gestion des abonnés

### 6.1 Section dans le sidebar

Ajouter dans `AdminSidebar.tsx` :

```typescript
// Groupe "Abonnés" (entre "Contenu" et "Plateforme")
{ href: "/admin/abonnes", label: "Abonnés", icon: Users },
```

### 6.2 Pages à créer

#### `/admin/abonnes` — Liste des abonnés

Inspiré de `abonnement/app/admin/abonnes/` :

```
┌─────────────────────────────────────────────────────────────┐
│  Abonnés CT                              [+ Ajouter]        │
│                                                              │
│  [🔍 Recherche...] [Statut ▼] [Plan ▼] [Export CSV]        │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ Nom          | Email        | Statut | Plan | Expiry │   │
│  │ Jean Kamdem  | j@email.com  │ ●actif │ Dig. │ 12/26  │   │
│  │ ...          │ ...          │ ...    │ ...  │ ...    │   │
│  └──────────────────────────────────────────────────────┘   │
│                                [← 1 2 3 → ]                 │
└─────────────────────────────────────────────────────────────┘
```

- Appel : `GET /api/admin/ct-subscribers?page=1&search=...&status=...`
- Route handler → proxy Strapi strapi-journal-numerique avec token admin

#### `/admin/abonnes/[id]` — Détail abonné

```
┌─────────────────────────────────────────────────────────────┐
│  ← Jean Kamdem                          [Modifier] [Susp.]  │
│                                                              │
│  ┌──────────────────────┐  ┌─────────────────────────────┐  │
│  │ Informations         │  │ Abonnement                  │  │
│  │ Email: j@email.com   │  │ Plan: Digital               │  │
│  │ Tél: +237...         │  │ Statut: ●Actif              │  │
│  │ Inscrit: 01/01/2025  │  │ Expire: 31/12/2026          │  │
│  │ Dernier accès: ...   │  │ Digital: ✓ PDF: ✗           │  │
│  └──────────────────────┘  │ [Modifier abonnement]       │  │
│                             └─────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ Actions                                               │   │
│  │ [Réinitialiser mdp] [Supprimer] [Activer/Désactiver] │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

#### `/admin/abonnes/creer` — Création manuelle

Formulaire : nom, email, téléphone, mot de passe temporaire, plan d'abonnement.

#### `/admin/abonnes/[id]/abonnement` — Gestion abonnement

- Modifier plan, dates, statut, coversDigital, coversPdf
- Historique des changements

### 6.3 Routes API react-dashboard-journal-numerique pour les abonnés

| Route | Description |
|---|---|
| `GET /api/admin/ct-subscribers` | Liste paginée + filtres |
| `GET /api/admin/ct-subscribers/[id]` | Détail |
| `POST /api/admin/ct-subscribers` | Créer |
| `PUT /api/admin/ct-subscribers/[id]` | Modifier |
| `DELETE /api/admin/ct-subscribers/[id]` | Supprimer (soft delete) |
| `POST /api/admin/ct-subscribers/[id]/reset-password` | Reset mdp |
| `PUT /api/admin/ct-subscribers/[id]/subscription` | Modifier abonnement |

---

## 7. Migration des utilisateurs

### 7.1 Stratégie

**Copie complète** (pas de déplacement) : les données restent dans `strapi-abonnement-numerique`, on les copie dans `strapi-journal-numerique`. Les utilisateurs d'abonnement continuent d'exister dans les deux systèmes.

**Règle de priorité :** next-journal-numerique authentifiera uniquement contre strapi-journal-numerique. L'ancienne connexion via cookie partagé `ct-session` abonnement reste fonctionnelle en fallback (compatibilité transparente pour les sessions existantes).

### 7.2 Script de migration

Créer `ct/strapi-journal-numerique/scripts/migrate-subscribers.ts` :

```typescript
/**
 * Script de migration : copie les subscribers de strapi-abonnement-numerique vers strapi-journal-numerique.
 * 
 * Usage : ts-node migrate-subscribers.ts --dry-run
 *         ts-node migrate-subscribers.ts --confirm
 *
 * Variables d'env requises :
 *   ABONNEMENT_STRAPI_URL=http://strapi-abonnement-numerique:1337
 *   ABONNEMENT_API_TOKEN=...
 *   STRAPI_JOURNAL_NUMERIQUE_URL=http://strapi-journal-numerique:1337
 *   CT_API_TOKEN=...
 */

interface AbonnementSubscriber {
  documentId: string;
  name: string;
  email: string;
  phone?: string;
  phoneNumber?: string;
  accountStatus: string;
  subscription?: string;
  expiry?: string;
  password?: string;
  defaultPassword?: string;
  mustChangePassword?: boolean;
  isActive?: boolean;
  registeredAt?: string;
  lastAccess?: string;
  deletedAt?: string;
}

async function migrate() {
  // 1. Fetch tous les subscribers abonnement (paginé par 100)
  let page = 1;
  const allSubscribers: AbonnementSubscriber[] = [];

  while (true) {
    const res = await fetch(
      `${ABONNEMENT_URL}/api/subscribers?pagination[page]=${page}&pagination[pageSize]=100&fields[0]=documentId&fields[1]=name&fields[2]=email&fields[3]=phone&fields[4]=phoneNumber&fields[5]=accountStatus&fields[6]=subscription&fields[7]=expiry&fields[8]=password&fields[9]=mustChangePassword&fields[10]=isActive&fields[11]=registeredAt&fields[12]=lastAccess&fields[13]=deletedAt`,
      { headers: { Authorization: `Bearer ${ABONNEMENT_TOKEN}` } }
    );
    const data = await res.json();
    allSubscribers.push(...(data?.data ?? []));
    if (data?.meta?.pagination?.page >= data?.meta?.pagination?.pageCount) break;
    page++;
  }

  console.log(`[migration] ${allSubscribers.length} subscribers trouvés`);

  let created = 0, skipped = 0, errors = 0;

  for (const sub of allSubscribers) {
    try {
      // Vérifier si l'email existe déjà dans strapi-journal-numerique
      const existing = await fetch(
        `${CT_URL}/api/ct-subscribers?filters[email][$eqi]=${encodeURIComponent(sub.email)}&fields[0]=documentId`,
        { headers: { Authorization: `Bearer ${CT_TOKEN}` } }
      );
      const existingData = await existing.json();

      if (existingData?.data?.length > 0) {
        skipped++;
        continue;
      }

      if (DRY_RUN) {
        console.log(`[dry-run] Would create: ${sub.email}`);
        created++;
        continue;
      }

      // Créer dans strapi-journal-numerique
      await fetch(`${CT_URL}/api/ct-subscribers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${CT_TOKEN}`,
        },
        body: JSON.stringify({
          data: {
            name: sub.name,
            email: sub.email,
            phone: sub.phone || sub.phoneNumber || null,
            accountStatus: sub.accountStatus || 'actif',
            isActive: sub.isActive !== false,
            password: sub.password || null,
            defaultPassword: sub.defaultPassword || null,
            mustChangePassword: sub.mustChangePassword || false,
            registeredAt: sub.registeredAt || null,
            lastAccess: sub.lastAccess || null,
            deletedAt: sub.deletedAt || null,
            migratedFromAbonnement: true,
            abonnementId: sub.documentId,
          },
        }),
      });

      created++;
    } catch (err) {
      console.error(`[migration] Erreur pour ${sub.email}:`, err);
      errors++;
    }
  }

  console.log(`[migration] Terminé : ${created} créés, ${skipped} ignorés, ${errors} erreurs`);
}
```

### 7.3 Migration des abonnements

Après la migration des subscribers, exécuter un second script `migrate-subscriptions.ts` :

- Pour chaque subscriber migré, vérifier si le champ `subscription` dans strapi-abonnement-numerique est non vide
- Créer une entrée `ct-subscription` correspondante :
  - `planCode` : valeur du champ `subscription`
  - `status` : `actif` si `accountStatus === 'actif'`, sinon `expiré`
  - `endDate` : valeur du champ `expiry`
  - `coversDigital` : `true` par défaut (tous ont accès digital)
  - `coversPdf` : déduire du `subscription` (si contient "pdf" ou "integrale")

### 7.4 Ordre de migration

1. Déployer strapi-journal-numerique avec les nouvelles collections
2. Générer un API token strapi-journal-numerique pour les scripts
3. Exécuter `migrate-subscribers.ts --dry-run` → vérifier les logs
4. Exécuter `migrate-subscribers.ts --confirm`
5. Exécuter `migrate-subscriptions.ts --confirm`
6. Vérifier dans react-dashboard-journal-numerique `/admin/abonnes` que les abonnés sont bien présents
7. Déployer next-journal-numerique avec les nouvelles routes auth

---

## 8. Variables d'environnement

### 8.1 next-journal-numerique `.env` (nouvelles variables)

```env
# Strapi strapi-journal-numerique (pour auth abonnés next-journal-numerique)
STRAPI_JOURNAL_NUMERIQUE_URL=http://strapi-journal-numerique:1337
STRAPI_JOURNAL_NUMERIQUE_API_TOKEN=<api_token_strapi-journal-numerique>

# Inchangées
SESSION_SECRET=<secret_jwt_session>
CT_SESSION_COOKIE=ct-session
COOKIE_DOMAIN=.srv1603650.hstgr.cloud

# Optionnel : garder pour SSO abonnement legacy
ABONNEMENT_URL=http://next-abonnement-numerique:3000
```

### 8.2 strapi-journal-numerique `.env` (nouvelles variables)

```env
# Inchangé
DATABASE_URL=...
APP_KEYS=...
JWT_SECRET=...

# Pas de nouvelles variables — les routes ct-auth sont publiques (auth: false) ou protégées par API token
```

### 8.3 react-dashboard-journal-numerique `.env` (inchangé)

```env
# Déjà configuré pour strapi-journal-numerique
STRAPI_URL=http://strapi-journal-numerique:1337
STRAPI_API_TOKEN=<token_admin>
```

---

## 9. Plan d'implémentation par étapes

### Phase 1 : strapi-journal-numerique — Nouvelles collections et routes

**Durée estimée : 1-2 jours**

1. Créer le schéma `ct-subscriber` dans `ct/strapi-journal-numerique/src/api/ct-subscriber/`
2. Créer le schéma `ct-subscription` dans `ct/strapi-journal-numerique/src/api/ct-subscription/`
3. Créer les routes custom `ct-auth` (login) et `ct-subscriber` (me, entitlements)
4. Créer les controllers correspondants avec logique bcrypt
5. Configurer les permissions dans le plugin users-permissions (rendre les routes publiques)
6. Tester : `curl -X POST http://localhost:1337/api/ct-auth/login -d '{"email":"test@test.com","password":"..."}'`
7. Redéployer strapi-journal-numerique sur le VPS

### Phase 2 : Migration des données

**Durée estimée : 0.5 jour**

1. Écrire `ct/strapi-journal-numerique/scripts/migrate-subscribers.ts`
2. Tester avec `--dry-run`
3. Exécuter la migration en production
4. Écrire et exécuter `migrate-subscriptions.ts`
5. Vérifier l'intégrité dans Strapi admin

### Phase 3 : next-journal-numerique — Auth contre strapi-journal-numerique

**Durée estimée : 1 jour**

1. Réécrire `app/api/auth/login/route.ts` → appel strapi-journal-numerique
2. Créer `lib/ct-session-create.ts` : `createCtSession()` + `setCtSessionCookie()`
3. Modifier `lib/sso-resolve.ts` : supprimer l'appel sso-bootstrap, charger entitlements strapi-journal-numerique
4. Modifier `lib/entitlements.ts` : `fetchSubscriberEntitlements` → strapi-journal-numerique
5. Réécrire `app/api/auth/logout/route.ts` : efface uniquement les cookies locaux
6. Créer `app/api/auth/signup/route.ts`
7. Créer `app/api/user/profile/route.ts`
8. Tester la session : connexion → `GET /api/auth/session` → entitlements corrects

### Phase 4 : next-journal-numerique — Pages UI

**Durée estimée : 1-2 jours**

1. **`/connexion`** : Remplacer le redirect par un vrai LoginPage (adapter celui d'abonnement)
2. **`/inscription`** : Créer SignupPage
3. **`/mon-compte`** : Activer `UserAccount.tsx` et brancher les données réelles
4. **`/reinitialiser-mot-de-passe`** : Créer la page reset password (email + token)
5. Tester le flow complet : inscription → connexion → mon-compte → déconnexion

### Phase 5 : react-dashboard-journal-numerique — Gestion des abonnés

**Durée estimée : 1-2 jours**

1. Créer routes API admin : `ct/react-dashboard-journal-numerique/app/api/admin/ct-subscribers/`
2. Créer page liste : `ct/react-dashboard-journal-numerique/app/admin/abonnes/page.tsx`
3. Créer page détail : `ct/react-dashboard-journal-numerique/app/admin/abonnes/[id]/page.tsx`
4. Créer page création : `ct/react-dashboard-journal-numerique/app/admin/abonnes/creer/page.tsx`
5. Ajouter lien dans `AdminSidebar.tsx`
6. Tester CRUD complet

### Phase 6 : Nettoyage

**Durée estimée : 0.5 jour**

1. Marquer les redirects vers abonnement comme legacy (conserver pour compatibilité)
2. Mettre à jour les variables d'env sur le VPS
3. Vérifier que les abonnés abonnement ne sont pas impactés
4. Documenter les changements

---

## 10. Points d'attention critiques

### 10.1 Compatibilité SSO pendant la transition

Pendant la migration, des utilisateurs peuvent avoir une session `ct-session` émise par `abonnement`. Ces sessions doivent continuer à fonctionner dans next-journal-numerique car le JWT est signé avec le même `SESSION_SECRET`. La différence : next-journal-numerique chargera les entitlements depuis strapi-journal-numerique (et non plus abonnement).

**Risque :** un utilisateur migré avec une session abonnement active verra ses entitlements depuis strapi-journal-numerique. Si la migration a copié correctement sa subscription, ça fonctionnera. Sinon il verra un abonnement "aucun".

**Mitigation :** ajouter un fallback dans `fetchSubscriberEntitlements` : si strapi-journal-numerique retourne `status: 'aucun'` et que le champ `migratedFromAbonnement: true` est présent, on pourrait interroger abonnement en second recours. Mais c'est complexe — préférable d'assurer que la migration des subscriptions est complète.

### 10.2 Unicité des emails

Les emails sont uniques dans strapi-abonnement-numerique. Lors de la migration, si un utilisateur s'inscrit directement sur next-journal-numerique avant la migration, il y aura une collision. Gérer avec `ON CONFLICT DO NOTHING` (skip si email déjà présent).

### 10.3 Mots de passe

Les mots de passe sont stockés en bcrypt dans strapi-abonnement-numerique. La migration copie les hashes bcrypt tels quels → les utilisateurs peuvent se connecter avec leur mot de passe habituel sans action de leur part.

### 10.4 Cookie domain

Le cookie `ct-session` est posé par `abonnement` avec `domain=.srv1603650.hstgr.cloud`. Quand next-journal-numerique posera son propre `ct-session`, il faudra utiliser le même `COOKIE_DOMAIN` pour éviter les conflits. Si les deux cookies coexistent (même nom, même domain), le comportement est indéterminé. Solution : s'assurer qu'après migration next-journal-numerique, les utilisateurs doivent se reconnecter (déconnexion explicite ou TTL court).

### 10.5 Organisation et abonnement entreprise

strapi-abonnement-numerique supporte les organisations (B2B). La collection `ct-subscriber` dans strapi-journal-numerique peut ignorer la gestion des organisations en phase 1 (champ `organizationId` stocké en string dans le JWT suffit pour la session).

---

## 11. Tests de recette

### 11.1 Scénario 1 — Connexion nouvel utilisateur

1. Accéder à `https://srv1603650.hstgr.cloud:444/connexion`
2. Vérifier affichage du formulaire LoginPage local (pas de redirect)
3. Saisir email/password invalide → message d'erreur
4. Saisir credentials valides (migré depuis abonnement)
5. Vérifier : cookie `ct-session` posé
6. Vérifier : `GET /api/auth/session` retourne `{ authenticated: true, subscriber: {...}, entitlements: {...} }`
7. Vérifier : accès articles premium fonctionne

### 11.2 Scénario 2 — Session abonnement existante

1. Se connecter sur `abonnement` (port 443)
2. Accéder à next-journal-numerique (port 444)
3. Vérifier : toujours authentifié (cookie `ct-session` partagé via domain)
4. Vérifier : entitlements chargés depuis strapi-journal-numerique

### 11.3 Scénario 3 — Mon compte

1. Connecté → accéder à `/mon-compte`
2. Vérifier affichage des vraies infos (nom, email)
3. Vérifier affichage du statut abonnement

### 11.4 Scénario 4 — Déconnexion

1. Cliquer "Déconnexion" sur next-journal-numerique
2. Vérifier : cookie `ct-session` supprimé
3. Vérifier : plus accès articles premium
4. Vérifier : toujours connecté sur abonnement (la déconnexion next-journal-numerique ne propage plus vers abonnement)

### 11.5 Scénario 5 — Gestion admin

1. Accéder à `react-dashboard-journal-numerique/admin/abonnes`
2. Vérifier liste paginée des abonnés migrés
3. Ouvrir un abonné → vérifier ses infos
4. Modifier son abonnement → vérifier que l'entitlement est mis à jour sur next-journal-numerique

---

## 12. Arborescence de fichiers finale

```
ct/strapi-journal-numerique/src/api/
├── ct-subscriber/
│   ├── content-types/ct-subscriber/schema.json
│   ├── controllers/ct-subscriber.ts
│   └── routes/ct-subscriber.ts
├── ct-subscription/
│   ├── content-types/ct-subscription/schema.json
│   └── routes/ (CRUD standard Strapi)
├── ct-auth/
│   ├── controllers/ct-auth.ts
│   └── routes/ct-auth.ts

ct/strapi-journal-numerique/scripts/
├── migrate-subscribers.ts
└── migrate-subscriptions.ts

ct/next-journal-numerique/
├── app/
│   ├── connexion/page.tsx                     ← MODIFIER (formulaire local)
│   ├── inscription/page.tsx                   ← MODIFIER (formulaire local)
│   ├── mon-compte/page.tsx                    ← CRÉER (utilise UserAccount.tsx)
│   ├── reinitialiser-mot-de-passe/page.tsx    ← CRÉER
│   └── api/
│       ├── auth/
│       │   ├── login/route.ts                 ← RÉÉCRIRE
│       │   ├── logout/route.ts                ← SIMPLIFIER
│       │   ├── signup/route.ts                ← CRÉER
│       │   └── session/route.ts               ← INCHANGÉ
│       └── user/
│           └── profile/route.ts               ← CRÉER
├── components/pages/
│   ├── LoginPage.tsx                          ← CRÉER (ou adapter Auth.tsx)
│   └── SignupPage.tsx                         ← CRÉER
├── lib/
│   ├── ct-session-create.ts                   ← CRÉER
│   ├── sso-resolve.ts                         ← MODIFIER (sans sso-bootstrap)
│   └── entitlements.ts                        ← MODIFIER (strapi-journal-numerique)
└── src-pages/
    └── UserAccount.tsx                        ← MODIFIER (données réelles)

ct/react-dashboard-journal-numerique/
├── app/
│   ├── admin/
│   │   └── abonnes/
│   │       ├── page.tsx                       ← CRÉER
│   │       ├── creer/page.tsx                 ← CRÉER
│   │       └── [id]/
│   │           ├── page.tsx                   ← CRÉER
│   │           └── abonnement/page.tsx        ← CRÉER
│   └── api/
│       └── admin/
│           └── ct-subscribers/
│               ├── route.ts                   ← CRÉER
│               └── [id]/
│                   ├── route.ts               ← CRÉER
│                   ├── reset-password/route.ts ← CRÉER
│                   └── subscription/route.ts  ← CRÉER
└── components/
    └── AdminSidebar.tsx                       ← MODIFIER (ajouter Abonnés)
```

---

## 13. Glossaire

| Terme | Définition |
|---|---|
| `ct-session` | Cookie JWT HS256 partagé entre abonnement et next-journal-numerique |
| `ct-subscriber` | Collection Strapi v5 dans strapi-journal-numerique pour les abonnés next-journal-numerique |
| `ct-subscription` | Collection Strapi v5 dans strapi-journal-numerique pour les abonnements |
| `SESSION_SECRET` | Clé de signature JWT (doit être identique entre next-journal-numerique et abonnement) |
| SSO bootstrap | Mécanisme actuel : next-journal-numerique appelle abonnement pour récupérer les données abonné |
| Entitlements | Droits calculés : `digitalArticles`, `pdfEditions` |
| Migration | Copie des subscribers strapi-abonnement-numerique → strapi-journal-numerique (non destructive) |
