"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  fetchServerHistory,
  syncServerHistory,
  upsertServerHistory,
  type ServerHistoryItem,
} from "@/lib/reader-api";

const RUBRIC_HISTORY_KEY = "ct_reading_history";
const ARTICLE_HISTORY_KEY = "ct_article_reading_history";
const SYNC_FLAG_KEY = "ct_history_synced_v1";
const MAX_RUBRIC_HISTORY = 10;
const MAX_ARTICLE_HISTORY = 50;

/** Legacy — affinité rubriques. */
export interface HistoryItem {
  rubric: string;
  timestamp: number;
}

export interface ArticleHistoryEntry {
  articleSlug: string;
  articleTitle: string;
  rubricSlug: string;
  progress: number;
  readAt: number;
}

export type ReadingHistoryInput =
  | string
  | {
      articleSlug: string;
      articleTitle: string;
      rubricSlug?: string;
      progress?: number;
    };

function serverToArticleEntry(item: ServerHistoryItem): ArticleHistoryEntry {
  return {
    articleSlug: item.articleSlug,
    articleTitle: item.articleTitle,
    rubricSlug: item.rubricSlug ?? "",
    progress: Number(item.progress ?? 100),
    readAt: item.readAt ? new Date(item.readAt).getTime() : Date.now(),
  };
}

function mergeArticleHistory(
  local: ArticleHistoryEntry[],
  server: ServerHistoryItem[]
): ArticleHistoryEntry[] {
  const merged = new Map<string, ArticleHistoryEntry>();
  for (const item of server) {
    merged.set(item.articleSlug, serverToArticleEntry(item));
  }
  for (const item of local) {
    if (!merged.has(item.articleSlug)) {
      merged.set(item.articleSlug, item);
    }
  }
  return [...merged.values()]
    .sort((a, b) => b.readAt - a.readAt)
    .slice(0, MAX_ARTICLE_HISTORY);
}

export function useReadingHistory() {
  const [rubricHistory, setRubricHistory] = useState<HistoryItem[]>([]);
  const [articleHistory, setArticleHistory] = useState<ArticleHistoryEntry[]>([]);
  const [syncedWithAccount, setSyncedWithAccount] = useState(false);
  const syncStarted = useRef(false);

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      let localRubrics: HistoryItem[] = [];
      let localArticles: ArticleHistoryEntry[] = [];

      try {
        const storedRubrics = localStorage.getItem(RUBRIC_HISTORY_KEY);
        if (storedRubrics) {
          localRubrics = JSON.parse(storedRubrics);
        }
      } catch {
        localRubrics = [];
      }

      try {
        const storedArticles = localStorage.getItem(ARTICLE_HISTORY_KEY);
        if (storedArticles) {
          localArticles = JSON.parse(storedArticles);
        }
      } catch {
        localArticles = [];
      }

      if (cancelled) return;
      setRubricHistory(Array.isArray(localRubrics) ? localRubrics : []);
      setArticleHistory(Array.isArray(localArticles) ? localArticles : []);

      let authenticated = false;
      try {
        const sessionRes = await fetch("/api/auth/session", { cache: "no-store" });
        const sessionData = await sessionRes.json();
        authenticated = !!sessionData?.authenticated;
      } catch {
        authenticated = false;
      }

      if (!authenticated) {
        if (!cancelled) setSyncedWithAccount(false);
        return;
      }

      const serverItems = await fetchServerHistory();
      if (cancelled || !serverItems) return;

      const alreadySynced = localStorage.getItem(SYNC_FLAG_KEY) === "1";
      let mergedServer = serverItems;

      if (!alreadySynced && localArticles.length > 0 && !syncStarted.current) {
        syncStarted.current = true;
        const synced = await syncServerHistory(
          localArticles.map((entry) => ({
            articleSlug: entry.articleSlug,
            articleTitle: entry.articleTitle,
            rubricSlug: entry.rubricSlug,
            progress: entry.progress,
            readAt: new Date(entry.readAt).toISOString(),
          }))
        );
        if (synced) {
          mergedServer = synced;
          localStorage.setItem(SYNC_FLAG_KEY, "1");
        }
      } else if (!alreadySynced && localArticles.length === 0) {
        localStorage.setItem(SYNC_FLAG_KEY, "1");
      }

      setArticleHistory(mergeArticleHistory(localArticles, mergedServer));
      setSyncedWithAccount(true);
    }

    bootstrap();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(RUBRIC_HISTORY_KEY, JSON.stringify(rubricHistory));
    } catch {
      /* ignore */
    }
  }, [rubricHistory]);

  useEffect(() => {
    try {
      localStorage.setItem(ARTICLE_HISTORY_KEY, JSON.stringify(articleHistory));
    } catch {
      /* ignore */
    }
  }, [articleHistory]);

  const addRubricToHistory = useCallback((rubric: string) => {
    const newItem: HistoryItem = { rubric, timestamp: Date.now() };
    setRubricHistory((prev) =>
      [newItem, ...prev.filter((h) => h.rubric !== rubric)].slice(
        0,
        MAX_RUBRIC_HISTORY
      )
    );
  }, []);

  const addArticleToHistory = useCallback(
    async (entry: {
      articleSlug: string;
      articleTitle: string;
      rubricSlug?: string;
      progress?: number;
    }) => {
      const slug = entry.articleSlug?.trim();
      if (!slug) return;

      const nextEntry: ArticleHistoryEntry = {
        articleSlug: slug,
        articleTitle: entry.articleTitle,
        rubricSlug: entry.rubricSlug ?? "",
        progress: entry.progress ?? 100,
        readAt: Date.now(),
      };

      setArticleHistory((prev) =>
        [nextEntry, ...prev.filter((h) => h.articleSlug !== slug)].slice(
          0,
          MAX_ARTICLE_HISTORY
        )
      );

      if (entry.rubricSlug) {
        addRubricToHistory(entry.rubricSlug);
      }

      if (syncedWithAccount) {
        await upsertServerHistory({
          articleSlug: slug,
          articleTitle: entry.articleTitle,
          rubricSlug: entry.rubricSlug,
          progress: entry.progress ?? 100,
          readAt: new Date().toISOString(),
        });
      }
    },
    [addRubricToHistory, syncedWithAccount]
  );

  const addToHistory = useCallback(
    (input: ReadingHistoryInput) => {
      if (typeof input === "string") {
        addRubricToHistory(input);
        return;
      }
      void addArticleToHistory(input);
    },
    [addRubricToHistory, addArticleToHistory]
  );

  const getTopRubrics = useCallback(() => {
    const counts: Record<string, number> = {};
    rubricHistory.forEach((h) => {
      counts[h.rubric] = (counts[h.rubric] || 0) + 1;
    });
    articleHistory.forEach((h) => {
      if (h.rubricSlug) {
        counts[h.rubricSlug] = (counts[h.rubricSlug] || 0) + 1;
      }
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([rubric]) => rubric);
  }, [rubricHistory, articleHistory]);

  return {
    history: rubricHistory,
    articleHistory,
    addToHistory,
    getTopRubrics,
  };
}
