"use client";

export type ReaderFavoriteItem = {
  articleSlug: string;
  articleTitle: string;
  rubricSlug?: string | null;
  savedAt: string;
};

export type ReaderHistoryItem = {
  articleSlug: string;
  articleTitle: string;
  rubricSlug?: string | null;
  progress: number;
  readAt: string;
};

export type CtArticleMetaClient = {
  slug: string;
  title: string;
  imageUrl?: string;
  rubric?: string;
  rubricSlug?: string;
  isPremium?: boolean;
};

async function readerJson<T>(path: string, init?: RequestInit): Promise<T | null> {
  try {
    const res = await fetch(path, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers as Record<string, string> | undefined),
      },
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function fetchReaderFavorites(): Promise<ReaderFavoriteItem[]> {
  const data = await readerJson<{ items?: ReaderFavoriteItem[] }>(
    "/api/reader/favorites"
  );
  return Array.isArray(data?.items) ? data.items : [];
}

export async function removeReaderFavorite(articleSlug: string): Promise<boolean> {
  try {
    const res = await fetch(
      `/api/reader/favorites?articleSlug=${encodeURIComponent(articleSlug)}`,
      { method: "DELETE" }
    );
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchReaderHistory(): Promise<ReaderHistoryItem[]> {
  const data = await readerJson<{ items?: ReaderHistoryItem[] }>(
    "/api/reader/history"
  );
  return Array.isArray(data?.items) ? data.items : [];
}

export async function clearReaderHistory(): Promise<boolean> {
  try {
    const res = await fetch("/api/reader/history", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clear: true }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchArticlesMeta(
  slugs: string[]
): Promise<Record<string, CtArticleMetaClient>> {
  if (slugs.length === 0) return {};
  const data = await readerJson<{ articles?: Record<string, CtArticleMetaClient> }>(
    `/api/reader/articles-meta?slugs=${encodeURIComponent(slugs.join(","))}`
  );
  return data?.articles ?? {};
}

export function formatReaderDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}
