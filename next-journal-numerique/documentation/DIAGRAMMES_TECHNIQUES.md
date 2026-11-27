# DIAGRAMMES TECHNIQUES & ARCHITECTURE VISUELLE
## Plateforme Numérique Cameroon Tribune (CT)

**Référence** : CT-DOC-VIZ-001  
**Version** : 1.0  
**Date** : Mai 2026  
**Statut** : Document de référence — synchronisé avec le code source  
**Source de vérité** : basé sur les fichiers réels des 5 apps CT-DIGITAL-2026

---

## TABLE DES MATIÈRES

1. [Infrastructure de production](#1-infrastructure-de-production)
2. [Réseau Docker et services](#2-réseau-docker-et-services)
3. [Architecture applicative next-journal-numerique](#3-architecture-applicative-next-journal-numerique)
4. [Architecture applicative abonnement](#4-architecture-applicative-abonnement)
5. [Architecture application mobile](#5-architecture-application-mobile)
6. [Flux d'authentification abonné](#6-flux-dauthentification-abonné)
7. [Flux 2FA administrateur](#7-flux-2fa-administrateur)
8. [Flux de réinitialisation de mot de passe](#8-flux-de-réinitialisation-de-mot-de-passe)
9. [Flux de changement de mot de passe forcé](#9-flux-de-changement-de-mot-de-passe-forcé)
10. [Cycle de vie de l'abonnement](#10-cycle-de-vie-de-labonnement)
11. [Workflow de publication éditoriale](#11-workflow-de-publication-éditoriale)
12. [Chaîne de traitement des requêtes API](#12-chaîne-de-traitement-des-requêtes-api)
13. [Modèle de données — Noyau éditorial](#13-modèle-de-données--noyau-éditorial)
14. [Modèle de données — Système d'abonnement](#14-modèle-de-données--système-dabonnement)
15. [Flux des notifications](#15-flux-des-notifications)
16. [Flux de déploiement](#16-flux-de-déploiement)

---

## 1. INFRASTRUCTURE DE PRODUCTION

```
                              INTERNET
                                 │
                    ┌────────────▼────────────┐
                    │     DNS Hostinger        │
                    │  srv1603650.hstgr.cloud  │
                    └────────────┬────────────┘
                                 │ HTTPS / TLS 1.3
                    ┌────────────▼────────────────────────────────────┐
                    │           NGINX (nginx:alpine)                   │
                    │        Reverse Proxy + SSL Termination           │
                    │        Certificat : Let's Encrypt                │
                    │                                                  │
                    │  :80   ──────────────────► redirect HTTPS       │
                    │  :443  ──────────────────► nextjs:3000           │
                    │  :444  ──────────────────► next-journal-numerique:3000        │
                    │  :1337 ──────────────────► strapi:1337           │
                    │  :1338 ──────────────────► strapi-journal-numerique:1337        │
                    └────┬─────────┬─────────────┬──────────────┬─────┘
                         │         │             │              │
              ┌──────────▼──┐ ┌────▼──────┐ ┌───▼────────┐ ┌──▼───────────┐
              │  next-journal-numerique  │ │ strapi-journal-numerique │ │   nextjs   │ │   strapi     │
              │ (éditorial) │ │ (strapi-journal-numerique) │ │(abonnement)│ │(back-abonnt) │
              │  Next.js 16 │ │ Strapi v5 │ │ Next.js 16 │ │  Strapi v5   │
              │  :3000      │ │  :1337    │ │  :3000     │ │  :1337       │
              └──────────┬──┘ └────┬──────┘ └────────────┘ └──────┬───────┘
                         │         │                               │
                         │    ┌────▼──────┐                 ┌──────▼──────┐
                         │    │ ct-mysql-1│                 │ ct-postgres │
                         │    │ MySQL 8.0 │                 │ Postgres 16 │
                         │    │  :3306    │                 │  :5432      │
                         │    └───────────┘                 └─────────────┘
                         │
                    ┌────▼──────────────────────────┐
                    │   CLOUDFLARE R2 (externe)      │
                    │   Médias abonnement (S3-like)  │
                    └───────────────────────────────┘

    ┌────────────────────────────────────────────────────────────┐
    │  MOBILE                                                     │
    │  ┌──────────────────────┐    API REST (:1337)              │
    │  │ App mobile iOS/Android│ ──────────────────► strapi      │
    │  │ Expo SDK 52           │                                  │
    │  └──────────────────────┘                                  │
    └────────────────────────────────────────────────────────────┘
```

---

## 2. RÉSEAU DOCKER ET SERVICES

```
╔═══════════════════════════════════════════════════════════════════╗
║               RÉSEAU DOCKER  journal-numerique-net  (bridge interne)             ║
║                                                                   ║
║  ┌───────────────┐   ┌───────────────┐   ┌───────────────────┐  ║
║  │   nginx       │   │  next-journal-numerique    │   │   nextjs          │  ║
║  │  nginx:alpine │   │  ghcr.io/...  │   │  ghcr.io/...      │  ║
║  │               │   │  :3000        │   │  :3000            │  ║
║  │  Expose :     │   │  restart:     │   │  restart:         │  ║
║  │  80, 443,     │   │  unless-      │   │  unless-stopped   │  ║
║  │  444, 1337,   │   │  stopped      │   │                   │  ║
║  │  1338         │   └───────┬───────┘   └──────────┬────────┘  ║
║  └───────┬───────┘           │ API fetch             │ API fetch  ║
║          │                   ▼                       ▼           ║
║          │  ┌───────────────────┐   ┌───────────────────────┐   ║
║          │  │    strapi-journal-numerique      │   │      strapi           │   ║
║          │  │    ghcr.io/...    │   │      ghcr.io/...      │   ║
║          │  │    :1337          │   │      :1337            │   ║
║          │  │    restart:       │   │  Middlewares :        │   ║
║          │  │    unless-stopped │   │  ▸ global::auth-check │   ║
║          │  └────────┬──────────┘   │  ▸ global::rate-limit │   ║
║          │           │ SQL          └──────────┬────────────┘   ║
║          │           ▼                         │ SQL             ║
║          │  ┌───────────────┐   ┌──────────────▼─────────────┐  ║
║          │  │    mysql      │   │         postgres            │  ║
║          │  │  mysql:8.0    │   │      postgres:16-alpine     │  ║
║          │  │  :3306        │   │         :5432               │  ║
║          │  │ Volume:       │   │      Volume: postgres_data  │  ║
║          │  │ mysql_data    │   │                             │  ║
║          │  └───────────────┘   └─────────────────────────────┘  ║
║                                                                   ║
║  Volumes nommés persistants :                                     ║
║  ▸ mysql_data          ▸ strapi_journal_numerique_uploads                       ║
║  ▸ postgres_data       ▸ strapi_uploads                          ║
║                                                                   ║
║  Montages hôte → container :                                      ║
║  ▸ /opt/ct/nginx.conf → /etc/nginx/nginx.conf                    ║
║  ▸ /etc/letsencrypt   → /etc/letsencrypt (read-only)             ║
╚═══════════════════════════════════════════════════════════════════╝
```

---

## 3. ARCHITECTURE APPLICATIVE next-journal-numerique

```
next-journal-numerique/
│
├── app/                          Next.js App Router (Server Components par défaut)
│   ├── layout.tsx                RootLayout → Header + Footer + Providers
│   ├── page.tsx                  Accueil → Home.tsx
│   ├── [rubrique]/
│   │   └── page.tsx              Pages rubriques dynamiques
│   ├── articles/[slug]/
│   │   └── page.tsx              Page article → ArticleDetail + Paywall
│   ├── kiosque/
│   │   ├── page.tsx              Kiosque (liste éditions PDF)
│   │   └── archives/page.tsx     Archives
│   ├── gouvernement/             Module gouvernemental
│   ├── personnalites/            Personnalités publiques
│   ├── emplois/                  Emplois + Appels d'offres
│   ├── search/                   Recherche full-text
│   └── subscription/             Page d'abonnement (CTA)
│
├── src-pages/                    Composants page (logique client)
│   ├── Home.tsx
│   ├── Article.tsx               ← Contient la logique paywall (client-side)
│   ├── Rubrique.tsx
│   └── ...
│
├── components/
│   ├── Header.tsx                Navigation 3 niveaux
│   ├── Footer.tsx                5 colonnes, fond #101820
│   ├── ArticleCard.tsx           3 variantes (default, featured, compact)
│   ├── KiosqueReader.tsx         Lecteur PDF intégré
│   └── ui/                       55 composants shadcn/Radix
│
├── lib/
│   ├── rubricConfig.ts           8 rubriques : couleurs, héros, animations
│   ├── hooks.ts                  useArticles, useRubric, useEditions, ...
│   ├── editionAccess.ts          Logique droits accès PDF
│   └── utils.ts
│
└── globals.css                   @theme inline — tokens CSS Tailwind v4
    ├── --color-ct-green: #0A8A43
    ├── --color-ct-red: #F21F26
    ├── --color-ct-blue: #1FA9E1
    ├── --color-ct-yellow: #E8C21A
    └── --color-ct-anthracite: #1D2939

     ┌─────────────────────────────────────────────────┐
     │  FLUX DE DONNÉES (Server Component → Client)    │
     │                                                 │
     │  Server Component (app/)                        │
     │      │ fetch() avec STRAPI_JOURNAL_NUMERIQUE_API_TOKEN (serveur)│
     │      ▼                                          │
     │  strapi-journal-numerique Strapi API                             │
     │      │ JSON {data: [...], meta: {pagination}}   │
     │      ▼                                          │
     │  Props → Client Component (src-pages/)          │
     │      │ State local, interactions UI             │
     │      ▼                                          │
     │  Rendu HTML (hydration minimale)                │
     └─────────────────────────────────────────────────┘
```

---

## 4. ARCHITECTURE APPLICATIVE ABONNEMENT

```
abonnement/
│
├── app/
│   ├── layout.tsx
│   ├── connexion/page.tsx        ← Login + 2FA (admin) + forgot password
│   ├── changer-mot-de-passe/     ← Forced password change (mustChangePassword)
│   ├── (subscriber)/             ← Route group : session requise
│   │   ├── layout.tsx            ← Vérifie session + mustChangePassword
│   │   ├── espace-abonne/        ← Dashboard abonné
│   │   ├── securite/             ← Changement mot de passe volontaire
│   │   ├── profil/               ← Informations personnelles
│   │   └── abonnement/           ← État et renouvellement
│   │
│   └── api/                      ← Route handlers Next.js
│       ├── auth/
│       │   ├── login/route.ts    ← POST login → JWT → cookie
│       │   ├── session/route.ts  ← GET session courante
│       │   ├── logout/route.ts   ← DELETE cookie
│       │   └── change-password/route.ts
│       ├── subscriber/
│       │   └── [id]/route.ts     ← GET/PUT profil abonné
│       └── email/
│           └── password-reset/route.ts
│
├── lib/
│   ├── session.ts                ← getSession() via jose (JWT edge)
│   ├── subscriber-password.ts    ← verifySubscriberLoginPassword()
│   └── forced-password-change.ts ← localStorage sync mustChangePassword
│
└── components/
    └── pages/
        ├── ChangePasswordPage.tsx  ← Forced change (pas de mdp actuel requis)
        ├── ForgotPasswordPage.tsx  ← "Contacter l'administration" (auto-reset désactivé)
        └── ...

     ┌───────────────────────────────────────────────────────────┐
     │  FLUX SESSION (cookie → header → back)                    │
     │                                                           │
     │  Browser                                                  │
     │    │ Cookie httpOnly "ct-session" (JWT HS256)             │
     │    ▼                                                       │
     │  Next.js Route Handler (app/api/**/route.ts)              │
     │    │ getSession() → décoder JWT → { id, email, type, ... }│
     │    │ headers: X-Account-Id, X-Account-Type                │
     │    ▼                                                       │
     │  strapi-abonnement-numerique Strapi                                   │
     │    │ global::auth-check valide l'identité                 │
     │    │ global::rate-limit (10 req/15min/IP)                 │
     │    ▼                                                       │
     │  Réponse JSON → Route Handler → Response.json()           │
     └───────────────────────────────────────────────────────────┘
```

---

## 5. ARCHITECTURE APPLICATION MOBILE

```
expo-abonnement-numerique/
│
├── app/                          Expo Router (file-based routing)
│   ├── _layout.tsx               Root layout + app-context provider
│   ├── connexion.tsx             Login screen
│   ├── onboarding.tsx            Premier lancement (4 slides)
│   ├── reinitialiser-mot-de-passe.tsx  Reset par lien/token
│   ├── changer-mot-de-passe.tsx  Forced change (mustChangePassword)
│   │
│   └── (subscriber)/             Route group : session requise
│       ├── _layout.tsx           Vérifie auth + mustChangePassword
│       └── (tabs)/               Bottom tab navigator
│           ├── index.tsx         Accueil / Dashboard
│           ├── actualites.tsx    Liste articles
│           ├── profil.tsx        Profil abonné
│           ├── securite.tsx      Changement mot de passe
│           └── notifications.tsx Paramètres notifications
│
├── components/
│   ├── ct-ui/                    Bibliothèque UI custom
│   │   ├── Button.tsx
│   │   ├── Card.tsx
│   │   ├── Hero.tsx
│   │   ├── Screen.tsx            ScrollView avec padding
│   │   └── index.ts
│   └── page-header.tsx           Barre navigation avec titre + retour
│
├── constants/
│   └── theme.ts                  Colors, Spacing, Radius
│
├── contexts/
│   └── app-context.tsx           État global : user, login, logout,
│                                 changePassword, resetPassword
│
└── lib/
    ├── helpers.ts                ASSETS, formatters
    └── storage.ts                AsyncStorage : hasSeenOnboarding, ...

     ┌───────────────────────────────────────────────────────────┐
     │  FLUX DE NAVIGATION (état d'authentification)             │
     │                                                           │
     │  Lancement app                                            │
     │    │                                                      │
     │    ├─ Pas vu onboarding ? ──────────────► /onboarding     │
     │    │                                                      │
     │    ├─ Non authentifié ? ────────────────► /connexion      │
     │    │                                                      │
     │    ├─ mustChangePassword === true ? ───► /changer-mdp     │
     │    │                                                      │
     │    └─ Authentifié + OK ─────────────────► /(subscriber)/  │
     │                                           (tabs)/         │
     └───────────────────────────────────────────────────────────┘
```

---

## 6. FLUX D'AUTHENTIFICATION ABONNÉ

```
┌────────────┐     ┌──────────────────────────┐     ┌────────────────────┐
│  Client    │     │  Next.js (app/api/auth)   │     │  strapi-abonnement-numerique   │
│ (Browser / │     │                          │     │  (Strapi + PG)     │
│  Mobile)   │     │                          │     │                    │
└─────┬──────┘     └──────────────┬───────────┘     └─────────┬──────────┘
      │                           │                           │
      │  POST /api/auth/login     │                           │
      │  { email, password }      │                           │
      ├──────────────────────────►│                           │
      │                           │  GET /subscribers         │
      │                           │  filters[email]=...       │
      │                           ├──────────────────────────►│
      │                           │                           │
      │                           │  ← { subscriber data }   │
      │                           │◄──────────────────────────┤
      │                           │                           │
      │                           │  verifySubscriberLoginPassword()
      │                           │  ▸ bcrypt.compare(input, stored)
      │                           │  ▸ fallback legacy plain text
      │                           │                           │
      │                           ├── auth-check.ts ─────────►│
      │                           │  Vérifie :               │
      │                           │  ▸ deletedAt null        │
      │                           │  ▸ isActive === true     │
      │                           │  ▸ accountStatus ≠ suspendu
      │                           │  ▸ lockedUntil < now     │
      │                           │  ▸ non blacklisté        │
      │                           │                           │
      │  ← 401 si échec           │                           │
      │  (failedLoginAttempts++)  │                           │
      │◄──────────────────────────┤                           │
      │                           │                           │
      │                           │  Succès → créer JWT HS256 │
      │                           │  Payload :               │
      │                           │  { id, email, name,      │
      │                           │    accountType,          │
      │                           │    mustChangePassword,   │
      │                           │    subscription, expiry } │
      │                           │                           │
      │                           │  Set-Cookie: ct-session  │
      │                           │  httpOnly, Secure,       │
      │                           │  SameSite:Lax, 30j       │
      │                           │                           │
      │  ← 200 { success: true,  │                           │
      │    mustChangePassword,    │                           │
      │    accountType }          │                           │
      │◄──────────────────────────┤                           │
      │                           │                           │
      │  Si mustChangePassword:   │                           │
      │  → redirect /changer-mdp  │                           │
      │                           │                           │
      │  Sinon :                  │                           │
      │  → redirect /(subscriber) │                           │
      └───────────────────────────┘
```

---

## 7. FLUX 2FA ADMINISTRATEUR

```
┌──────────────┐     ┌───────────────────────┐     ┌─────────────────────┐
│    Admin     │     │  Next.js /connexion   │     │  strapi-abonnement-numerique    │
└──────┬───────┘     └──────────┬────────────┘     └──────────┬──────────┘
       │                        │                             │
       │  Saisit email + mdp    │                             │
       ├───────────────────────►│                             │
       │                        │  POST /api/auth/login       │
       │                        ├────────────────────────────►│
       │                        │                             │
       │                        │  ← { requires2FA: true,    │
       │                        │      twoFAEmail: "..." }    │
       │                        │◄────────────────────────────┤
       │                        │                             │
       │  ← Affiche OTP screen  │                             │
       │◄───────────────────────┤                             │
       │                        │                             │
       │  Saisit code 6 chiffres│                             │
       │  (application TOTP)    │                             │
       ├───────────────────────►│                             │
       │                        │  POST /api/auth/verify-2fa  │
       │                        │  { email, code }            │
       │                        ├────────────────────────────►│
       │                        │                             │
       │                        │  Validation TOTP           │
       │                        │                             │
       │                        │  Succès → JWT + Cookie     │
       │                        │◄────────────────────────────┤
       │                        │                             │
       │  ← redirect /(admin)   │                             │
       │◄───────────────────────┤                             │
       │                        │                             │
       │  Échec → reset inputs  │                             │
       │  focus OTP[0]          │                             │
       └────────────────────────┘
```

---

## 8. FLUX DE RÉINITIALISATION DE MOT DE PASSE

```
                 ADMIN                              ABONNÉ
                   │                                  │
    Crée reset dans Strapi admin              Reçoit e-mail / code
    (strapi-abonnement-numerique)                               │
           │                                         │
           ▼                                         │
  ┌────────────────────────────────────────────────────────────────┐
  │              strapi-abonnement-numerique (password-reset service)          │
  │                                                                │
  │  createEmailReset(subscriberId)     createCodeReset(subscriberId)
  │  ─────────────────────────────     ─────────────────────────── │
  │  token = randomHex(96)              code = XXXX-XXXX           │
  │  tokenHash = bcrypt(token, 12)      (charset sans O/0/I/1/L)   │
  │  expiresAt = now + 24h              expiresAt = now + 72h      │
  │                                                                │
  │  Sauvegarde password_reset {                                   │
  │    tokenHash (private),                                        │
  │    method: "email" | "code",                                   │
  │    status: "pending",                                          │
  │    expiresAt, subscriber_id,                                   │
  │    createdByAdmin, createdByAdminEmail, createdByAdminName     │
  │  }                                                             │
  │                                                                │
  │  Envoie e-mail avec lien ou code                               │
  └────────────────────────────────────────────────────────────────┘
           │                                         │
           │                                         │
  Abonné clique le lien             Abonné saisit le code XXXX-XXXX
  /reinitialiser-mot-de-passe?      (écran dédié — non encore dans mobile)
   token=...&email=...                       │
           │                                 │
           └──────────────────┬──────────────┘
                              │
                              ▼
              ┌───────────────────────────────────────┐
              │  Validation du token / code            │
              │                                       │
              │  1. Chercher password_reset par email  │
              │  2. bcrypt.compare(input, tokenHash)  │
              │  3. status === "pending"               │
              │  4. expiresAt > now                    │
              │                                       │
              │  Si invalide → 400 "Token expiré"     │
              └──────────────────┬────────────────────┘
                                 │ Valide
                                 ▼
              ┌───────────────────────────────────────┐
              │  Abonné saisit nouveau mot de passe   │
              │                                       │
              │  assertPasswordPolicy(newPassword)    │
              │  → 8+ chars, 1 MAJ, 1 chiffre         │
              │                                       │
              │  assertNotRecentlyUsed(newPassword,   │
              │    passwordHistoryHashes)             │
              │  → Pas dans les 3 derniers hashes     │
              └──────────────────┬────────────────────┘
                                 │ OK
                                 ▼
              ┌───────────────────────────────────────┐
              │  updateSubscriberPassword()           │
              │                                       │
              │  newHash = bcrypt.hash(pwd, 12)       │
              │  subscriber.password = newHash        │
              │  subscriber.passwordHistoryHashes ←   │
              │    [newHash, ...derniers_2]            │
              │  subscriber.failedLoginAttempts = 0   │
              │  subscriber.lockedUntil = null        │
              │  subscriber.mustChangePassword = false│
              │                                       │
              │  password_reset.status = "used"       │
              │  password_reset.usedAt = now          │
              └──────────────────┬────────────────────┘
                                 │
                                 ▼
                      ← 200 "Mot de passe réinitialisé"
                      Redirect → /connexion
```

---

## 9. FLUX DE CHANGEMENT DE MOT DE PASSE FORCÉ

```
  Abonné se connecte (mustChangePassword === true)
           │
           ▼
  ┌─────────────────────────────────────────────────────────────┐
  │  Web (ChangePasswordPage.tsx)    Mobile (changer-mdp.tsx)   │
  │                                                             │
  │  ▸ GET /api/auth/session         ▸ useApp().user            │
  │  ▸ Si mustChangePassword:false   ▸ Si !mustChangePassword   │
  │    → redirect /espace-abonne       → router.replace(tabs)   │
  │                                                             │
  │  Formulaire :                    Formulaire :               │
  │  ▸ PAS de champ "mdp actuel"     ▸ PAS de champ "mdp actuel"│
  │  ▸ Nouveau mdp + confirmation    ▸ Nouveau mdp + confirmation│
  └───────────────────────┬─────────────────────────────────────┘
                          │  POST (web) ou appel context (mobile)
                          ▼
  ┌────────────────────────────────────────────────────────────┐
  │  POST /api/auth/change-password                            │
  │  body: { newPassword, confirmPassword }                    │
  │  (forcedChange: session.mustChangePassword === true)       │
  │                                                            │
  │  → currentPassword NON requis (forcedChange mode)          │
  │  → assertPasswordPolicy(newPassword)                       │
  │  → assertNotRecentlyUsed(newPassword, hashes)              │
  │  → bcrypt.hash(newPassword, 12)                            │
  │  → PUT subscriber { password, mustChangePassword: false }  │
  │  → Marquer pending resets comme utilisés (best-effort)     │
  │  → Créer nouveau JWT { mustChangePassword: false }         │
  │  → Set-Cookie (remplace l'ancien)                          │
  └───────────────────────┬────────────────────────────────────┘
                          │
               ┌──────────▼──────────┐
               │  Web               │  Mobile
               │  POST /api/logout   │  (pas de logout forcé
               │  redirect /connexion│   — redirection directe)
               │  ?passwordChanged=1 │
               └─────────────────────┘
```

---

## 10. CYCLE DE VIE DE L'ABONNEMENT

```
                    ┌──────────────────────────┐
                    │   CRÉATION (Admin SOPECAM)│
                    │   subscriber créé         │
                    │   mustChangePassword=true │
                    │   accountStatus="actif"   │
                    └─────────────┬────────────┘
                                  │
                                  ▼
                         ┌─────────────┐
                         │   ACTIF ✅  │◄────────────────────────┐
                         │             │                         │
                         │ isActive=T  │                         │
                         │ status=actif│                         │
                         └──────┬──────┘                         │
                                │                                │
              ┌─────────────────┼─────────────────────────┐     │
              │                 │                         │     │
              ▼                 ▼                         ▼     │
    ┌──────────────┐   ┌──────────────────┐   ┌───────────────┐ │
    │  SUSPENDU 🔒 │   │ EN EXPIRATION ⚠️ │   │  SUPPRIMÉ 🗑️  │ │
    │              │   │                  │   │               │ │
    │ accountStatus│   │ expiry - 30 jours│   │ deletedAt ≠   │ │
    │ ="suspendu"  │   │ Emails J-30/J-15 │   │   null        │ │
    │              │   │ /J-7/J-3/J-1/J0  │   │ (soft delete) │ │
    │ Accès bloqué │   └────────┬─────────┘   └───────────────┘ │
    │ sauf renewal │            │                                │
    └──────┬───────┘            ▼                                │
           │          ┌──────────────────┐                       │
           │          │   EXPIRÉ ❌      │                       │
           │          │                  │                       │
           │          │ expiry < today   │                       │
           │          │ J+1/J+3/J+7      │                       │
           │          │ emails relance   │                       │
           │          └────────┬─────────┘                       │
           │                   │                                  │
           └───────────────────┼──────────────────────────────────┘
                               │  Renouvellement (Admin ou self)
                               └──────► MàJ expiry + accountStatus="actif"

  ┌──────────────────────────────────────────────────────────────┐
  │  TÂCHES CRON (strapi-abonnement-numerique/config/cron-tasks.ts)          │
  │                                                              │
  │  ┌─ 0 * * * *  (toutes les heures) ──────────────────────┐  │
  │  │  Expire les password_resets et renewal_intents périmés │  │
  │  └────────────────────────────────────────────────────────┘  │
  │                                                              │
  │  ┌─ 0 8 * * *  (quotidien 08:00 WAT) ────────────────────┐  │
  │  │  Pipeline expiration abonnements :                     │  │
  │  │  • Envoi emails J-30, J-15, J-7, J-3, J-1, J0         │  │
  │  │  • Relances post-expiration J+1, J+3, J+7             │  │
  │  │  • Anti-doublon : skip si dernier email < 20h         │  │
  │  └────────────────────────────────────────────────────────┘  │
  │                                                              │
  │  ┌─ */15 * * * *  (toutes les 15 min) ───────────────────┐  │
  │  │  Détection nouvelles éditions → push notification     │  │
  │  │  Envoi à tous les abonnés actifs                      │  │
  │  └────────────────────────────────────────────────────────┘  │
  └──────────────────────────────────────────────────────────────┘
```

---

## 11. WORKFLOW DE PUBLICATION ÉDITORIALE

```
  Journaliste / Rédacteur                    Strapi strapi-journal-numerique
  ──────────────────────────────────────────────────────────

  1. RÉDACTION
     Ouvre strapi-journal-numerique admin (:1338/admin)
          │
          ▼
     Content Manager → Articles → + Create
          │
          ├── Titre, sous-titre, slug (auto)
          ├── Rubrique (relation obligatoire)
          ├── Auteur (relation)
          ├── Cover image (upload média)
          ├── Corps de l'article (CKEditor Blocks)
          ├── isPremium: true/false
          ├── isBreaking, isFeatured, isSponsored
          └── Tags (json)

  2. BROUILLON (draftAndPublish uniquement sur Article)
     Sauvegarde → status: "draft"
     Pas visible sur le site public
          │
          ▼
  3. RELECTURE / CORRECTION
     Modifier les champs
     Prévisualiser (si configuré)
          │
          ▼
  4. PUBLICATION
     Clic sur [Publish]
     publishedAt = now
     status: "published"
          │
          ▼
  5. DIFFUSION (automatique)
          │
          ├── API REST disponible immédiatement
          │   GET /api/articles?filters[publishedAt][$notNull]=true
          │
          ├── Revalidation Next.js cache (si configuré)
          │   → Pages rubriques + accueil mis à jour
          │
          └── Cron 15min → détecte nouvelle édition
              → Notification push aux abonnés actifs

  6. DÉPUBLICATION (si nécessaire)
     Article → [Unpublish]
     publishedAt = null, status: "draft"
     Article disparaît immédiatement du site

  ┌─────────────────────────────────────────────────────┐
  │  Seul le content type ARTICLE a draftAndPublish.    │
  │  Tous les autres (Rubrique, Auteur, Personnalité,   │
  │  KiosqueEdition, etc.) sont publiés dès création.   │
  └─────────────────────────────────────────────────────┘
```

---

## 12. CHAÎNE DE TRAITEMENT DES REQUÊTES API

```
  CLIENT (Browser / Mobile / Next.js Server)
       │
       │  HTTP Request
       ▼
  ┌─────────────────────────────────────────────────────────────────┐
  │  NGINX (reverse proxy)                                          │
  │  ▸ Termine TLS                                                  │
  │  ▸ Redirige vers le bon service (port 1337 ou 1338)            │
  │  ▸ Headers de sécurité (HSTS, X-Frame-Options, etc.)           │
  └──────────────────────────────────┬──────────────────────────────┘
                                     │
          ┌──────────────────────────┴──────────────────────────┐
          │                                                     │
          ▼                                                     ▼
  ┌───────────────────┐                             ┌──────────────────────┐
  │  strapi-journal-numerique (:1337)  │                             │ strapi-abonnement-numerique(:1337)│
  │  API publique     │                             │  API authentifiée    │
  │                   │                             │                      │
  │  Strapi v5        │                             │  Strapi v5           │
  │  Middlewares std  │                             │  Middlewares custom  │
  └────────┬──────────┘                             └──────────┬───────────┘
           │                                                   │
           ▼                                                   ▼
  ┌─────────────────────────────────────────────────────────────────┐
  │  MIDDLEWARE STACK strapi-abonnement-numerique (config/middlewares.ts)        │
  │                                                                 │
  │  1. strapi::logger          → logge chaque requête              │
  │  2. strapi::errors          → formate les erreurs               │
  │  3. strapi::cors            → FRONTEND_URL + Vercel + Hostinger │
  │  4. strapi::security        → headers sécurité                  │
  │  5. strapi::body            → parse JSON body                   │
  │  6. global::rate-limit      → 10 req/15min/IP sur 14 paths      │
  │  7. global::auth-check      → valide X-Account-Id + Type        │
  │     ▸ Admin : isActive, non blacklisté                         │
  │     ▸ Subscriber : deletedAt null, isActive, status, blacklist │
  │     ▸ Expiré → 403 sauf endpoints renouvellement               │
  │  8. strapi::router          → dispatch vers le controller       │
  └──────────────────────────────────────┬──────────────────────────┘
                                         │
                                         ▼
                                ┌────────────────────┐
                                │  Controller / Service│
                                │  (factory Strapi v5) │
                                └─────────┬────────────┘
                                          │
                                          ▼
                                 ┌────────────────┐
                                 │  PostgreSQL    │
                                 │  (ct-postgres) │
                                 └────────────────┘
```

---

## 13. MODÈLE DE DONNÉES — NOYAU ÉDITORIAL

```
  strapi-journal-numerique (MySQL 8.0)

  ┌─────────────────────┐         ┌───────────────────────┐
  │       ARTICLE       │         │       RUBRIC          │
  ├─────────────────────┤ N──►  1 ├───────────────────────┤
  │ id (PK)             │         │ id (PK)               │
  │ document_id (UUID)  │         │ document_id (UUID)    │
  │ title      [req]    │         │ name       [req]      │
  │ subtitle            │         │ slug (uid) [req]      │
  │ description (280c)  │         │ description           │
  │ slug (uid) [req]    │         │ color                 │
  │ cover (media FK)    │         │ icon                  │
  │ imageCaption        │         │ heroImage (media)     │
  │ body (CKEditor)     │         └───────────────────────┘
  │ isPremium   [false] │
  │ isSponsored [false] │         ┌───────────────────────┐
  │ isBreaking  [false] │         │       AUTHOR          │
  │ isFeatured  [false] │         ├───────────────────────┤
  │ readTime            │  N──►1  │ id (PK)               │
  │ views       [0]     │         │ document_id (UUID)    │
  │ tags (json)         │         │ name      [req]       │
  │ publishedDate       │         │ slug (uid)            │
  │ blocks (dynamiczone)│         │ email                 │
  │ publishedAt ──────────────────► DRAFT/PUBLISHED       │
  │ createdAt           │         │ bio                   │
  │ updatedAt           │         │ initials              │
  ├─────────────────────┤         │ avatar (media)        │
  │ FK author_id ──────────────► AUTHOR                   │
  │ FK rubric_id ──────────────► RUBRIC                   │
  │ FK category_id ────────────► CATEGORY                 │
  └─────────────────────┘         └───────────────────────┘

  ┌──────────────────┐   ┌────────────────────┐   ┌──────────────┐
  │    CATEGORY      │   │  KIOSQUE_EDITION   │   │ BREAKING_NEWS│
  ├──────────────────┤   ├────────────────────┤   │ (Single Type)│
  │ name [req]       │   │ title [req]         │   ├──────────────┤
  │ slug (uid)       │   │ issueNumber [req]   │   │ title        │
  │ description      │   │ publicationDate     │   │ content      │
  │ color            │   │ pdfUrl [req]        │   │ isActive     │
  └──────────────────┘   │ coverImage          │   └──────────────┘
                         │ pageCount           │
                         │ isAvailable [true]  │
                         └────────────────────┘

  ┌──────────────────────────────────────────────────────┐
  │   MODULE GOUVERNEMENT                                │
  │                                                      │
  │  GOVERNMENT_PERSONALITY 1──►N GOVERNMENT_MANDATE     │
  │  ├── name [req]               ├── title [req]        │
  │  ├── slug (uid)               ├── startDate          │
  │  ├── photo (media)            ├── endDate            │
  │  ├── bio                      ├── isCurrent [false]  │
  │  └── birthDate                └── FK personality     │
  │                                   FK function        │
  │  GOVERNMENT_FUNCTION              FK events (N)      │
  │  ├── title [req]                                     │
  │  ├── ministry                GOVERNMENT_EVENT        │
  │  └── level (enum)            ├── title [req]         │
  │                              ├── date [req]          │
  │                              └── description         │
  └──────────────────────────────────────────────────────┘
```

---

## 14. MODÈLE DE DONNÉES — SYSTÈME D'ABONNEMENT

```
  strapi-abonnement-numerique (PostgreSQL 16)

  ┌───────────────────────────────────────────────────────────────┐
  │                        SUBSCRIBER                             │
  ├───────────────────────────────────────────────────────────────┤
  │ id (PK, int)                                                  │
  │ document_id (UUID)                                            │
  │ name              [req]          ← Nom complet               │
  │ email             [req, unique]  ← Identifiant de connexion   │
  │ phone                            ← Téléphone                 │
  │ phoneNumber                                                   │
  │ preferredResetChannel [email|sms|whatsapp]  default: email   │
  │ company                          ← Entreprise (Corporate)    │
  │ category                         default: "personnel"        │
  │ accountStatus                    default: "actif"            │
  │ subscription                     ← Nom de la formule         │
  │ expiry                           ← Date d'expiration (string)│
  │ registeredAt                                                  │
  │ lastAccess                                                    │
  │ isActive          [true]                                      │
  │ mustChangePassword [true]         ← Forcé à la création      │
  │ readingProgress   (json)          ← {articleSlug: position}  │
  │ readingBookmarks  (json)          ← [articleSlug, ...]       │
  │ lastDeviceRevocationAt (datetime)                             │
  │ deletedAt         (datetime)      ← Soft delete              │
  │ ─── Champs PRIVÉS (jamais dans réponse API) ───              │
  │ password          (bcrypt hash)                              │
  │ passwordHistoryHashes (json)      ← [hash1, hash2, hash3]   │
  │ failedLoginAttempts [0]           ← Incrémenté à chaque échec│
  │ lockedUntil       (datetime)      ← Verrouillage temporaire  │
  │ defaultPasswordHash               ← Hash du mdp initial admin│
  │ resetToken        (private)       ← Token en clair (legacy)  │
  │ resetTokenExpiry  (private)                                   │
  └─────────────────────────────────────────┬─────────────────────┘
                                            │ 1──►N
  ┌─────────────────────────────────────────▼─────────────────────┐
  │                      PASSWORD_RESET                           │
  ├───────────────────────────────────────────────────────────────┤
  │ id (PK)                                                       │
  │ document_id (UUID)                                            │
  │ tokenHash         [req, PRIVATE]  ← bcrypt(token, 12)        │
  │ method            [email|code|sms|whatsapp]                   │
  │ status            [pending|used|expired]  default: pending    │
  │ expiresAt         [req]            ← email: +24h, code: +72h │
  │ usedAt            (datetime)       ← Rempli après utilisation │
  │ createdByAdmin    (string)                                    │
  │ createdByAdminEmail (email)                                   │
  │ createdByAdminName  (string)                                  │
  │ FK subscriber_id                                              │
  └───────────────────────────────────────────────────────────────┘

  ┌────────────────────────────────────┐   ┌────────────────────────┐
  │         BLACKLIST                  │   │    SUBSCRIPTION_PLAN   │
  ├────────────────────────────────────┤   ├────────────────────────┤
  │ email [req, unique]                │   │ name [req]             │
  │ reason                             │   │ price                  │
  │ createdAt                          │   │ duration (months)      │
  └────────────────────────────────────┘   │ features (json)        │
                                           │ isActive [true]        │
  ┌────────────────────────────────────┐   └────────────────────────┘
  │        RENEWAL_INTENT              │
  ├────────────────────────────────────┤
  │ status [pending|confirmed|expired] │
  │ planId                             │
  │ requestedAt                        │
  │ expiresAt                          │
  │ FK subscriber_id                   │
  └────────────────────────────────────┘
```

---

## 15. FLUX DES NOTIFICATIONS

```
  ┌─────────────────────────────────────────────────────────────┐
  │              CRON : */15 * * * * (toutes les 15 min)        │
  │              strapi-abonnement-numerique/config/cron-tasks.ts           │
  └───────────────────────────────┬─────────────────────────────┘
                                  │
                                  ▼
             Strapi détecte une nouvelle édition kiosque
             (kiosque_edition avec isAvailable=true depuis < 15min)
                                  │
                                  ▼
             Charger tous les subscribers actifs
             (isActive=true, accountStatus="actif", deletedAt=null)
                                  │
                  ┌───────────────┴───────────────────┐
                  │                                   │
                  ▼                                   ▼
          Notification push                   E-mail (SMTP)
          (expo-server-sdk si mobile)         noreply@cameroun-tribune.cm
                  │                                   │
                  ▼                                   ▼
          App mobile reçoit                   Abonné reçoit
          la notification push                l'e-mail "Nouvelle édition"
  ┌────────────────────────────────────────────────────────────┐
  │              CRON : 0 8 * * * (quotidien 08:00 WAT)        │
  │              Pipeline d'expiration abonnements             │
  └───────────────────────────────┬────────────────────────────┘
                                  │
                                  ▼
             Pour chaque subscriber dont expiry est dans :
                                  │
         ┌────────┬────────┬──────┼──────┬────────┬────────┐
         │        │        │      │      │        │        │
         ▼        ▼        ▼      ▼      ▼        ▼        ▼
       J-30    J-15     J-7    J-3    J-1      J0       J+1/3/7
     Rappel  Rappel  Urgent  Urgent Final!  Expiré!  Relances
    anticip. interm.  ─────────────────── email ────────────►
                                  │
                      Anti-doublon : skip si dernier email
                      envoyé il y a moins de 20h
```

---

## 16. FLUX DE DÉPLOIEMENT

```
  DÉVELOPPEUR                    VPS srv1603650.hstgr.cloud
  ──────────────────────────────────────────────────────────

  1. Développement local
     ├── git checkout -b feature/xxx
     ├── Développement + tests
     └── git push origin feature/xxx

  2. Review & merge
     ├── Pull Request sur GitHub
     ├── Revue de code
     └── Merge sur main

  3. Déploiement VPS (manuel)

     SSH: ssh root@srv1603650.hstgr.cloud
          │
          ├── cd /tmp/{{repo}} && git pull
          │
          ├── docker build -t ghcr.io/theophile67446/{{image}}:latest .
          │   (avec --build-arg NEXT_PUBLIC_STRAPI_URL=... si Next.js)
          │
          ├── cd /opt/ct
          │   docker compose up -d --no-deps {{service}}
          │
          └── docker compose restart nginx  ← OBLIGATOIRE
                   │
                   │  Pourquoi obligatoire ?
                   │  Container recréé = nouvelle IP Docker interne
                   │  Nginx cache les IPs DNS → 502 sans restart
                   │
          └── docker image prune -f

  4. Vérification post-déploiement
     ├── docker compose ps       → tous "running"
     ├── /opt/ct/scripts/health-check.sh → tous 200
     └── Logs récents : docker compose logs --tail=30 {{service}}

  ┌────────────────────────────────────────────────────────┐
  │  ROLLBACK (si problème détecté)                        │
  │                                                        │
  │  Méthode rapide (image encore en cache) :              │
  │  docker tag {{image}}:<old-tag> {{image}}:latest       │
  │  docker compose up -d --no-deps {{service}}            │
  │  docker compose restart nginx                          │
  │                                                        │
  │  Méthode git (rebuild depuis commit précédent) :       │
  │  cd /tmp/{{repo}}                                      │
  │  git checkout <COMMIT_HASH>                            │
  │  docker build ... && docker compose up -d ...          │
  │  docker compose restart nginx                          │
  │  # puis git checkout main quand corrigé                │
  └────────────────────────────────────────────────────────┘

  ÉTAT DES REGISTRES D'IMAGES (GHCR)
  ──────────────────────────────────
  next-journal-numerique    : ghcr.io/theophile67446/next-journal-numerique:latest
  strapi-journal-numerique     : ghcr.io/theophile67446/strapi-journal-numerique:latest
  abonnement  : ghcr.io/theophile67446/next-abonnement-numerique:latest
  back-abonnt : ghcr.io/theophile67446/strapi-abonnement-numerique:latest
```

---

## ANNEXE — LÉGENDE DES DIAGRAMMES

| Symbole | Signification |
|---|---|
| `──►` | Flux de données ou appel |
| `◄──` | Réponse ou retour |
| `│` | Séquence temporelle ou hiérarchie |
| `├──` | Branche conditionnelle |
| `┌─ ─┐` | Bloc de traitement |
| `[req]` | Champ obligatoire |
| `[false]` | Valeur par défaut |
| `(private)` | Champ exclu des réponses API publiques |
| `FK` | Clé étrangère (relation) |
| `1──►N` | Relation un-à-plusieurs |
| `N──►1` | Relation plusieurs-à-un |
| `●` | Point de décision / condition |
| `✅` | État actif / succès |
| `❌` | État inactif / échec |
| `⚠️` | État d'avertissement |

---

*CT-DOC-VIZ-001 — Diagrammes Techniques & Architecture Visuelle — Mai 2026*  
*Basé sur le code source réel des 5 applications CT-DIGITAL-2026*  
*Voir aussi : [ARCHITECTURE_TECHNIQUE.md](ARCHITECTURE_TECHNIQUE.md) (stack détaillée) et [BASE_DONNEES_LOGIQUE_METIER.md](BASE_DONNEES_LOGIQUE_METIER.md) (ERD complet)*
