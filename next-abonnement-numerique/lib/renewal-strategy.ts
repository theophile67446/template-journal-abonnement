/**
 * Renewal strategy module
 * ------------------------
 * Provides a single source of truth for deciding how a new subscription
 * (admin-initiated or subscriber-initiated) should be positioned relative
 * to any existing subscription the subscriber may already have.
 *
 * Philosophy:
 * - Subscribers may have multiple subscriptions queued: each subscription
 *   represents a distinct billing period for traceability/history.
 * - A new subscription created while an active one exists is *chained*
 *   (starts the day after current endDate) rather than overlapping or
 *   replacing it — no paid day is lost.
 * - Admins can override the chaining behaviour to force an immediate start
 *   (e.g. plan change with refund). Subscribers cannot.
 * - Suspended subscribers cannot create new subscriptions until the
 *   suspension is lifted.
 */

import {
    formatFrDate,
    parseFrDate,
    type BillingScope,
    type Subscription,
} from "@/lib/data";

export type RenewalMode = "new" | "stack" | "blocked";

export type RenewalBlockedReason =
    | "subscriber_suspended"
    | "subscription_suspended"
    | "renewal_too_early"
    | "renewal_pending";

export interface RenewalStrategy {
    /** How the new subscription should be positioned. */
    mode: RenewalMode;
    /** The startDate to use for the new subscription (JJ/MM/YYYY). */
    startDate: string;
    /** The subscription currently anchoring the queue (only set in stack mode). */
    anchor: Subscription | null;
    /** Latest endDate in the queue (only set in stack mode). */
    anchorEndDate: string | null;
    /** Reason when mode === "blocked". */
    blockedReason: RenewalBlockedReason | null;
    /** Whether the caller forced immediate start (admin override). */
    forcedImmediate: boolean;
    /** First date where a subscriber-side renewal is allowed. */
    eligibleRenewalDate?: string | null;
    /** Days remaining before subscriber-side renewal opens. */
    daysUntilRenewal?: number | null;
}

export interface ResolveRenewalParams {
    /** Subscriber identifier. */
    subscriberId: string;
    /** All known subscriptions (filtered internally). */
    subscriptions: Subscription[];
    /** Optional explicit "today" — defaults to new Date(). */
    today?: Date;
    /** When true, admin override: ignore chaining and start at todayOrRequested. */
    forceImmediate?: boolean;
    /**
     * Optional explicit start date requested by the caller (admin). When
     * provided AND forceImmediate is true, used as the start date. When stack
     * mode applies, requestedStartDate is ignored.
     */
    requestedStartDate?: string;
    /**
     * Subscriber-level status (e.g. "suspendu"). When "suspendu", the strategy
     * is always "blocked".
     */
    subscriberStatus?: string | null;
    /**
     * If true, this resolution is for an existing subscription being edited.
     * Editing should not stack — it only validates the current data.
     */
    isEdit?: boolean;
    /** Subscription id being edited (excluded from anchor search). */
    excludeSubscriptionId?: string;
    /** Admin/commercial flows may bypass the subscriber renewal window. */
    allowEarlyRenewal?: boolean;
    /** Subscriber self-service renewal opens only near expiry. Defaults to 60. */
    renewalWindowDays?: number;
    /** True when a pending renewal request/payment already exists. */
    hasPendingRenewal?: boolean;
    /** Contrat organisation : ancre sur les abonnements org. */
    organizationId?: string | null;
    billingScope?: BillingScope;
    seatCount?: number;
}

function startOfDay(date: Date): Date {
    const next = new Date(date);
    next.setHours(0, 0, 0, 0);
    return next;
}

function addOneDay(dateStr: string): string {
    const next = parseFrDate(dateStr);
    next.setDate(next.getDate() + 1);
    return formatFrDate(next);
}

function addDays(date: Date, days: number): Date {
    const next = new Date(date);
    next.setDate(next.getDate() + days);
    return next;
}

function diffDays(from: Date, to: Date): number {
    return Math.ceil((startOfDay(to).getTime() - startOfDay(from).getTime()) / 86400000);
}

function subscriptionScope(sub: Subscription): BillingScope {
    return sub.billingScope === "organization" ? "organization" : "individual";
}

/**
 * Find the subscription that should anchor the queue for a subscriber.
 * Returns the latest subscription whose endDate is >= today and whose
 * status is "actif" or "en_attente" (planned/pending payment), excluding
 * the one being edited if any.
 */
export function findAnchorSubscription(
    subscriptions: Subscription[],
    subscriberId: string,
    options: {
        today?: Date;
        excludeSubscriptionId?: string;
        organizationId?: string | null;
        billingScope?: BillingScope;
    } = {}
): Subscription | null {
    const today = startOfDay(options.today ?? new Date());
    const scope = options.billingScope ?? "individual";

    const candidates = subscriptions.filter((sub) => {
        if (subscriptionScope(sub) !== scope) return false;
        if (scope === "organization") {
            if (!options.organizationId || sub.organizationId !== options.organizationId) {
                return false;
            }
        } else if (sub.subscriberId !== subscriberId) {
            return false;
        }
        if (options.excludeSubscriptionId && sub.id === options.excludeSubscriptionId) {
            return false;
        }
        if (sub.status === "suspendu" || sub.status === "expiré" || sub.status === "annulé") return false;
        if (!sub.endDate || !sub.endDate.trim()) return false;
        const endDate = startOfDay(parseFrDate(sub.endDate));
        return endDate >= today;
    });

    if (candidates.length === 0) return null;

    candidates.sort(
        (left, right) => parseFrDate(right.endDate).getTime() - parseFrDate(left.endDate).getTime()
    );
    return candidates[0];
}

