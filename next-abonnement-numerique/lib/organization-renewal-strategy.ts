/**
 * Renouvellement et empilement pour les contrats organisation (B2B).
 * Délègue à resolveRenewalStrategy avec billingScope = organization.
 */

import type { BillingScope, Subscription, SubscriptionOffer } from "@/lib/data";
import { formatCurrency } from "@/lib/data";
import {
    resolveRenewalStrategy,
    type RenewalStrategy,
    type ResolveRenewalParams,
} from "@/lib/renewal-strategy";

export type ResolveOrganizationRenewalParams = Omit<
    ResolveRenewalParams,
    "billingScope" | "organizationId"
> & {
    organizationId: string;
    seatCount?: number;
};

export function resolveOrganizationRenewalStrategy(
    params: ResolveOrganizationRenewalParams
): RenewalStrategy {
    return resolveRenewalStrategy({
        ...params,
        billingScope: "organization",
        organizationId: params.organizationId,
    });
}

export function offerSupportsOrganizationBilling(offer: SubscriptionOffer): boolean {
    const type = offer.billingType ?? "individual";
    return type === "organization" || type === "both";
}

export function resolveOfferSeatCount(
    offer: SubscriptionOffer,
    requested?: number
): number {
    const max = offer.maxSeats && offer.maxSeats > 0 ? offer.maxSeats : undefined;
    const base = Math.max(
        1,
        requested ?? offer.defaultSeatCount ?? 1
    );
    if (max !== undefined) {
        return Math.min(base, max);
    }
    return base;
}

export function computeOrganizationOfferAmount(
    offer: SubscriptionOffer,
    seatCount: number
): { amountNum: number; amount: string } {
    const perSeat =
        offer.pricePerSeat && offer.pricePerSeat > 0
            ? offer.pricePerSeat
            : offer.priceNum;
    const amountNum = perSeat * Math.max(1, seatCount);
    return { amountNum, amount: formatCurrency(amountNum) };
}

export function filterSubscriptionsForScope(
    subscriptions: Subscription[],
    scope: BillingScope,
    organizationId?: string | null
): Subscription[] {
    return subscriptions.filter((sub) => {
        const subScope = sub.billingScope === "organization" ? "organization" : "individual";
        if (subScope !== scope) return false;
        if (scope === "organization") {
            return !!organizationId && sub.organizationId === organizationId;
        }
        return true;
    });
}
