import type { Subscriber, Subscription } from "@/lib/data";
import { parseFrDate } from "@/lib/data";

function startOfDay(date: Date): Date {
    const next = new Date(date);
    next.setHours(0, 0, 0, 0);
    return next;
}

/** Abonnements org actifs ou en file d'attente pour une organisation. */
export function findActiveOrganizationSubscription(
    subscriptions: Subscription[],
    organizationId: string,
    today: Date = new Date()
): Subscription | null {
    const day = startOfDay(today);
    const candidates = subscriptions.filter((sub) => {
        if (sub.organizationId !== organizationId) return false;
        if (sub.billingScope !== "organization") return false;
        if (sub.status === "annulé" || sub.status === "expiré" || sub.status === "suspendu") {
            return false;
        }
        if (!sub.endDate?.trim()) return false;
        const end = startOfDay(parseFrDate(sub.endDate));
        return end >= day;
    });

    if (candidates.length === 0) return null;
    candidates.sort(
        (a, b) => parseFrDate(b.endDate).getTime() - parseFrDate(a.endDate).getTime()
    );
    return candidates[0];
}

export function countOrganizationSeatsUsed(
    subscribers: Subscriber[],
    organizationId: string
): number {
    return subscribers.filter(
        (entry) =>
            entry.organizationId === organizationId &&
            entry.isActive !== false &&
            (entry.status ?? "actif") !== "suspendu"
    ).length;
}

export function hasOrganizationSeatAvailable(
    subscribers: Subscriber[],
    subscriptions: Subscription[],
    organizationId: string,
    subscriberId: string
): { allowed: boolean; seatsUsed: number; seatCount: number } {
    const orgSub = findActiveOrganizationSubscription(subscriptions, organizationId);
    if (!orgSub) {
        return { allowed: false, seatsUsed: 0, seatCount: 0 };
    }
    const seatCount = Math.max(1, orgSub.seatCount ?? 1);
    const seatsUsed = countOrganizationSeatsUsed(subscribers, organizationId);
    const isMember = subscribers.some(
        (entry) => entry.id === subscriberId && entry.organizationId === organizationId
    );
    if (!isMember) {
        return { allowed: false, seatsUsed, seatCount };
    }
    return { allowed: seatsUsed <= seatCount, seatsUsed, seatCount };
}
