# CONTEXT IA — strapi-abonnement-numerique
# CT-DIGITAL-2026 — API Abonnés Cameroon Tribune

## PROJET
Strapi v5 — API REST abonnés de Cameroon Tribune (SOPECAM).
Gère : authentification, abonnements, éditions, paiements, notifications, support.
Base de données PostgreSQL. Consommé par abonnement (Next.js :443) et expo-abonnement-numerique (Expo).

## STACK
- Strapi v5.46.0 — Document Service API
- TypeScript 5
- PostgreSQL — base de données (jamais accès direct externe)
- Node.js 18 LTS
- Docker — réseau journal-numerique-net
- Cloudflare R2 — stockage médias
- bcrypt cost 12 — hachage mots de passe
- Port d'écoute : 1337

## ARCHITECTURE
```
src/
  api/
    auth/               → login, logout, change-password, reset-password
    subscriber/         → profil abonné, soft delete (deletedAt)
    subscription/       → abonnements actifs
    subscription-offer/ → offres disponibles
    password-reset/     → tokens email (hex 96 chars, 24h) + codes XXXX-XXXX (72h)
    device/             → appareils enregistrés
    edition/            → éditions kiosque
    edition-type/       → types d'édition
    notification/       → notifications individuelles
    notification-batch/ → envois groupés
    invoice/            → factures
    payment-transaction/→ transactions paiement
    renewal-intent/     → intentions renouvellement
    blacklist/          → emails bloqués (niveau email)
    campaign/           → campagnes email/push
    campaign-recipient/ → destinataires campagne
    activity-log/       → audit trail complet
    admin-account/      → comptes admin
    support-ticket/     → tickets support
    platform-setting/   → paramètres plateforme
    platform-state/     → état de la plateforme
    push/               → notifications push
    signup-otp/         → OTP inscription
    site-asset/         → assets site
    article/ author/ category/ about/ global/ email/ import/
  middlewares/
    auth-check.ts       → vérifie X-Account-Id + X-Account-Type headers
    rate-limit.ts       → 10 req/15min, in-memory Map, clé IP+route
  utils/
  extensions/
  index.ts              → bootstrap : 3 crons planifiés
config/
  database.ts           → PostgreSQL config
  middlewares.ts        → enregistrement auth-check + rate-limit
```

## CONVENTIONS ABSOLUES

### Strapi v5 — Document Service API
- TOUJOURS `strapi.documents("api::subscriber.subscriber")` — JAMAIS `strapi.entityService`
- documentId (UUID string) — PAS id integer
- Factory defaults pour controllers/services/routes

### Sécurité — Mots de passe (bcrypt cost 12)
```typescript
import bcrypt from "bcrypt";
const BCRYPT_COST = 12;

// Hachage obligatoire
const hash = await bcrypt.hash(plainPassword, BCRYPT_COST);

// Vérification
const valid = await bcrypt.compare(plainPassword, hash);

// Politique : 8+ chars, 1 majuscule, 1 chiffre
function assertPasswordPolicy(password: string): void {
  if (password.length < 8) throw new Error("8 caractères minimum");
  if (!/[A-Z]/.test(password)) throw new Error("1 majuscule requise");
  if (!/[0-9]/.test(password)) throw new Error("1 chiffre requis");
}

// Historique — 3 derniers hachages (champ PRIVATE passwordHistoryHashes)
async function assertNotRecentlyUsed(password: string, hashes: string[]): Promise<void> {
  for (const h of hashes.slice(-3)) {
    if (await bcrypt.compare(password, h)) throw new Error("Mot de passe récemment utilisé");
  }
}
```

### Middleware auth-check (enregistré globalement)
```typescript
// src/middlewares/auth-check.ts
export default (_config, { strapi }) => async (ctx, next) => {
  const accountId = ctx.request.headers["x-account-id"];
  const accountType = ctx.request.headers["x-account-type"];
  if (!accountId || !accountType) return ctx.unauthorized("Headers manquants");

  if (accountType === "subscriber") {
    const [sub] = await strapi.documents("api::subscriber.subscriber").findMany({
      filters: { id: parseInt(accountId), deletedAt: { $null: true }, isActive: true },
    });
    if (!sub) return ctx.forbidden("Compte introuvable ou inactif");
    ctx.state.subscriber = sub;
  }
  await next();
};
```

