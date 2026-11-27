import "server-only";

import { strapiBaseUrl, strapiGet } from "@/lib/admin-strapi-auth";
import {
  buildSubscriptionEntitlements,
  pickActiveSubscription,
  toPublicEntitlements,
} from "@/lib/subscription-entitlements";
import type { SsoBootstrapResponse } from "@/lib/types/sso";

type StrapiList<T> = { data?: T[] };
type StrapiSingle<T> = { data?: T };

async function fetchSubscriptionsForSubscriber(subscriberId: string) {
  const asSubscriber = { id: subscriberId, type: "subscriber" as const };
  const filtered = await strapiGet(
    `/api/subscriptions?filters[subscriberId][$eq]=${encodeURIComponent(subscriberId)}&pagination[limit]=200`,
    asSubscriber
  );
  const rows = (filtered as StrapiList<Record<string, unknown>> | null)?.data ?? [];
  if (rows.length > 0) return rows;

  const all = await strapiGet(
    `/api/subscriptions?pagination[limit]=500`,
    asSubscriber
  );
  const list = (all as StrapiList<Record<string, unknown>> | null)?.data ?? [];
  return list.filter((row) => String(row.subscriberId ?? "") === subscriberId);
}

async function fetchOrganizationSubscriptions(organizationId: string) {
  const res = await strapiGet(
    `/api/subscriptions?filters[organizationId][$eq]=${encodeURIComponent(organizationId)}&filters[billingScope][$eq]=organization&pagination[limit]=50`
  );
  return (res as StrapiList<Record<string, unknown>> | null)?.data ?? [];
}

function extractOrganizationId(subscriber: Record<string, unknown>): string | null {
  const org = subscriber.organization;
  if (typeof org === "string" && org.trim()) return org.trim();
  if (org && typeof org === "object" && !Array.isArray(org)) {
    const record = org as Record<string, unknown>;
    const docId = record.documentId ?? record.id;
    if (docId != null && String(docId).trim()) return String(docId).trim();
  }
  return null;
}

async function fetchOfferMeta(offerId: string | null): Promise<{ name?: string; description?: string } | null> {
  if (!offerId) return null;

  const byDoc = await strapiGet(
    `/api/subscription-offers?filters[documentId][$eq]=${encodeURIComponent(offerId)}&pagination[limit]=1&fields[0]=name&fields[1]=description`
  );
  let row = (byDoc as StrapiList<Record<string, unknown>> | null)?.data?.[0];
  if (row) {
    return {
      name: typeof row.name === "string" ? row.name : undefined,
      description: typeof row.description === "string" ? row.description : undefined,
    };
  }

  const byId = await strapiGet(
    `/api/subscription-offers/${encodeURIComponent(offerId)}?fields[0]=name&fields[1]=description`
  );
  row = (byId as StrapiSingle<Record<string, unknown>> | null)?.data;
  if (!row) return null;

  return {
    name: typeof row.name === "string" ? row.name : undefined,
    description: typeof row.description === "string" ? row.description : undefined,
  };
}

export async function buildSsoBootstrap(
  subscriberId: string,
  sessionEmail: string
): Promise<SsoBootstrapResponse | null> {
  const asSubscriber = { id: subscriberId, type: "subscriber" as const };
  const subscriberRes = await strapiGet(
    `/api/subscribers/${encodeURIComponent(subscriberId)}?fields[0]=name&fields[1]=email&fields[2]=accountStatus&populate[organization][fields][0]=documentId`,
    asSubscriber
  );
  const subscriber = (subscriberRes as StrapiSingle<Record<string, unknown>> | null)?.data;
  if (!subscriber) return null;

  const personal = await fetchSubscriptionsForSubscriber(subscriberId);
  const organizationId = extractOrganizationId(subscriber);
  const organization = organizationId
    ? await fetchOrganizationSubscriptions(organizationId)
    : [];
  const allSubscriptions = [...personal, ...organization];

  const active = pickActiveSubscription(allSubscriptions);
  const offerId =
    active && active.offerId != null ? String(active.offerId) : null;
  const offerMeta = await fetchOfferMeta(offerId);

  const name = typeof subscriber.name === "string" ? subscriber.name : sessionEmail;
  const email =
    typeof subscriber.email === "string" && subscriber.email.trim()
      ? subscriber.email.trim()
      : sessionEmail;
  const accountStatus =
    typeof subscriber.accountStatus === "string" ? subscriber.accountStatus : "actif";

  const subscription = buildSubscriptionEntitlements(active, offerMeta);

  const entitlementsRes = await strapiGet(
    "/api/subscribers/me/entitlements",
    asSubscriber
  );
  const entitlements =
    entitlementsRes?.ok && entitlementsRes.entitlements
      ? (entitlementsRes.entitlements as ReturnType<typeof toPublicEntitlements>)
      : toPublicEntitlements(subscription);

  return {
    ok: true,
    subscriber: {
      id: subscriberId,
      email,
      name,
      accountStatus,
    },
    subscription,
    entitlements,
  };
}

/** Vérifie que Strapi est joignable (tests / health). */
export function ssoBootstrapStrapiBaseUrl(): string {
  return strapiBaseUrl;
}
