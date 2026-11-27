import { updateBrowserFallback } from "@/lib/browser-fallback";
import type { Subscriber } from "@/lib/data";

export const SUBSCRIBER_FALLBACK_STORAGE_KEY = "ct.subscribers.fallback";

/** Conserve l'état corbeille côté navigateur si Strapi n'expose pas encore deletedAt. */
export function persistSubscriberTrashLocally(
  subscriberId: string,
  patch: Pick<Subscriber, "deletedAt" | "isActive">
) {
  updateBrowserFallback<Subscriber>(SUBSCRIBER_FALLBACK_STORAGE_KEY, subscriberId, patch);
}

export function persistSubscriberRestoreLocally(subscriberId: string) {
  updateBrowserFallback<Subscriber>(SUBSCRIBER_FALLBACK_STORAGE_KEY, subscriberId, {
    deletedAt: null,
    isActive: true,
  });
}

export async function moveSubscriberToTrashRequest(
  subscriberId: string,
  adminPassword: string
): Promise<{ deletedAt: string }> {
  const response = await fetch(
    `/api/admin/subscribers/${encodeURIComponent(subscriberId)}/trash`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ adminPassword }),
    }
  );

  const body = (await response.json().catch(() => null)) as {
    ok?: boolean;
    deletedAt?: string;
    error?: string;
  } | null;

  if (!response.ok || !body?.ok) {
    throw new Error(body?.error || `Erreur lors de la mise en corbeille (${response.status}).`);
  }

  return { deletedAt: body.deletedAt ?? new Date().toISOString() };
}