### Subscriber — champs critiques
```typescript
// Champs publics (réponses API)
email, firstName, lastName, phone, isActive, subscriptionStatus,
mustChangePassword, preferredResetChannel, createdAt, updatedAt

// Champs PRIVÉS — JAMAIS dans les réponses
password                    // bcrypt hash, cost 12
passwordHistoryHashes       // JSON array, 3 derniers hash
defaultPasswordHash         // hash mdp initial (admin-set)
failedLoginAttempts         // int, reset à 0 après succès
lockedUntil                 // DateTime, null si non verrouillé (5 échecs → lock)
deletedAt                   // soft delete uniquement
```

### Password Reset
```typescript
// Token email : hex 96 chars, expiry 24h
const token = crypto.randomBytes(48).toString("hex"); // 96 chars
const tokenHash = await bcrypt.hash(token, BCRYPT_COST); // stocker tokenHash

// Code XXXX-XXXX : 2 segments hex 4 chars
const part1 = crypto.randomBytes(2).toString("hex").toUpperCase();
const part2 = crypto.randomBytes(2).toString("hex").toUpperCase();
const code = `${part1}-${part2}`; // expiry 72h

// Après utilisation : isUsed: true + invalider tous les tokens actifs
```

### Crons (src/index.ts — bootstrap)
```typescript
// 3 tâches planifiées :
// 1. "0 * * * *"    — hourly : cleanup tokens/codes expirés (isUsed ou expiresAt < now)
// 2. "0 8 * * *"    — daily 08:00 WAT : pipeline expiration
//    J-30, J-7, J-1 : email d'avertissement
//    J+1             : subscriptionStatus → "expired"
//    J+7             : isActive = false
// 3. "*/15 * * * *" — toutes 15min : nouvelles éditions → push notifications
```

### Variables d'environnement
- `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_NAME`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`
- `JWT_SECRET`, `APP_KEYS`, `API_TOKEN_SALT`, `ADMIN_JWT_SECRET`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` — envoi emails
- `AWS_ACCESS_KEY_ID`, `AWS_ACCESS_SECRET`, `AWS_BUCKET`, `AWS_REGION` — R2 upload
- Port d'écoute : 1337

## CYCLE DE VIE ABONNEMENT
```
actif → J-30 email → J-7 email → J-1 email → J+1 expiré → J+7 désactivé
                                                              ↑
                                               admin peut réactiver, suspendre,
                                               ou soft-delete à tout moment
```

## STATUTS (subscriptionStatus)
`active` | `expired` | `suspended` | `pending`

## RÈGLES CRITIQUES — NE JAMAIS FAIRE
- ❌ `strapi.entityService` (v4) — toujours `strapi.documents()` (v5)
- ❌ Stocker un mot de passe en clair — bcrypt cost 12 obligatoire
- ❌ Retourner `password`, `passwordHistoryHashes`, `tokenHash` dans les réponses
- ❌ Supprimer physiquement un abonné — toujours soft delete (`deletedAt`)
- ❌ Exposer PostgreSQL hors réseau Docker journal-numerique-net
- ❌ Désactiver auth-check sur routes protégées
- ❌ `populate: "*"` — populate sélectif uniquement
- ❌ Ignorer `failedLoginAttempts` — verrouiller après 5 échecs
- ❌ Créer un token de reset sans expiry — toujours 24h (email) ou 72h (code)

## RELATIONS INTER-PROJETS
- abonnement (../abonnement) : consomme via route handlers Next.js, :443
- expo-abonnement-numerique (../expo-abonnement-numerique) : consomme directement, :1337
- strapi-journal-numerique (../ct/strapi-journal-numerique) : API éditoriale séparée, :1338
- VPS : srv1603650.hstgr.cloud, Docker journal-numerique-net, Nginx → :1337/api

## DOCUMENTATION COMPLÈTE
Voir ct/documentation/ :
- ARCHITECTURE_TECHNIQUE.md (CT-DOC-DEV-001)
- BASE_DONNEES_LOGIQUE_METIER.md (CT-DOC-DEV-002)
- SPECIFICATION_API_BACKEND.md (CT-DOC-DEV-005)
- MODELE_SQL_COMPLET.md (CT-DOC-DB-001)
- CAHIER_SECURITE_CONFORMITE.md (CT-DOC-SEC-001)
- PLAN_DEPLOIEMENT_EXPLOITATION.md (CT-DOC-OPS-001)
- DIAGRAMMES_TECHNIQUES.md (CT-DOC-VIZ-001)
- PROMPT_IA_MASTER.md (CT-DOC-IA-001)
