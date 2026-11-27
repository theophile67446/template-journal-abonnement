"use client";

import { useState, useEffect, useCallback, useRef } from "react";

import {
  addServerFavorite,
  fetchServerFavorites,
  removeServerFavorite,
  syncServerFavorites,
  type ServerFavoriteItem,
} from "@/lib/reader-api";
import { useSubscriberSession } from "@/lib/premiumAuth";

export interface FavoriteArticle {
  id: string;
  slug: string;
  title: string;
  rubric: string;
  rubricColor: string;
  isPremium: boolean;
  date: string;
  author: string;
  excerpt: string;
  imageUrl: string;
  savedAt: number;
}

const STORAGE_KEY = "cameroon_tribune_favorites";
const SYNC_FLAG_KEY = "ct_favorites_synced_v1";

function favoriteKey(article: Pick<FavoriteArticle, "id" | "slug">): string {
  return article.slug?.trim() || article.id;
}

function serverToFavorite(
  item: ServerFavoriteItem,
  localBySlug: Map<string, FavoriteArticle>
): FavoriteArticle {
  const local = localBySlug.get(item.articleSlug);
  return {
    id: item.articleSlug,
    slug: item.articleSlug,
    title: item.articleTitle,
    rubric: local?.rubric ?? item.rubricSlug ?? "",
    rubricColor: local?.rubricColor ?? "#475467",
    isPremium: local?.isPremium ?? false,
    date: local?.date ?? "",
    author: local?.author ?? "",
    excerpt: local?.excerpt ?? "",
    imageUrl: local?.imageUrl ?? "",
    savedAt: item.savedAt ? new Date(item.savedAt).getTime() : Date.now(),
  };
}

function mergeFavorites(
  local: FavoriteArticle[],
  server: ServerFavoriteItem[]
): FavoriteArticle[] {
  const localBySlug = new Map(local.map((f) => [favoriteKey(f), f]));
  const merged = new Map<string, FavoriteArticle>();

  for (const item of server) {
    merged.set(item.articleSlug, serverToFavorite(item, localBySlug));
  }
  for (const item of local) {
    const key = favoriteKey(item);
    if (!merged.has(key)) {
      merged.set(key, item);
    }
  }

  return [...merged.values()].sort((a, b) => b.savedAt - a.savedAt);
}

export function useFavorites() {
  const { subscriber, loading: sessionLoading } = useSubscriberSession();
  const [favorites, setFavorites] = useState<FavoriteArticle[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [syncedWithAccount, setSyncedWithAccount] = useState(false);
  const syncStarted = useRef(false);
  const lastSubscriberId = useRef<string | null>(null);

  useEffect(() => {
    if (sessionLoading) return;

    let cancelled = false;
    const subscriberId = subscriber?.id ?? null;
    const subscriberChanged = subscriberId !== lastSubscriberId.current;
    if (subscriberChanged) {
      syncStarted.current = false;
    }
    lastSubscriberId.current = subscriberId;

    async function bootstrap() {
      let local: FavoriteArticle[] = [];
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          local = Array.isArray(parsed) ? parsed : [];
        }
      } catch {
        local = [];
      }

      if (cancelled) return;
      setFavorites(local);

      if (!subscriberId) {
        if (!cancelled) {
          setSyncedWithAccount(false);
          setIsLoading(false);
        }
        return;
      }

      if (!cancelled) setIsLoading(true);

      const serverItems = await fetchServerFavorites();
      if (cancelled) return;

      if (serverItems !== null) {
        const syncKey = `${SYNC_FLAG_KEY}:${subscriberId}`;
        const alreadySynced =
          !subscriberChanged && localStorage.getItem(syncKey) === "1";
        let mergedServer = serverItems;

        if (!alreadySynced && local.length > 0 && !syncStarted.current) {
          syncStarted.current = true;
          const synced = await syncServerFavorites(
            local.map((f) => ({
              articleSlug: favoriteKey(f),
              articleTitle: f.title,
              rubricSlug: f.rubric,
              savedAt: new Date(f.savedAt).toISOString(),
            }))
          );
          if (synced) {
            mergedServer = synced;
            localStorage.setItem(syncKey, "1");
          }
        } else if (!alreadySynced && local.length === 0) {
          localStorage.setItem(syncKey, "1");
        }

        const merged = mergeFavorites(local, mergedServer);
        setFavorites(merged);
        setSyncedWithAccount(true);
      }

      if (!cancelled) setIsLoading(false);
    }

    bootstrap();
    return () => {
      cancelled = true;
    };
  }, [sessionLoading, subscriber?.id]);

  useEffect(() => {
    if (!isLoading) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
      } catch (error) {
        console.error("Erreur lors de la sauvegarde des favoris:", error);
      }
    }
  }, [favorites, isLoading]);

  const addFavorite = useCallback(async (article: FavoriteArticle) => {
    const key = favoriteKey(article);
    setFavorites((prev) => {
      if (prev.some((fav) => favoriteKey(fav) === key)) return prev;
      return [{ ...article, savedAt: Date.now() }, ...prev];
    });

    if (subscriber?.id) {
      const ok = await addServerFavorite({
        articleSlug: key,
        articleTitle: article.title,
        rubricSlug: article.rubric,
        savedAt: new Date().toISOString(),
      });
      if (ok) setSyncedWithAccount(true);
    }
  }, [subscriber?.id]);

  const removeFavorite = useCallback(async (articleId: string) => {
    setFavorites((prev) =>
      prev.filter((fav) => fav.id !== articleId && fav.slug !== articleId)
    );

    if (subscriber?.id) {
      await removeServerFavorite(articleId);
    }
  }, [subscriber?.id]);

  const isFavorite = useCallback(
    (articleId: string) =>
      favorites.some((fav) => fav.id === articleId || fav.slug === articleId),
    [favorites]
  );

  const toggleFavorite = useCallback(
    (article: FavoriteArticle) => {
      const key = favoriteKey(article);
      if (isFavorite(key)) {
        void removeFavorite(key);
      } else {
        void addFavorite(article);
      }
    },
    [isFavorite, removeFavorite, addFavorite]
  );

  const getFavoritesByDate = useCallback(
    () => [...favorites].sort((a, b) => b.savedAt - a.savedAt),
    [favorites]
  );

  const getFavoritesByRubric = useCallback(
    () => [...favorites].sort((a, b) => a.rubric.localeCompare(b.rubric)),
    [favorites]
  );

  const getFavoritesByRubricName = useCallback(
    (rubricName: string) =>
      favorites.filter(
        (fav) => fav.rubric.toLowerCase() === rubricName.toLowerCase()
      ),
    [favorites]
  );

  const getPremiumFavorites = useCallback(
    () => favorites.filter((fav) => fav.isPremium),
    [favorites]
  );

  const getFreeFavorites = useCallback(
    () => favorites.filter((fav) => !fav.isPremium),
    [favorites]
  );

  const clearAllFavorites = useCallback(() => setFavorites([]), []);

  const count = favorites.length;
  const premiumCount = getPremiumFavorites().length;
  const freeCount = getFreeFavorites().length;

  return {
    favorites,
    isLoading,
    count,
    premiumCount,
    freeCount,
    addFavorite,
    removeFavorite,
    isFavorite,
    toggleFavorite,
    getFavoritesByDate,
    getFavoritesByRubric,
    getFavoritesByRubricName,
    getPremiumFavorites,
    getFreeFavorites,
    clearAllFavorites,
  };
}
