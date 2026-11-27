import "server-only";

import type { ResolvedSubscription } from "@/lib/sso-resolve";

export type EntitlementsStatus =
  | "actif"
  | "expire"
  | "aucun"
  | "en_attente"
  | "suspendu"
  | "annulé"
  | "expiré";

export interface SubscriberEntitlements {
  digitalArticles: boolean;
  pdfEditions: boolean;
  status: EntitlementsStatus;
  expiresAt: string | null;
  planCode: string | null;
}

const EMPTY_ENTITLEMENTS: SubscriberEntitlements = {
  digitalArticles: false,
  pdfEditions: false,
  status: "aucun",
  expiresAt: null,
  planCode: null,
};

/** URL interne Docker vers strapi-journal-numerique Strapi */
function ctBackUrl(): string {
  return (
    process.env.STRAPI_JOURNAL_NUMERIQUE_URL ||
    process.env.STRAPI_CT_URL ||
    "http://strapi-journal-numerique:1337"
  ).replace(/\/$/, "");
}

function ctBackToken(): string {
  return process.env.STRAPI_JOURNAL_NUMERIQUE_API_TOKEN || process.env.STRAPI_API_TOKEN || "";
}

function mapStatus(raw: string): EntitlementsStatus {
  if (raw === "expiré" || raw === "expire") return "expire";
  if (
    raw === "actif" ||
    raw === "aucun" ||
    raw === "en_attente" ||
    raw === "suspendu" ||
    raw === "annulé"
  ) {
    return raw;
  }
  return "aucun";
}

export function entitlementsFromSubscription(
  subscription?: ResolvedSubscription | null
): SubscriberEntitlements {
  if (!subscription) return EMPTY_ENTITLEMENTS;

  const status = mapStatus(subscription.status);
  const isActive = status === "actif";

  return {
    digitalArticles: isActive ? subscription.coversDigital : false,
    pdfEditions: isActive ? subscription.coversPdf : false,
    status,
    expiresAt: subscription.expiresAt,
    planCode: subscription.planCode,
  };
}

export function normalizeEntitlementsPayload(
  raw: Record<string, unknown> | null | undefined
): SubscriberEntitlements | null {
  if (!raw) return null;
  return {
    digitalArticles: !!raw.digitalArticles,
    pdfEditions: !!raw.pdfEditions,
    status: mapStatus(String(raw.status ?? "aucun")),
    expiresAt: raw.expiresAt != null ? String(raw.expiresAt) : null,
    planCode: raw.planCode != null ? String(raw.planCode) : null,
  };
}

/**
 * Charge les entitlements depuis strapi-journal-numerique (Strapi ct-subscriber).
 * Remplace l'ancien appel vers strapi-abonnement-numerique.
 */
export async function fetchSubscriberEntitlements(
  subscriberId: string
): Promise<SubscriberEntitlements> {
  const token = ctBackToken();
  const headers: Record<string, string> = {
    Accept: "application/json",
    "X-Account-Id": subscriberId,
    "X-Account-Type": "subscriber",
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const res = await fetch(
      `${ctBackUrl()}/api/ct-subscribers/me/entitlements`,
      {
        headers,
        cache: "no-store",
        signal: AbortSignal.timeout(8_000),
      }
    );
    if (!res.ok) return EMPTY_ENTITLEMENTS;
    const data = await res.json().catch(() => null);
    if (!data?.ok || !data.entitlements) return EMPTY_ENTITLEMENTS;
    return {
      digitalArticles: !!data.entitlements.digitalArticles,
      pdfEditions: !!data.entitlements.pdfEditions,
      status: mapStatus(String(data.entitlements.status ?? "aucun")),
      expiresAt:
        data.entitlements.expiresAt != null
          ? String(data.entitlements.expiresAt)
          : null,
      planCode:
        data.entitlements.planCode != null
          ? String(data.entitlements.planCode)
          : null,
    };
  } catch {
    return EMPTY_ENTITLEMENTS;
  }
}
