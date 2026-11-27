/**
 * Local reading progress persistence (per subscriber + edition).
 * Storage key: ct.reader.progress.v1  →  { "<subscriberId|guest>:<editionId>": pageNumber }
 *
 * Server-side sync functions (multi-device) call /api/reader/progress (PUT/GET).
 * They are fire-and-forget — failures are silently ignored so the reading experience
 * is never blocked.
 */

export const READING_PROGRESS_STORAGE_KEY = "ct.reader.progress.v1";

export function buildProgressKey(subscriberId: string | null, editionId: string): string {
  return `${subscriberId ?? "guest"}:${editionId}`;
}

export function loadReadingProgress(subscriberId: string | null, editionId: string): number | null {
  if (!editionId || typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(READING_PROGRESS_STORAGE_KEY);
    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as Record<string, number>;
    const value = parsed[buildProgressKey(subscriberId, editionId)];

    if (typeof value !== "number" || !Number.isFinite(value) || value < 1) {
      return null;
    }

    return Math.floor(value);
  } catch {
    return null;
  }
}

export function saveReadingProgress(
  subscriberId: string | null,
  editionId: string,
  page: number
): void {
  if (!editionId || typeof window === "undefined") {
    return;
  }

  try {
    const raw = window.localStorage.getItem(READING_PROGRESS_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, number>) : {};
    parsed[buildProgressKey(subscriberId, editionId)] = Math.max(1, Math.floor(page));
    window.localStorage.setItem(READING_PROGRESS_STORAGE_KEY, JSON.stringify(parsed));
  } catch {
    // Ignore local persistence errors to avoid blocking reading.
  }
}

// ─── Server-side sync (multi-device) ─────────────────────────────────────────

/**
 * Fetches the last read page from the server for a given subscriber + edition.
 * Returns null on any error (network, not found, etc.).
 */
export async function fetchServerProgress(
  subscriberId: string | null,
  editionId: string
): Promise<number | null> {
  if (!subscriberId || !editionId || typeof window === "undefined") {
    return null;
  }

  try {
    const params = new URLSearchParams({ subscriberId, editionId });
    const response = await fetch(`/api/reader/progress?${params.toString()}`, {
      cache: "no-store",
    });
    if (!response.ok) return null;
    const { page } = (await response.json()) as { page?: number | null };
    return typeof page === "number" && page >= 1 ? Math.floor(page) : null;
  } catch {
    return null;
  }
}

/**
 * Persists the current page to the server (fire-and-forget).
 * Also updates localStorage as the primary local cache.
 */
export function syncProgressToServer(
  subscriberId: string | null,
  editionId: string,
  page: number
): void {
  if (!subscriberId || !editionId || typeof window === "undefined") {
    return;
  }

  // Always update localStorage immediately
  saveReadingProgress(subscriberId, editionId, page);

  // Best-effort server sync
  fetch("/api/reader/progress", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ subscriberId, editionId, page }),
  }).catch(() => {
    // Silent failure — local state is already saved
  });
}

