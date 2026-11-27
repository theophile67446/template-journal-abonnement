import type { Subscriber } from "@/lib/data";

/** Durée de conservation en corbeille avant suppression définitive possible. */
export const TRASH_RETENTION_DAYS = 30;

export function isSubscriberInTrash(
  subscriber: Pick<Subscriber, "deletedAt">
): boolean {
  return Boolean(subscriber.deletedAt);
}

/** Jours restants avant que la suppression définitive soit autorisée. */
export function getTrashDaysRemaining(deletedAt: string): number {
    const deletedDate = new Date(deletedAt);
    if (Number.isNaN(deletedDate.getTime())) {
        return TRASH_RETENTION_DAYS;
    }
    const elapsedDays = Math.floor((Date.now() - deletedDate.getTime()) / 86_400_000);
    return Math.max(0, TRASH_RETENTION_DAYS - elapsedDays);
}

/** Vrai si l'élément est en corbeille depuis au moins TRASH_RETENTION_DAYS jours. */
export function canPermanentlyDeleteFromTrash(deletedAt: string | null | undefined): boolean {
    if (!deletedAt) {
        return false;
    }
    return getTrashDaysRemaining(deletedAt) === 0;
}
