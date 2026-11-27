/**
 * Tracking analytics publicités (réservations) — next-journal-numerique
 */

const COLLECT_ENDPOINT = `${(
  process.env.NEXT_PUBLIC_STRAPI_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  ""
).replace(/\/$/, "")}/api/ad-analytics/collect`;

const SESSION_KEY = "ct_ad_sid";

export function getAdSessionId(): string {
  if (typeof window === "undefined") return "";
  try {
    const stored = sessionStorage.getItem(SESSION_KEY);
    if (stored) return stored;
    const id = crypto.randomUUID();
    sessionStorage.setItem(SESSION_KEY, id);
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

export type AdEventType = "impression" | "click";

export interface AdEventPayload {
  placementKey?: string;
  referrer?: string;
  url?: string;
}

export function trackAdEvent(
  reservationId: string,
  eventType: AdEventType,
  payload?: AdEventPayload
): void {
  if (typeof window === "undefined" || !reservationId) return;

  const sessionId = getAdSessionId();
  const body = JSON.stringify({ reservationId, eventType, sessionId, payload });

  if (typeof navigator.sendBeacon === "function") {
    const blob = new Blob([body], { type: "application/json" });
    if (navigator.sendBeacon(COLLECT_ENDPOINT, blob)) return;
  }

  fetch(COLLECT_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => {});
}

/** Une impression par session / réservation / slot */
const impressionKeys = new Set<string>();

export function trackAdImpression(
  reservationId: string,
  placementKey: string
): void {
  const key = `${reservationId}:${placementKey}`;
  if (impressionKeys.has(key)) return;
  impressionKeys.add(key);
  trackAdEvent(reservationId, "impression", {
    placementKey,
    referrer: typeof document !== "undefined" ? document.referrer || undefined : undefined,
  });
}

export function trackAdClick(
  reservationId: string,
  placementKey: string,
  url?: string
): void {
  trackAdEvent(reservationId, "click", {
    placementKey,
    url,
    referrer: typeof document !== "undefined" ? document.referrer || undefined : undefined,
  });
}