/**
 * Resolve the renewal strategy for a given subscriber and context.
 * This is the single decision point used by both admin and subscriber flows.
 */
export function resolveRenewalStrategy(params: ResolveRenewalParams): RenewalStrategy {
    const today = params.today ?? new Date();
    const todayStr = formatFrDate(today);
    const fallbackStart = params.requestedStartDate?.trim() || todayStr;
    const renewalWindowDays = params.renewalWindowDays ?? 60;

    if (params.hasPendingRenewal) {
        return {
            mode: "blocked",
            startDate: fallbackStart,
            anchor: null,
            anchorEndDate: null,
            blockedReason: "renewal_pending",
            forcedImmediate: false,
            eligibleRenewalDate: null,
            daysUntilRenewal: null,
        };
    }

    // Blocked: suspended subscriber.
    if (params.subscriberStatus === "suspendu") {
        return {
            mode: "blocked",
            startDate: fallbackStart,
            anchor: null,
            anchorEndDate: null,
            blockedReason: "subscriber_suspended",
            forcedImmediate: false,
            eligibleRenewalDate: null,
            daysUntilRenewal: null,
        };
    }

    // Edit mode: no stacking, just return what caller already has.
    if (params.isEdit) {
        return {
            mode: "new",
            startDate: fallbackStart,
            anchor: null,
            anchorEndDate: null,
            blockedReason: null,
            forcedImmediate: false,
            eligibleRenewalDate: null,
            daysUntilRenewal: null,
        };
    }

    const billingScope = params.billingScope ?? "individual";
    const anchor = findAnchorSubscription(params.subscriptions, params.subscriberId, {
        today,
        excludeSubscriptionId: params.excludeSubscriptionId,
        organizationId: params.organizationId,
        billingScope,
    });

    // Blocked: anchor exists but is suspended.
    if (anchor && anchor.status === "suspendu") {
        return {
            mode: "blocked",
            startDate: fallbackStart,
            anchor,
            anchorEndDate: anchor.endDate,
            blockedReason: "subscription_suspended",
            forcedImmediate: false,
            eligibleRenewalDate: null,
            daysUntilRenewal: null,
        };
    }

    if (anchor && !params.allowEarlyRenewal) {
        const anchorEnd = startOfDay(parseFrDate(anchor.endDate));
        const daysUntilExpiry = diffDays(today, anchorEnd);
        if (daysUntilExpiry > renewalWindowDays) {
            const eligibleDate = addDays(anchorEnd, -renewalWindowDays);
            return {
                mode: "blocked",
                startDate: fallbackStart,
                anchor,
                anchorEndDate: anchor.endDate,
                blockedReason: "renewal_too_early",
                forcedImmediate: false,
                eligibleRenewalDate: formatFrDate(eligibleDate),
                daysUntilRenewal: diffDays(today, eligibleDate),
            };
        }
    }

    // Force immediate (admin override) — never stack.
    if (params.forceImmediate) {
        return {
            mode: "new",
            startDate: fallbackStart,
            anchor: anchor ?? null,
            anchorEndDate: anchor?.endDate ?? null,
            blockedReason: null,
            forcedImmediate: true,
            eligibleRenewalDate: null,
            daysUntilRenewal: null,
        };
    }

    // Stack mode: chain after current anchor.
    if (anchor) {
        return {
            mode: "stack",
            startDate: addOneDay(anchor.endDate),
            anchor,
            anchorEndDate: anchor.endDate,
            blockedReason: null,
            forcedImmediate: false,
            eligibleRenewalDate: null,
            daysUntilRenewal: null,
        };
    }

    // New mode: no anchor, use requestedStartDate or today.
    return {
        mode: "new",
        startDate: fallbackStart,
        anchor: null,
        anchorEndDate: null,
        blockedReason: null,
        forcedImmediate: false,
        eligibleRenewalDate: null,
        daysUntilRenewal: null,
    };
}

export function describeRenewalStrategy(
    strategy: RenewalStrategy,
    computedEndDate: string
): string {
    switch (strategy.mode) {
        case "blocked":
            if (strategy.blockedReason === "subscriber_suspended") {
                return "Le compte est suspendu : impossible de créer un abonnement tant que la suspension n'est pas levée.";
            }
            if (strategy.blockedReason === "renewal_too_early") {
                return `Renouvellement trop tôt : il sera possible à partir du ${strategy.eligibleRenewalDate}.`;
            }
            if (strategy.blockedReason === "renewal_pending") {
                return "Un renouvellement est déjà en cours de vérification.";
            }
            return "L'abonnement en cours est suspendu : impossible d'en créer un nouveau tant que la suspension n'est pas levée.";
        case "stack":
            return `Cet abonné a déjà un abonnement valide jusqu'au ${strategy.anchorEndDate}. Le nouvel abonnement s'enchaînera automatiquement du ${strategy.startDate} au ${computedEndDate || "—"}, sans perte de jour.`;
        case "new":
            if (strategy.forcedImmediate && strategy.anchor) {
                return `Démarrage immédiat forcé : l'abonnement actuel (valable jusqu'au ${strategy.anchorEndDate}) sera remplacé. Pensez à gérer le solde si nécessaire.`;
            }
            return computedEndDate
                ? `Nouvel abonnement du ${strategy.startDate} au ${computedEndDate}.`
                : `Nouvel abonnement démarrant le ${strategy.startDate}.`;
    }
}
