/**
 * CT-DOC-SPONSOR-001 — Tracking analytics côté client (§M4)
 *
 * Règles :
 *   §M11.2  HTTPS uniquement — jamais d'env variables sensibles dans le bundle.
 *   T-01    Les événements sont append-only côté Strapi.
 *   T-03    Aucune donnée brute n'est exposée au client dans la réponse.
 *
 * Transport :
 *   1. navigator.sendBeacon (préféré — survit à la navigation)
 *   2. fetch avec keepalive (fallback si sendBeacon absent ou payload trop grand)
 */

const COLLECT_ENDPOINT = `${(
  process.env.NEXT_PUBLIC_STRAPI_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  ""
).replace(/\/$/, "")}/api/sponsored-analytics/collect`;

const SESSION_KEY = "ct_sponsored_sid";

/** Génère ou récupère l'identifiant de session analytics (UUID v4 stocké en sessionStorage). */
export function getSponsoredSessionId(): string {
  if (typeof window === "undefined") return "";
  try {
    const stored = sessionStorage.getItem(SESSION_KEY);
    if (stored) return stored;
    const id = crypto.randomUUID();
    sessionStorage.setItem(SESSION_KEY, id);
    return id;
  } catch {
    // sessionStorage bloqué (mode privé strict) → identifiant éphémère
    return crypto.randomUUID();
  }
}

export type SponsoredEventType =
  | "page_view"
  | "outbound_click"
  | "read_progress"
  | "read_complete";

export interface SponsoredEventPayload {
  url?: string;
  progressPct?: number;
  dwellSeconds?: number;
  referrer?: string;
  trackId?: string;
}

/**
 * Envoie un événement analytics au collecteur Strapi.
 * Fire-and-forget : ne pas await, ne pas afficher d'erreur à l'utilisateur.
 */
export function trackEvent(
  campaignId: string,
  eventType: SponsoredEventType,
  payload?: SponsoredEventPayload
): void {
  if (typeof window === "undefined") return;
  if (!campaignId) return;
  if (!COLLECT_ENDPOINT || COLLECT_ENDPOINT.startsWith("/api/")) return;

  const sessionId = getSponsoredSessionId();
  const body = JSON.stringify({ campaignId, eventType, sessionId, payload });

  // sendBeacon — idéal pour page_view / read_complete (survit à unload)
  if (typeof navigator.sendBeacon === "function") {
    const blob = new Blob([body], { type: "application/json" });
    const sent = navigator.sendBeacon(COLLECT_ENDPOINT, blob);
    if (sent) return;
  }

  // Fallback fetch keepalive
  fetch(COLLECT_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => {
    // Silencieux — perte d'événement acceptable
  });
}
