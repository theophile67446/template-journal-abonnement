import type {
    Invoice,
    PaymentTransaction,
    RenewalIntent,
    Subscriber,
    Subscription,
} from "@/lib/data";
import {
    formatDateTime,
    getSubscriberStatusSubscription,
    parseFrDate,
    syncSubscriberWithSubscription,
} from "@/lib/data";

/** Délai minimum après création avant annulation administrative. */
export const SUBSCRIPTION_CANCEL_GRACE_HOURS = 24;
export const SUBSCRIPTION_CANCEL_GRACE_MS = SUBSCRIPTION_CANCEL_GRACE_HOURS * 60 * 60 * 1000;

type PersistEntity = (
    kind: string,
    action: "create" | "update" | "delete",
    payload?: unknown,
    id?: string
) => Promise<unknown>;

const PENDING_INTENT_STATUSES = new Set(["draft", "pending_payment", "paid"]);
const PENDING_TX_STATUSES = new Set([
    "initiated",
    "pending_user_action",
    "pending_provider",
    "paid",
]);

type SubscriptionCancelTiming = Pick<
    Subscription,
    "createdAt" | "activatedAt" | "startDate" | "status"
>;

function parseSubscriptionCreatedAt(subscription: SubscriptionCancelTiming): Date | null {
    const candidates = [subscription.createdAt, subscription.activatedAt].filter(
        (value): value is string => typeof value === "string" && value.trim().length > 0
    );

    for (const raw of candidates) {
        const iso = new Date(raw);
        if (!Number.isNaN(iso.getTime()) && raw.includes("-")) {
            return iso;
        }
        try {
            return parseFrDate(raw);
        } catch {
            // essai suivant
        }
    }

    if (subscription.startDate?.trim()) {
        try {
            return parseFrDate(subscription.startDate);
        } catch {
            return null;
        }
    }

    return null;
}

export function getSubscriptionCancelAvailableAt(
    subscription: SubscriptionCancelTiming
): Date | null {
    const createdAt = parseSubscriptionCreatedAt(subscription);
    if (!createdAt) {
        return null;
    }
    return new Date(createdAt.getTime() + SUBSCRIPTION_CANCEL_GRACE_MS);
}

export function canCancelSubscription(subscription: SubscriptionCancelTiming): boolean {
    const createdAt = parseSubscriptionCreatedAt(subscription);
    if (!createdAt) {
        return false;
    }
    return Date.now() - createdAt.getTime() >= SUBSCRIPTION_CANCEL_GRACE_MS;
}

export function getSubscriptionCancelBlockMessage(subscription: SubscriptionCancelTiming): string {
    const createdAt = parseSubscriptionCreatedAt(subscription);
    if (!createdAt) {
        return `L'annulation est possible ${SUBSCRIPTION_CANCEL_GRACE_HOURS} h après la création. Actualisez la page si l'abonnement vient d'être créé.`;
    }
    const availableAt = getSubscriptionCancelAvailableAt(subscription);
    if (!availableAt) {
        return `L'annulation est possible ${SUBSCRIPTION_CANCEL_GRACE_HOURS} h après la création de l'abonnement.`;
    }
    if (Date.now() >= availableAt.getTime()) {
        return "";
    }
    return `L'annulation sera possible à partir du ${formatDateTime(availableAt)} (${SUBSCRIPTION_CANCEL_GRACE_HOURS} h après la création).`;
}

export function assertCanCancelSubscription(subscription: SubscriptionCancelTiming): void {
    if (canCancelSubscription(subscription)) {
        return;
    }
    throw new Error(getSubscriptionCancelBlockMessage(subscription));
}

export async function cancelSubscriptionForAdmin(params: {
    subscriptionId: string;
    reason?: string;
    subscriptions: Subscription[];
    subscribers: Subscriber[];
    invoices: Invoice[];
    renewalIntents: RenewalIntent[];
    paymentTransactions: PaymentTransaction[];
    persistEntity: PersistEntity;
}) {
    const {
        subscriptionId,
        reason,
        subscriptions,
        subscribers,
        invoices,
        renewalIntents,
        paymentTransactions,
        persistEntity,
    } = params;

    const subscription = subscriptions.find((entry) => entry.id === subscriptionId);
    if (!subscription) {
        throw new Error("Abonnement introuvable.");
    }
    if (subscription.status === "annulé") {
        throw new Error("Cet abonnement est déjà annulé.");
    }

    assertCanCancelSubscription(subscription);

    const cancellationNote =
        reason?.trim() ||
        "Annulation administrative — erreur de saisie ou correction manuelle.";

    await persistEntity(
        "subscriptions",
        "update",
        {
            status: "annulé",
            activationReason: cancellationNote,
        },
        subscriptionId
    );

    const linkedIntents = renewalIntents.filter(
        (intent) =>
            intent.subscriberId === subscription.subscriberId &&
            PENDING_INTENT_STATUSES.has(intent.status)
    );
    for (const intent of linkedIntents) {
        await persistEntity(
            "renewalIntents",
            "update",
            {
                status: "cancelled",
                cancelledAt: new Date().toISOString(),
            },
            intent.id
        );
    }

    const linkedTransactions = paymentTransactions.filter(
        (transaction) =>
            (transaction.subscriptionId === subscriptionId ||
                linkedIntents.some((intent) => intent.id === transaction.renewalIntentId)) &&
            PENDING_TX_STATUSES.has(transaction.status)
    );
    for (const transaction of linkedTransactions) {
        await persistEntity(
            "paymentTransactions",
            "update",
            { status: "cancelled" },
            transaction.id
        );
    }

    const linkedInvoices = invoices.filter((invoice) => invoice.subscriptionId === subscriptionId);
    for (const invoice of linkedInvoices) {
        if (invoice.status === "En attente") {
            await persistEntity("invoices", "update", { status: "Échouée" }, invoice.id);
        } else if (invoice.status === "Payée") {
            await persistEntity("invoices", "update", { status: "Remboursée" }, invoice.id);
        }
    }

    const subscriber = subscribers.find((entry) => entry.id === subscription.subscriberId);
    if (subscriber) {
        const nextSubscriptions = subscriptions.map((entry) =>
            entry.id === subscriptionId ? { ...entry, status: "annulé" as const } : entry
        );
        const referenceSubscription = getSubscriberStatusSubscription(
            nextSubscriptions,
            subscriber.id
        );

        if (referenceSubscription) {
            const synced = syncSubscriberWithSubscription(subscriber, referenceSubscription);
            await persistEntity(
                "subscribers",
                "update",
                {
                    status: synced.status,
                    subscription: synced.subscription,
                    expiry: synced.expiry,
                },
                subscriber.id
            );
        } else {
            await persistEntity(
                "subscribers",
                "update",
                {
                    status: "expiré",
                    subscription: "",
                    expiry: "",
                },
                subscriber.id
            );
        }
    }

    return { ok: true as const, subscriptionId };
}
