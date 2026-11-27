import { updateBrowserFallback } from "@/lib/browser-fallback";
import type { Edition } from "@/lib/data";

export const EDITION_FALLBACK_STORAGE_KEY = "ct.editions.fallback";

export function persistEditionTrashLocally(
  editionId: string,
  patch: Pick<Edition, "deletedAt" | "status">
) {
  updateBrowserFallback<Edition>(EDITION_FALLBACK_STORAGE_KEY, editionId, patch);
}

export function persistEditionRestoreLocally(editionId: string) {
  updateBrowserFallback<Edition>(EDITION_FALLBACK_STORAGE_KEY, editionId, {
    deletedAt: null,
    status: "published",
  });
}

export async function moveEditionToTrashRequest(
  editionId: string,
  adminPassword: string
): Promise<{ deletedAt: string }> {
  const response = await fetch(
    `/api/admin/editions/${encodeURIComponent(editionId)}/trash`,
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

export async function restoreEditionRequest(editionId: string): Promise<void> {
  const response = await fetch(
    `/api/admin/editions/${encodeURIComponent(editionId)}/restore`,
    { method: "POST" }
  );

  const body = (await response.json().catch(() => null)) as {
    ok?: boolean;
    error?: string;
  } | null;

  if (!response.ok || !body?.ok) {
    throw new Error(body?.error || `Erreur lors de la restauration (${response.status}).`);
  }
}
