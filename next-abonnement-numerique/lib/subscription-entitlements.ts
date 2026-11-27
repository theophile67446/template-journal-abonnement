import "server-only";

import { parseFrDateSafe } from "@/lib/reader-access";
import { resolveOfferEntitlements } from "@/lib/offer-entitlements";
import type {
  SsoSubscriptionEntitlements,
  SsoSubscriptionStatus,
  SubscriberEntitlements,
} from "@/lib/types/sso";

type RawSubscription = Record<string, unknown>;

function normalizeSubscriptionStatus(raw: RawSubscription): string {
  const explicit =
    typeof raw.subscriptionStatus === "string"
      ? raw.subscriptionStatus
      : typeof raw.status === "string"
        ? raw.status
        : "";
  return explicit.trim().toLowerCase();
}

function normalizeDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Aligné sur expo-abonnement-numerique/lib/helpers.ts — deriveEffectiveSubscriptionStatus */
export function deriveEffectiveSubscriptionStatus(
  subscription: RawSubscription,
  today = new Date()
): SsoSubscriptionStatus {
  const status = normalizeSubscriptionStatus(subscription);
  if (status === "suspendu") return "suspendu";
  if (status === "en_attente") return "en_attente";
  if (status === "annulé" || status === "annule") return "annulé";

  const t = normalizeDay(today);
  const startRaw = subscription.startDate;
  const endRaw = subscription.endDate;
  if (typeof startRaw !== "string" || !startRaw.trim() || typeof endRaw !== "string" || !endRaw.trim()) {
    return "en_attente";
  }

  const startDate = parseFrDateSafe(startRaw);
  const endDate = parseFrDateSafe(endRaw);
  if (!startDate || !endDate) return "en_attente";

  startDate.setHours(0, 0, 0, 0);
  endDate.setHours(0, 0, 0, 0);
  if (startDate > t) return "en_attente";
  if (endDate < t) return "expiré";
  return "actif";
}

export function pickActiveSubscription(
  subscriptions: RawSubscription[],
  today = new Date()
): RawSubscription | null {
  const actives = subscriptions
    .filter((sub) => deriveEffectiveSubscriptionStatus(sub, today) === "actif")
    .sort((a, b) => {
      const endA = parseFrDateSafe(a.endDate)?.getTime() ?? 0;
      const endB = parseFrDateSafe(b.endDate)?.getTime() ?? 0;
      return endB - endA;
    });

  return actives[0] ?? null;
}

export function buildSubscriptionEntitlements(
  active: RawSubscription | null,
  offerMeta?: { name?: string; description?: string } | null
): SsoSubscriptionEntitlements {
  if (!active) {
    return {
      status: "aucun",
      planCode: null,
      coversDigital: false,
      coversPdf: false,
      expiresAt: null,
    };
  }

  const status = deriveEffectiveSubscriptionStatus(active);
  const offerName =
    offerMeta?.name ||
    (typeof active.offer === "string" ? active.offer : "") ||
    "";
  const offerDescription = offerMeta?.description || "";
  const { coversDigital, coversPdf } = resolveOfferEntitlements(offerName, offerDescription);

  const planCode =
    (typeof active.offerId === "string" && active.offerId) ||
    (active.offerId != null ? String(active.offerId) : null) ||
    (typeof active.offer === "string" && active.offer ? active.offer : null);

  const expiresAt =
    typeof active.endDate === "string" && active.endDate.trim() ? active.endDate.trim() : null;

  return {
    status,
    planCode,
    coversDigital: status === "actif" ? coversDigital : false,
    coversPdf: status === "actif" ? coversPdf : false,
    expiresAt,
  };
}

/** Mappe vers le contrat public `entitlements` (next-journal-numerique / mobile). */
export function toPublicEntitlements(
  subscription: SsoSubscriptionEntitlements
): SubscriberEntitlements {
  const isActive = subscription.status === "actif";
  return {
    digitalArticles: isActive ? subscription.coversDigital : false,
    pdfEditions: isActive ? subscription.coversPdf : false,
    status:
      subscription.status === "expiré" ? "expire" : subscription.status,
    expiresAt: subscription.expiresAt,
    planCode: subscription.planCode,
  };
}
