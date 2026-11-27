/** Cookie session unifié (JWT HS256, émis par abonnement). */
export const CT_SESSION_COOKIE = "ct-session";

/**
 * @deprecated Phase 1.2 — remplacé par `ct-session`.
 * Conservé en lecture seule pour compatibilité ; écriture via `POST /api/auth/login` (PremiumLoginModal, Phase 3).
 */
export const LEGACY_FRONT_SESSION_COOKIE = "ct_front_session";
