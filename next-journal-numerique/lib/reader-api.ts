"use client";

/** Base same-origin pour les APIs reader (proxy vers abonnement côté serveur CT). */
export const READER_API_BASE = "/api/reader";

export type ServerFavoriteItem = {
  articleSlug: string;
  articleTitle: string;
  rubricSlug?: string | null;
  savedAt: string;
};

export type ServerHistoryItem = {
  articleSlug: string;
  articleTitle: string;
  rubricSlug?: string | null;
  progress: number;
  readAt: string;
};

async function readerFetch(
  path: string,
  init?: RequestInit
): Promise<Response> {
  return fetch(`${READER_API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers as Record<string, string> | undefined),
    },
    cache: "no-store",
    credentials: "same-origin",
  });
}

export async function fetchServerFavorites(): Promise<ServerFavoriteItem[] | null> {
  try {
    const res = await readerFetch("/favorites");
    if (res.status === 401) return null;
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data?.items) ? data.items : [];
  } catch {
    return null;
  }
}

export async function addServerFavorite(payload: {
  articleSlug: string;
  articleTitle: string;
  rubricSlug?: string;
  savedAt?: string;
}): Promise<boolean> {
  try {
    const res = await readerFetch("/favorites", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function syncServerFavorites(
  items: Array<{
    articleSlug: string;
    articleTitle: string;
    rubricSlug?: string;
    savedAt?: string;
  }>
): Promise<ServerFavoriteItem[] | null> {
  try {
    const res = await readerFetch("/favorites", {
      method: "POST",
      body: JSON.stringify({ sync: true, items }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data?.items) ? data.items : [];
  } catch {
    return null;
  }
}

export async function removeServerFavorite(articleSlug: string): Promise<boolean> {
  try {
    const res = await readerFetch(
      `/favorites?articleSlug=${encodeURIComponent(articleSlug)}`,
      { method: "DELETE" }
    );
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchServerHistory(): Promise<ServerHistoryItem[] | null> {
  try {
    const res = await readerFetch("/history");
    if (res.status === 401) return null;
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data?.items) ? data.items : [];
  } catch {
    return null;
  }
}

export async function upsertServerHistory(payload: {
  articleSlug: string;
  articleTitle: string;
  rubricSlug?: string;
  progress?: number;
  readAt?: string;
}): Promise<boolean> {
  try {
    const res = await readerFetch("/history", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function syncServerHistory(
  items: Array<{
    articleSlug: string;
    articleTitle: string;
    rubricSlug?: string;
    progress?: number;
    readAt?: string;
  }>
): Promise<ServerHistoryItem[] | null> {
  try {
    const res = await readerFetch("/history", {
      method: "POST",
      body: JSON.stringify({ sync: true, items }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data?.items) ? data.items : [];
  } catch {
    return null;
  }
}
