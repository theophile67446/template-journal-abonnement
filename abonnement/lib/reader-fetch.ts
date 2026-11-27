/** Fetch authentifié pour les routes lecteur (cookie de session abonné). */
export function readerFetch(input: RequestInfo | URL, init?: RequestInit) {
  return fetch(input, {
    ...init,
    credentials: "include",
    cache: init?.cache ?? "no-store",
  });
}

export type EnsureReaderGrantResult = {
  ok: boolean;
  error?: string;
};

/** Demande un grant cookie avant le flux PDF (Range) pour éviter des 403 parallèles. */
export async function ensureReaderGrant(
  editionId: string
): Promise<EnsureReaderGrantResult> {
  if (!editionId.trim()) {
    return { ok: false, error: "Édition ou PDF introuvable." };
  }

  try {
    const response = await readerFetch(
      `/api/reader/editions/${encodeURIComponent(editionId)}/grant`,
      { method: "POST" }
    );

    if (response.ok) {
      return { ok: true };
    }

    let message = "";
    try {
      const body = (await response.json()) as { error?: string };
      message = typeof body?.error === "string" ? body.error.trim() : "";
    } catch {
      // ignore JSON parse errors
    }

    if (response.status === 401) {
      return { ok: false, error: "SESSION_EXPIRED" };
    }
    if (response.status === 403) {
      return {
        ok: false,
        error:
          message ||
          "Cette édition n'est pas incluse dans votre abonnement.",
      };
    }
    if (response.status === 410) {
      return {
        ok: false,
        error: message || "Cette édition a été retirée.",
      };
    }
    if (response.status === 404) {
      return { ok: false, error: message || "Édition ou PDF introuvable." };
    }

    return {
      ok: false,
      error: message || `Impossible de vérifier l'accès (${response.status}).`,
    };
  } catch {
    // Erreur réseau : la route PDF peut encore émettre le grant (fallback).
    return { ok: true };
  }
}
