# Cahier Sécurité & Conformité — Cameroon Tribune Numérique

**Référence** : CT-DOC-SEC-001  
**Version** : 1.0  
**Date** : Mai 2026  
**Périmètre** : strapi-abonnement-numerique · strapi-journal-numerique · front-abonnement · next-journal-numerique · expo-abonnement-numerique · infrastructure VPS

---

## Table des matières

1. [Architecture de sécurité globale](#1-architecture-de-sécurité-globale)
2. [Authentification & Sessions](#2-authentification--sessions)
3. [Gestion des mots de passe](#3-gestion-des-mots-de-passe)
4. [Sécurité API — strapi-abonnement-numerique](#4-sécurité-api--strapi-abonnement-numerique)
5. [Sécurité API — strapi-journal-numerique](#5-sécurité-api--strapi-journal-numerique)
6. [Permissions par rôle](#6-permissions-par-rôle)
7. [Sécurité réseau & infrastructure](#7-sécurité-réseau--infrastructure)
8. [Protection des données](#8-protection-des-données)
9. [Logs & Audit](#9-logs--audit)
10. [Tâches planifiées (Cron)](#10-tâches-planifiées-cron)
11. [Gestion des incidents & blocages](#11-gestion-des-incidents--blocages)
12. [Sauvegardes](#12-sauvegardes)
13. [Conformité & RGPD](#13-conformité--rgpd)
14. [Matrice des risques](#14-matrice-des-risques)
15. [Points de vigilance & lacunes identifiées](#15-points-de-vigilance--lacunes-identifiées)

---

## 1. Architecture de sécurité globale

### 1.1 Modèle de défense en profondeur

```
Internet
    │
    ▼
┌─────────────────────────────────────────────────┐
│  NGINX  — Terminaison TLS (HTTPS), proxy inverse │
│  Ports publics : 443 (abonnement) · 444 (CT)     │
│  Ports API    : 1337 (abonnement) · 1338 (CT)    │
└─────────────────┬───────────────────────────────┘
                  │ Réseau Docker journal-numerique-net (interne)
    ┌─────────────┼─────────────────┐
    ▼             ▼                 ▼
┌────────┐  ┌──────────┐  ┌────────────┐
│next-journal-numerique│  │back-ab   │  │strapi-journal-numerique     │
│:3000   │  │:1337     │  │:1337       │
└────────┘  └────┬─────┘  └─────┬──────┘
                 │               │
            ┌────▼──┐      ┌─────▼──┐
            │MySQL  │      │MySQL   │
            │ab-db  │      │ct-db   │
            │:3306  │      │:3306   │
            └───────┘      └────────┘
```

**Principes appliqués :**
- Les bases de données **ne publient aucun port** sur l'hôte VPS
- Toute communication inter-conteneurs passe par `journal-numerique-net` (réseau Docker privé)
- La terminaison TLS est assurée par Nginx — les backends communiquent en HTTP simple en interne
- Chaque backend a sa propre base de données isolée

### 1.2 Surfaces d'attaque exposées

| Port VPS | Service | Exposition |
|---|---|---|
| 443 | Nginx → front-abonnement | Public |
| 444 | Nginx → next-journal-numerique | Public |
| 1337 | Nginx → strapi-abonnement-numerique API | Public (API) |
| 1338 | Nginx → strapi-journal-numerique API | Public (API) |
| 22 | SSH VPS | Restreint (clé SSH) |
| 3306 | MySQL | ❌ Non exposé |

---

## 2. Authentification & Sessions

### 2.1 strapi-abonnement-numerique — Système custom JWT

Le backend abonnement n'utilise **pas** le système d'authentification natif Strapi. Il implémente un système JWT maison via le frontend Next.js.

#### Flux d'authentification

```
POST /api/auth/login  { email, password, accountType }
    ↓
Vérification bcrypt du mot de passe (ou plaintext legacy)
    ↓
Vérification du statut du compte (actif / suspendu / expiré / deleted)
    ↓
Si admin + 2FA activé → retourne { requires2FA: true }
    ↓
Création du JWT signé : { userId, email, accountType, mustChangePassword }
    ↓
Set-Cookie: session (httpOnly, secure, sameSite: lax, maxAge: 30 jours)
```

#### Paramètres JWT

| Paramètre | Valeur |
|---|---|
| Algorithme | HS256 |
| Secret | `JWT_SECRET` (variable d'environnement) |
| Durée de validité | 30 jours |
| Auto-refresh | Si < 7 jours restants à chaque requête authentifiée |
| Transmission | Cookie `httpOnly`, `Secure`, `SameSite: Lax` |
| Payload | `userId`, `email`, `accountType`, `mustChangePassword` |

#### Cookie de session

```typescript
// lib/session.ts
{
  httpOnly: true,
  secure: true,          // HTTPS uniquement en production
  sameSite: "lax",       // Protection CSRF partielle
  maxAge: 30 * 24 * 60 * 60,  // 30 jours en secondes
  path: "/"
}
```

#### Headers d'identification (strapi-abonnement-numerique)

Le frontend injecte l'identité dans chaque requête vers le backend via des headers HTTP :

```
X-Account-Id:    {documentId de l'abonné ou admin}
X-Account-Type:  subscriber | admin
X-Account-Email: {email} (optionnel, pour audit)
```

Ces headers sont **vérifiés par le middleware `auth-check`** à chaque requête.

### 2.2 strapi-journal-numerique — Strapi Users & Permissions

Le backend CT éditorial utilise le système natif Strapi :

| Paramètre | Valeur |
|---|---|
| Algorithme | HS256 |
| Secret | `JWT_SECRET` (variable d'environnement) |
| Transmission | Header `Authorization: Bearer {token}` |
| Durée | 30 jours (configurable admin) |

### 2.3 Authentification à deux facteurs (2FA)

Disponible uniquement pour les comptes **admin** de la plateforme abonnement.

```
Activation : POST /api/auth/2fa/setup
Confirmation: POST /api/auth/2fa/confirm  { code }
Vérification: POST /api/auth/2fa/verify   { email, code }
Désactivation: POST /api/auth/2fa/disable
```

- Code OTP à 6 chiffres (TOTP standard)
- Le secret 2FA est stocké dans le champ `twoFactorSecret` de `admin-account` (champ `private`)
- Les abonnés n'ont pas accès à la 2FA

### 2.4 Gestion des appareils

Le système abonnement trace les appareils connectés :

- **Fingerprint** de l'appareil enregistré à chaque connexion
- **Quota par défaut** : 3 appareils simultanés maximum
- **Révocation** : l'abonné peut révoquer ses appareils (cooldown de 7 jours)
- **Alerte** : notification si le quota est dépassé (`deviceOverflow`)

---

## 3. Gestion des mots de passe

### 3.1 Hachage

Tous les mots de passe sont hachés avec **bcrypt, coût 12** avant stockage :

```typescript
import bcrypt from "bcryptjs";
const hashed = await bcrypt.hash(password, 12);
```

Les anciens mots de passe en clair sont **migrés automatiquement** vers bcrypt à la première connexion réussie.

Le champ `tokenHash` des réinitialisations est aussi stocké en bcrypt — jamais en clair.

### 3.2 Politique de mot de passe (strapi-abonnement-numerique)

Vérifiée côté backend dans `assertPasswordPolicy()` :

```
✅ Minimum 8 caractères
✅ Au moins 1 lettre majuscule
✅ Au moins 1 chiffre
❌ Caractère spécial : non obligatoire
```

### 3.3 Historique des mots de passe

Les 3 derniers hashs sont conservés dans `passwordHistoryHashes` (champ JSON `private`). La réutilisation d'un des 3 derniers mots de passe est **refusée** par le service `password-reset` :

```
"Vous ne pouvez pas réutiliser l'un de vos 3 derniers mots de passe."
```

### 3.4 Flux de réinitialisation

Deux méthodes disponibles, déclenchées **uniquement par un administrateur** :

| Méthode | Endpoint admin | Token | Validité | Notification |
|---|---|---|---|---|
| **Email** | `POST /api/password-resets/subscribers/:id/email` | Token hex 96 chars (bcrypt) | **24 heures** | Email avec lien HTTPS |
| **Code** | `POST /api/password-resets/subscribers/:id/code` | Code `XXXX-XXXX` alphanumérique (bcrypt) | **72 heures** | Email générique — code transmis par agent |

> **Self-service désactivé** : la page "mot de passe oublié" du front web ne déclenche pas d'email automatique. L'abonné doit contacter le support ou son commercial.

### 3.5 Table `password_resets` — Audit trail

Chaque opération de réinitialisation est tracée :

```json
{
  "subscriberId":       "documentId de l'abonné",
  "subscriberEmail":    "email au moment de la création",
  "tokenHash":          "[bcrypt — champ private — jamais exposé en API]",
  "method":             "email | code | sms | whatsapp",
  "createdByAdmin":     "documentId admin déclencheur",
  "createdByAdminEmail":"email de l'admin",
  "createdByAdminName": "nom de l'admin",
  "expiresAt":          "datetime d'expiration",
  "usedAt":             "datetime de consommation (null si non utilisé)",
  "status":             "pending | used | expired"
}
```

Le champ `tokenHash` est marqué `"private": true` dans le schéma Strapi — il n'est **jamais** retourné par l'API REST.

### 3.6 Verrouillage de compte

Les champs suivants sont trackés sur chaque abonné :

| Champ | Type | Rôle |
|---|---|---|
| `failedLoginAttempts` | integer | Compteur d'échecs de connexion |
| `lockedUntil` | datetime | Date de fin de verrouillage |

Le service `password-reset` remet à zéro ces deux champs après une réinitialisation réussie :

```typescript
await strapi.documents(subscriberUid).update({
  data: {
    mustChangePassword: false,
    failedLoginAttempts: 0,
    lockedUntil: null,
  }
});
```

---

## 4. Sécurité API — strapi-abonnement-numerique

### 4.1 Stack middleware (ordre d'exécution)

```
Requête entrante
    ↓
strapi::logger          → Log de chaque requête HTTP
    ↓
strapi::errors          → Normalisation des erreurs
    ↓
strapi::security        → Headers sécurité + CSP
    ↓
strapi::cors            → Vérification Origin
    ↓
strapi::poweredBy / query / body / session / favicon / public
    ↓
global::auth-check      → Vérification session + statut compte
    ↓
global::rate-limit      → Limitation de débit sur endpoints sensibles
    ↓
Contrôleur métier
```

### 4.2 Rate limiting

**Implémentation** : in-memory (`Map<string, RateEntry>`) par `{IP}:{path}`.  
**Nettoyage** : toutes les 5 minutes (purge des entrées expirées).

| Paramètre | Valeur |
|---|---|
| Fenêtre | 15 minutes |
| Maximum | 10 requêtes par IP par endpoint |
| Réponse | HTTP 429 + header `X-RateLimit-*` |
| Log | `WARN [rate-limit] Blocked {IP} on {path}` |

**Endpoints protégés :**

```
/api/auth/login
/api/auth/2fa/verify
/api/auth/2fa/setup
/api/auth/2fa/confirm
/api/auth/2fa/disable
/api/email/password-reset
/api/email/reset-password
/api/password-resets/complete-email
/api/password-resets/change-forced-password
/api/password-resets/subscribers
/api/subscribers/verify-default-password
/api/subscribers/:id/reset-default-password
/api/email/welcome
/api/email/subscriber-notification
```

> **Limite** : le store est in-memory. Un redémarrage du processus Strapi réinitialise tous les compteurs. En production multi-instance, utiliser Redis.

### 4.3 Middleware auth-check

Vérifié à chaque requête qui inclut `X-Account-Id` + `X-Account-Type` :

**Pour les admins :**
- `isActive === false` → 403 `account_disabled`
- Email dans la table `blacklist` → 403 `account_blacklisted`

**Pour les abonnés :**
- `deletedAt` non null ou `isActive === false` → 403 `account_disabled`
- `accountStatus === 'suspendu'` → 403 `account_suspended`
- `accountStatus === 'expiré'` → 403 `account_expired` (sauf endpoints de renouvellement)
- Email dans la table `blacklist` → 403 `account_blacklisted`

**Ressources admin-only** (refus si `accountType !== 'admin'`) :

```
/api/admin-accounts
/api/edition-types
/api/subscription-offers
/api/notification-batches
/api/campaigns
/api/platform-setting
/api/password-resets
/api/subscribers (liste, création, suppression)
```

**Endpoints publics (sans auth)** :

```
/api/auth/*                             → Login, 2FA
/api/password-resets/complete-email     → Finaliser reset par lien
/api/password-resets/change-forced-password → Changement forcé
```

### 4.4 CORS

```typescript
origin: [
  process.env.FRONTEND_URL || 'http://localhost:3000',
  'https://next-abonnement-numerique-rknl.vercel.app',
  'https://srv1603650.hstgr.cloud',
],
methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
headers: ['Content-Type', 'Authorization', 'Accept', 'Range',
          'X-Account-Id', 'X-Account-Type'],
```

### 4.5 Content Security Policy (strapi-abonnement-numerique)

```
connect-src: 'self' https:
img-src:     'self' data: blob: market-assets.strapi.io {R2_PUBLIC_URL}
media-src:   'self' data: blob: market-assets.strapi.io {R2_PUBLIC_URL}
upgradeInsecureRequests: désactivé (null)
```

### 4.6 Headers sécurité automatiques (Strapi)

| Header | Valeur |
|---|---|
| `X-Frame-Options` | `SAMEORIGIN` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `no-referrer` |
| `X-DNS-Prefetch-Control` | `off` |
| `X-Download-Options` | `noopen` |

---

## 5. Sécurité API — strapi-journal-numerique

### 5.1 Middlewares actifs

```
strapi::logger · strapi::errors · strapi::security · strapi::cors
strapi::poweredBy · strapi::query · strapi::body · strapi::session
strapi::favicon · strapi::public
```

**Pas de middleware custom** : ni `auth-check`, ni `rate-limit`.

### 5.2 Content Security Policy (strapi-journal-numerique)

Configurée pour autoriser CKEditor (éditeur de texte riche de l'admin Strapi) :

```
script-src:  'self' https://cdn.ckeditor.com
connect-src: 'self' https://proxy-event.ckeditor.com
img-src:     'self' data: blob: market-assets.strapi.io
media-src:   'self' data: blob:
```

### 5.3 Modèle de permissions strapi-journal-numerique

Basé sur le système natif **Strapi Users & Permissions** :

- Rôle `Public` : lecture seule sur les contenus publiés (articles, rubriques, kiosque…)
- Rôle `Authenticated` : accès étendu selon configuration admin
- Admin Strapi : accès CRUD complet via le panel

La logique paywall (`isPremium: true`) est **entièrement côté frontend Next.js** — Strapi ne bloque pas l'accès aux articles premium.

---

## 6. Permissions par rôle

### 6.1 strapi-abonnement-numerique

| Rôle | Périmètre |
|---|---|
| **Anonyme** | `POST /api/auth/login`, `POST /api/auth/2fa/verify`, `POST /api/password-resets/complete-email`, `GET /api/editions` (public), `GET /api/subscription-offers` |
| **Abonné** (`subscriber`) | Lecture/mise à jour de son propre profil, gestion de ses appareils, ses notifications, ses tickets support, lecture du kiosque actif, renouvellement |
| **Admin** (`admin`) | CRUD complet sur tous les content types, gestion des abonnés, envoi de notifications, reset de mots de passe, configuration plateforme |

### 6.2 strapi-journal-numerique

| Rôle | Périmètre |
|---|---|
| **Public** | `find` + `findOne` sur tous les contenus publiés (sauf PromoCode `findOne`) |
| **Authenticated** | Public + `GET /api/users/me`, `findOne` PromoCode |
| **Admin Strapi** | Accès complet panel + API |

### 6.3 Isolation abonné / abonné

Un abonné **ne peut pas accéder aux données d'un autre abonné**. L'isolation est assurée par :

1. Le middleware `auth-check` vérifie que `subscribersSelfMatch[1] === accountId` pour les opérations `GET`/`PUT` sur `/api/subscribers/:id`
2. Les notifications, tickets et appareils sont filtrés par `subscriberId` dans les contrôleurs

---

## 7. Sécurité réseau & infrastructure

### 7.1 Réseau Docker

```yaml
# journal-numerique-net — réseau bridge interne
networks:
  journal-numerique-net:
    driver: bridge

# MySQL : aucun port publié
services:
  mysql-ab:
    networks: [journal-numerique-net]
    # ports: non défini → inaccessible depuis l'hôte
```

Les bases de données ne sont accessibles que depuis les conteneurs du même réseau `journal-numerique-net`.

### 7.2 TLS / HTTPS

- Certificats gérés par Nginx (Let's Encrypt recommandé)
- Tous les endpoints publics servis en HTTPS
- `upgradeInsecureRequests` désactivé côté strapi-abonnement-numerique (Nginx gère la redirection)
- Cookies session avec flag `Secure` (HTTPS uniquement en production)

### 7.3 Accès SSH au VPS

- Authentification par clé SSH recommandée (désactiver l'authentification par mot de passe)
- Port SSH : 22 (restreindre via `AllowUsers` ou fail2ban)
- Pas d'accès root direct (utiliser `sudo`)

### 7.4 Variables d'environnement sensibles

Ne jamais commiter dans le dépôt Git :

| Variable | Usage |
|---|---|
| `JWT_SECRET` | Signature des tokens JWT |
| `APP_KEYS` | Clés Strapi (4 chaînes base64) |
| `ADMIN_JWT_SECRET` | JWT panel admin Strapi |
| `API_TOKEN_SALT` | Salt tokens API Strapi |
| `DATABASE_PASSWORD` | Mot de passe MySQL |
| `STRAPI_API_TOKEN` | Token accès API depuis le frontend |
| `R2_PUBLIC_URL` | URL publique Cloudflare R2 |
| `FRONTEND_URL` | URL autorisée par CORS |

---

## 8. Protection des données

### 8.1 Champs `private` — jamais exposés par l'API

Strapi marque les champs sensibles comme `"private": true` dans les schémas. Ces champs sont **automatiquement exclus** de toutes les réponses REST :

| Content type | Champs private |
|---|---|
| `subscriber` | `password`, `passwordHistoryHashes`, `failedLoginAttempts`, `lockedUntil`, `defaultPasswordHash`, `resetToken`, `resetTokenExpiry` |
| `password-reset` | `tokenHash` |
| `admin-account` | `password`, `twoFactorSecret` (si existant) |

### 8.2 Données personnelles stockées

| Donnée | Localisation | Justification |
|---|---|---|
| Nom, email, téléphone | `subscriber` | Identification et communication |
| Mot de passe (bcrypt) | `subscriber.password` | Authentification |
| Historique MDP (bcrypt) | `subscriber.passwordHistoryHashes` | Politique de non-réutilisation |
| Adresse IP (logs) | Strapi logger, rate-limiter | Sécurité, détection brute-force |
| Fingerprint appareil | `device` | Contrôle multi-appareils |
| Progression lecture | `subscriber.readingProgress` | Fonctionnalité kiosque |
| Logs d'activité | `activity-log` | Audit, support |
| Email dans password-resets | `password_resets.subscriberEmail` | Audit trail reset |

### 8.3 Soft delete des abonnés

Les abonnés ne sont pas supprimés physiquement. Le champ `deletedAt` est renseigné :

```typescript
// Le middleware auth-check bloque l'accès si deletedAt est défini
if (!subscriber || subscriber.deletedAt || subscriber.isActive === false) {
  ctx.status = 403;
  ctx.body = { error: 'account_disabled' };
}
```

### 8.4 Tokens de réinitialisation — Sécurité

- Token email : `crypto.randomBytes(48).toString('hex')` — 96 caractères hexadécimaux = 384 bits d'entropie
- Code admin : 8 caractères parmi l'alphabet `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (sans O/0/I/1 pour éviter les confusions) = ~40 bits
- Les deux sont **hashés en bcrypt** avant stockage — une fuite de la base ne permet pas de rejouer les tokens

---

## 9. Logs & Audit

### 9.1 Strapi logger (`strapi::logger`)

Chaque requête HTTP entrante est loguée automatiquement :

```
[2026-05-25 08:00:01.234] info: GET /api/articles 200 45ms
[2026-05-25 08:00:02.891] warn: [rate-limit] Blocked 203.0.113.42 on /api/auth/login (11 requests)
[2026-05-25 08:00:10.012] error: [auth-check] Error checking account abc123: ...
```

Niveaux : `debug` · `info` · `warn` · `error`

### 9.2 Table `activity-log` (strapi-abonnement-numerique)

Les actions significatives des abonnés et admins sont enregistrées dans `activity-log` :

| Action tracée | Déclencheur |
|---|---|
| Connexion réussie | `POST /api/auth/login` |
| Changement de mot de passe | Profil ou page `/changer-mot-de-passe` |
| Modification du profil | Support ticket résolu |
| Création d'abonnement | Souscription |
| Renouvellement | Paiement validé |
| Envoi de notification | Admin |
| Reset de mot de passe | Admin |

### 9.3 Audit trail des resets (table `password_resets`)

Chaque opération de réinitialisation est tracée avec :
- L'identité de l'admin déclencheur (`createdByAdmin`, `createdByAdminEmail`, `createdByAdminName`)
- La méthode utilisée (`email`, `code`)
- L'horodatage de création et de consommation (`usedAt`)
- Le statut final (`pending` → `used` ou `expired`)

### 9.4 Logs cron

Les tâches planifiées produisent des logs structurés :

```
[cron/password-reset] 3 reset(s) expiré(s)
[cron] expiry-check ok : 2 expirés, relances {"J-30":5,"J-7":12}
[cron/new-edition] abc123documentId → 847 abonnés
[cron] email failed to user@example.cm: SMTP connection refused
```

---

## 10. Tâches planifiées (Cron)

Définies dans `strapi-abonnement-numerique/config/cron-tasks.ts` :

### 10.1 Toutes les heures — `0 * * * *`

```
Expire les password_resets dont expiresAt < now (status: pending → expired)
Expire les renewal_intents en attente dépassés
```

### 10.2 Quotidien à 08h00 — `0 8 * * *`

Pipeline d'expiration des abonnements :

```
Pour chaque subscription (actif ou expiré) :
  ├── daysLeft < 0 && status !== 'expiré'
  │     → Passe subscription.subscriptionStatus → 'expiré'
  │     → Passe subscriber.accountStatus → 'expiré'
  │
  ├── daysLeft in [29-31] && notifReminder30 ON
  │     → Notification + email "J-30 : Renouvellement à prévoir"
  │
  ├── daysLeft in [15, 7, 3, 1, 0] && notifReminder7 ON
  │     → Notification + email "Abonnement bientôt expiré"
  │
  └── daysLeft in [-1, -3, -7] && notifReminder7 ON
        → Notification + email "Réactivation abonnement"
```

Anti-doublon : vérifie si une notification similaire a été envoyée dans les 20 dernières heures avant d'envoyer.

### 10.3 Toutes les 15 minutes — `*/15 * * * *`

```
Cherche les éditions publiées (status: 'publié') dont notifiedAt est null
Pour chaque édition trouvée :
  → Crée une notification in-app pour chaque abonné actif
  → Envoie un email (best-effort, erreur non bloquante)
  → Met notifiedAt = now pour éviter les doublons
```

---

## 11. Gestion des incidents & blocages

### 11.1 Table `blacklist`

Permet de bloquer définitivement une adresse email :

```typescript
// auth-check.ts
const isBlacklisted = async (identifier: string) => {
  const blacklisted = await strapi.documents('api::blacklist.blacklist').findMany({
    filters: { identifier, isActive: true }
  });
  return blacklisted?.length > 0;
};
```

Un email en liste noire retourne `403 account_blacklisted` pour **toute requête authentifiée**, admin ou abonné.

### 11.2 Suspension de compte

Via `subscriber.accountStatus = 'suspendu'` :
- Toutes les requêtes retournent `403 account_suspended`
- L'abonné ne peut pas renouveler son abonnement
- L'abonné ne peut pas se connecter

### 11.3 Désactivation de compte admin

Via `admin-account.isActive = false` :
- Toutes les requêtes admin retournent `403 account_disabled`
- La 2FA n'est pas vérifiée (bloqué avant)

### 11.4 Compte supprimé (soft delete)

Via `subscriber.deletedAt = datetime` :
- Le compte est bloqué par `auth-check` (`403 account_disabled`)
- Les données restent en base pour des raisons d'audit
- Non visible dans les listes admin (filtre `deletedAt: null`)

### 11.5 Réponses d'erreur d'authentification

| Code erreur | Statut HTTP | Signification |
|---|---|---|
| `session_expired` | 401 | Session manquante ou invalide |
| `account_disabled` | 403 | Compte inactif ou supprimé |
| `account_suspended` | 403 | Compte suspendu par un admin |
| `account_expired` | 403 | Abonnement expiré |
| `account_blacklisted` | 403 | Email en liste noire |

---

## 12. Sauvegardes

### 12.1 Périmètre à sauvegarder

| Élément | Criticité | Fréquence recommandée |
|---|---|---|
| Base MySQL `strapi_ab` (strapi-abonnement-numerique) | **Critique** | Quotidien + avant chaque déploiement |
| Base MySQL `strapi_ct` (strapi-journal-numerique) | **Critique** | Quotidien + avant chaque déploiement |
| Uploads Strapi (`/public/uploads/`) | **Haute** | Quotidien ou synchronisation vers S3/R2 |
| Fichiers `.env` de production | **Critique** | Stockage sécurisé hors VPS (coffre-fort) |
| `docker-compose.vps.yml` + `nginx.vps.conf` | Moyenne | Dans le dépôt Git |

### 12.2 Commande de sauvegarde MySQL

```bash
# Sauvegarde base abonnement
docker exec ct-mysql-ab-1 mysqldump \
  -u strapi_ab -p${DATABASE_PASSWORD} \
  --single-transaction --routines --triggers \
  strapi_ab > /backups/strapi_ab_$(date +%Y%m%d_%H%M).sql

# Sauvegarde base CT
docker exec ct-mysql-ct-1 mysqldump \
  -u strapi_ct -p${DATABASE_PASSWORD} \
  --single-transaction --routines --triggers \
  strapi_ct > /backups/strapi_ct_$(date +%Y%m%d_%H%M).sql

# Compresser
gzip /backups/strapi_ab_*.sql
gzip /backups/strapi_ct_*.sql
```

### 12.3 Restauration

```bash
# Restaurer depuis un dump
gunzip < /backups/strapi_ab_20260525_0800.sql.gz | \
  docker exec -i ct-mysql-ab-1 mysql \
  -u strapi_ab -p${DATABASE_PASSWORD} strapi_ab
```

### 12.4 Rétention recommandée

| Type | Durée |
|---|---|
| Sauvegardes quotidiennes | 30 jours |
| Sauvegardes hebdomadaires | 3 mois |
| Sauvegardes mensuelles | 1 an |
| Avant déploiement majeur | Conservation permanente |

### 12.5 État actuel

> ⚠️ **Aucune automatisation de sauvegarde n'est actuellement configurée** sur le VPS. Les sauvegardes sont manuelles. Mettre en place un cron job ou utiliser la fonctionnalité de snapshot de l'hébergeur Hostinger.

---

## 13. Conformité & RGPD

### 13.1 Base légale du traitement

| Donnée | Base légale | Durée de conservation |
|---|---|---|
| Données d'abonnement (nom, email) | Exécution du contrat | Durée de l'abonnement + 5 ans (obligation légale) |
| Logs d'accès et d'activité | Intérêt légitime (sécurité) | 12 mois recommandés |
| Données de paiement | Exécution du contrat | 10 ans (loi fiscale camerounaise) |
| Fingerprints appareils | Intérêt légitime (sécurité) | Durée de la session + 30 jours |
| Réinitialisations de mot de passe | Intérêt légitime (audit sécurité) | 12 mois recommandés |

### 13.2 Droits des personnes

| Droit | Implémentation actuelle |
|---|---|
| **Accès** | L'abonné peut consulter ses données via `/espace-abonne/profil` |
| **Rectification** | Via ticket support (modification manuelle par l'admin) |
| **Suppression** | Soft delete (`deletedAt`) — pas de suppression physique actuelle |
| **Portabilité** | ❌ Non implémenté — export des données abonné absent |
| **Opposition** | Désabonnement email possible via préférences notifications |

### 13.3 Minimisation des données

- Les champs `private` Strapi garantissent que les hash de mots de passe ne sont jamais exposés en API
- Le `tokenHash` des resets n'est jamais retourné (champ private)
- `X-Account-Email` dans les headers est optionnel (utilisé uniquement pour l'audit admin)

### 13.4 Transferts de données

| Service tiers | Données transmises | Pays |
|---|---|---|
| Hébergeur (Hostinger VPS) | Toutes les données | EU / LT |
| Cloudflare R2 (optionnel) | Fichiers uploadés | US (RGPD applicable) |
| Fournisseur email (Mailersend/Resend) | Email, nom abonné | EU ou US selon config |
| Vercel (déploiement preview) | Code source uniquement | US |

> **Note** : Le Cameroun dispose de la loi n°2010/012 du 21 décembre 2010 relative à la cybersécurité et à la cybercriminalité. Une politique de confidentialité conforme doit être publiée sur le site.

---

## 14. Matrice des risques

| Risque | Probabilité | Impact | Niveau | Mitigation en place |
|---|---|---|---|---|
| Brute-force login | Haute | Élevé | 🔴 Critique | Rate limiting (10 req/15 min/IP) |
| Vol de token de session | Moyenne | Élevé | 🔴 Critique | Cookie httpOnly + Secure + SameSite |
| Injection SQL | Faible | Élevé | 🟠 Élevé | ORM Strapi (requêtes paramétrées) |
| Fuite de mot de passe DB | Faible | Élevé | 🟠 Élevé | bcrypt coût 12, champs private |
| Token reset intercepté | Faible | Élevé | 🟠 Élevé | tokenHash bcrypt, HTTPS uniquement |
| XSS sur le frontend | Moyenne | Moyen | 🟠 Élevé | CSP headers, React escaping auto |
| CSRF | Faible | Moyen | 🟡 Moyen | SameSite: Lax sur les cookies |
| Accès non autorisé entre abonnés | Faible | Élevé | 🟠 Élevé | Vérification `subscriberId === accountId` |
| Déni de service (DoS) | Moyenne | Moyen | 🟡 Moyen | Rate limiting (partiel — pas de protection volumétrique) |
| Perte de données (panne VPS) | Faible | Critique | 🔴 Critique | ⚠️ **Sauvegardes non automatisées** |
| Exposition de secrets Git | Faible | Critique | 🔴 Critique | `.gitignore` sur `.env` — à auditer |
| Rate limiter contournable (redémarrage) | Moyenne | Moyen | 🟡 Moyen | Store in-memory — pas persistant |

---

## 15. Points de vigilance & lacunes identifiées

### 15.1 Lacunes critiques

**1. Sauvegardes non automatisées**  
Aucun cron de backup n'est configuré. Une panne disque entraînerait une perte totale des données.  
→ **Action** : configurer `mysqldump` automatique + rotation sur le VPS ou snapshots Hostinger.

**2. Rate limiter in-memory**  
Le compteur est perdu à chaque redémarrage Strapi. Un redémarrage ciblé contourne la protection.  
→ **Action** : migrer vers un store Redis partagé (`ioredis` + `koa-ratelimit`).

**3. Paywall côté frontend uniquement**  
Les articles `isPremium: true` sont accessibles directement via l'API strapi-journal-numerique sans authentification. Un utilisateur averti peut lire le contenu premium via l'API.  
→ **Action** : implémenter un contrôleur custom Strapi qui masque `body` si `isPremium: true` et JWT absent/invalide.

### 15.2 Lacunes importantes

**4. Déconnexion post-changement de mot de passe (mobile)**  
Sur mobile, après un changement de mot de passe réussi, la session reste active sur tous les appareils. Un attaquant ayant volé la session conserve l'accès 30 jours.  
→ **Action** : invalider toutes les sessions après changement de mot de passe (endpoint `revoke-all-sessions`).

**5. Politique de mot de passe non affichée sur `/changer-mot-de-passe`**  
La page web indique "Aucune contrainte de complexité" alors que le backend impose majuscule + chiffre.  
→ **Action** : supprimer ce message trompeur et afficher les critères réels.

**6. strapi-journal-numerique sans rate limiting**  
Les endpoints `/api/auth/local` et `/api/auth/local/register` de strapi-journal-numerique ne sont pas protégés contre le brute-force.  
→ **Action** : ajouter un middleware rate-limit similaire à strapi-abonnement-numerique.

**7. SMS et WhatsApp non implémentés**  
Le schéma `password_resets.method` inclut `sms` et `whatsapp`, et `subscriber.preferredResetChannel` expose ces options. Appeler ces canaux lève une erreur.  
→ **Action** : masquer ces options dans l'UI admin ou implémenter l'intégration (Twilio, WhatsApp Business API).

### 15.3 Améliorations recommandées

**8. Fail2ban sur le VPS**  
Protection SSH et HTTP contre les scans de ports et les tentatives de connexion répétées.

**9. HTTP Security Headers manquants sur Nginx**  
Ajouter dans `nginx.conf` :
```nginx
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
add_header X-Frame-Options "SAMEORIGIN" always;
add_header X-Content-Type-Options "nosniff" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
```

**10. Monitoring de sécurité**  
Aucun système d'alerte en cas d'activité suspecte (pics de 429, erreurs 403 répétées).  
→ Installer Uptime Kuma (disponibilité) + Sentry (erreurs applicatives).

**11. Export RGPD des données abonné**  
Le droit à la portabilité (RGPD Art. 20) n'est pas implémenté.  
→ Ajouter `GET /api/subscribers/{id}/export` retournant un JSON de toutes les données personnelles.

**12. Rotation des secrets**  
`JWT_SECRET`, `APP_KEYS`, `ADMIN_JWT_SECRET` ne sont jamais rotés. Une rotation annuelle est recommandée (implique l'invalidation de toutes les sessions actives).

---

*Référence* : CT-DOC-SEC-001 | *Dernière mise à jour* : Mai 2026  
*Sources* : `strapi-abonnement-numerique/src/middlewares/`, `strapi-abonnement-numerique/config/`, `strapi-abonnement-numerique/src/api/password-reset/`, `abonnement/lib/session.ts`, `docker-compose.vps.yml`
