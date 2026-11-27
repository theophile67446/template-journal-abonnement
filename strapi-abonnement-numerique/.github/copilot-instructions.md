# GitHub Copilot Instructions — strapi-abonnement-numerique
# CT-DIGITAL-2026 — API Abonnés Cameroon Tribune

## PROJET
Strapi v5 — API REST abonnés de Cameroon Tribune (SOPECAM).
Gère : authentification, abonnements, éditions, paiements, notifications, support.
Base de données PostgreSQL. Consommé par abonnement (:443) et expo-abonnement-numerique (Expo).

## STACK
- Strapi v5.46.0 — Document Service API, TypeScript 5
- PostgreSQL, Node.js 18 LTS, Docker journal-numerique-net, Cloudflare R2
- bcrypt cost 12 — hachage mots de passe
- Port d'écoute : 1337

## TYPES DE CONTENU PRINCIPAUX
```
auth/          → login, logout, change-password, reset-password
subscriber/    → profil abonné, soft delete (deletedAt)
subscription/  → abonnements actifs
password-reset/→ tokens email (hex 96, 24h) + codes XXXX-XXXX (72h)
device/        → appareils enregistrés
edition/       → éditions kiosque
blacklist/     → emails bloqués
activity-log/  → audit trail
support-ticket/→ tickets support

middlewares/
  auth-check.ts   → X-Account-Id + X-Account-Type (global)
  rate-limit.ts   → 10 req/15min in-memory Map
```

## CONVENTIONS ABSOLUES

### Strapi v5 Document Service
```typescript
// TOUJOURS — jamais strapi.entityService
const [sub] = await strapi.documents("api::subscriber.subscriber").findMany({
  filters: { documentId: "xxxx-uuid" },
});

await strapi.documents("api::subscriber.subscriber").update({
  documentId: sub.documentId,
  data: { isActive: false, deletedAt: new Date() },
});
```

### Mots de passe — bcrypt cost 12 OBLIGATOIRE
```typescript
import bcrypt from "bcrypt";
const BCRYPT_COST = 12;

const hash = await bcrypt.hash(password, BCRYPT_COST);
const valid = await bcrypt.compare(password, hash);

// Politique : 8+ chars, 1 majuscule, 1 chiffre
function assertPasswordPolicy(password: string): void {
  if (password.length < 8) throw new Error("8 caractères minimum");
  if (!/[A-Z]/.test(password)) throw new Error("1 majuscule requise");
  if (!/[0-9]/.test(password)) throw new Error("1 chiffre requis");
}

// Historique — 3 derniers hachages (champ PRIVATE passwordHistoryHashes)
async function assertNotRecentlyUsed(pwd: string, hashes: string[]) {
  for (const h of hashes.slice(-3)) {
    if (await bcrypt.compare(pwd, h)) throw new Error("Récemment utilisé");
  }
}
```

### Middleware auth-check
```typescript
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

### Champs PRIVÉS — JAMAIS dans les réponses API
`password`, `passwordHistoryHashes`, `defaultPasswordHash`,
`failedLoginAttempts`, `lockedUntil`, `deletedAt`, `tokenHash`

### Crons (3 tâches — bootstrap src/index.ts)
1. Toutes les heures : cleanup tokens/codes expirés
2. Quotidien 08:00 WAT : pipeline expiration J-30→J-7→J-1 (emails) → J+1 → J+7
3. Toutes les 15min : notifications push nouvelles éditions

## RÈGLES CRITIQUES — NE JAMAIS FAIRE
- Utiliser `strapi.entityService` — toujours `strapi.documents()`
- Stocker un mot de passe en clair — bcrypt cost 12 obligatoire
- Retourner champs privés dans les réponses API
- Supprimer physiquement un abonné — toujours soft delete
- Exposer PostgreSQL hors réseau Docker journal-numerique-net
- Désactiver auth-check sur routes protégées
- populate: "*" — toujours sélectif
- Ignorer failedLoginAttempts — verrouiller après 5 échecs

## RELATIONS INTER-PROJETS
- abonnement (../abonnement) : consomme via route handlers Next.js, :443
- expo-abonnement-numerique (../expo-abonnement-numerique) : consomme directement, :1337
- strapi-journal-numerique (../ct/strapi-journal-numerique) : API éditoriale séparée, :1338
- VPS : srv1603650.hstgr.cloud, Docker journal-numerique-net, Nginx → :1337/api
