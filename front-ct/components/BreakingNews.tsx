// TICKER LEGACY — ne pas supprimer l'animation
"use client";

import { useState, useEffect } from "react";
import { useBreakingNews, useBreakingArticles } from "@/lib/hooks";
import type { BreakingNewsItem } from "@/lib/hooks";
import { resolveCtaUrl } from "@/lib/breaking-news";
import BreakingTickerBar, { type TickerDisplayItem } from "./BreakingTickerBar";

type Level = BreakingNewsItem["level"];

/** sessionStorage — masquage 24 h après clic sur X (BUG-BN-05) */
const DISMISS_KEY = "bn-ticker-dismissed-at";
const DISMISS_MS = 24 * 60 * 60 * 1000;

const LEVEL_PRIORITY: Record<Level, number> = {
  urgent: 4,
  major: 3,
  info: 2,
  minor: 1,
};

function topLevel(items: BreakingNewsItem[]): Level {
  if (!items.length) return "info";
  return items.reduce<Level>((best, item) => {
    return LEVEL_PRIORITY[item.level] > LEVEL_PRIORITY[best] ? item.level : best;
  }, "minor");
}

function readDismissedAt(): number | null {
  if (typeof window === "undefined") return null;
  const raw = sessionStorage.getItem(DISMISS_KEY);
  if (!raw) return null;
  const ts = Number(raw);
  if (!Number.isFinite(ts) || Date.now() - ts > DISMISS_MS) {
    sessionStorage.removeItem(DISMISS_KEY);
    return null;
  }
  return ts;
}

function latestBreakingUpdatedAt(items: BreakingNewsItem[]): number {
  return items.reduce((max, item) => {
    if (!item.updatedAt) return max;
    const t = new Date(item.updatedAt).getTime();
    return Number.isFinite(t) && t > max ? t : max;
  }, 0);
}

function hasNewerBreaking(items: BreakingNewsItem[], dismissedAt: number): boolean {
  const latest = latestBreakingUpdatedAt(items);
  return latest > dismissedAt;
}

function clearDismissedAt(): void {
  if (typeof window !== "undefined") {
    sessionStorage.removeItem(DISMISS_KEY);
  }
}

function mapDedicatedItem(item: BreakingNewsItem): TickerDisplayItem {
  return {
    label: (item.title || item.text || "").trim(),
    href: resolveCtaUrl(item) || item.url || item.link || "/article",
  };
}

function buildTickerItems(
  liveItems: BreakingNewsItem[] | null | undefined,
  articleItems: { text: string; url: string }[] | null | undefined
): TickerDisplayItem[] {
  const fromArticles: TickerDisplayItem[] = (articleItems || []).map((item) => ({
    label: item.text,
    href: item.url,
  }));
  const dedicatedItems = (liveItems || []).map(mapDedicatedItem);
  return [...fromArticles, ...dedicatedItems];
}

export default function BreakingNews() {
  const [visible, setVisible] = useState(true);
  const { data: liveItems } = useBreakingNews();
  const { data: articleItems } = useBreakingArticles();

  const newsItems = buildTickerItems(liveItems, articleItems);
  const badge = topLevel(liveItems || []);

  // Restaurer l'état dismiss depuis sessionStorage (SSR-safe)
  useEffect(() => {
    const dismissedAt = readDismissedAt();
    if (dismissedAt !== null) {
      setVisible(false);
    }
  }, []);

  // Réafficher si un breaking dédié a été publié/modifié après le dismiss
  useEffect(() => {
    if (!liveItems?.length) return;
    const dismissedAt = readDismissedAt();
    if (dismissedAt !== null && hasNewerBreaking(liveItems, dismissedAt)) {
      clearDismissedAt();
      setVisible(true);
    }
  }, [liveItems]);

  function handleDismiss() {
    if (typeof window !== "undefined") {
      sessionStorage.setItem(DISMISS_KEY, String(Date.now()));
    }
    setVisible(false);
  }

  if (!visible || newsItems.length === 0) return null;

  return (
    <BreakingTickerBar items={newsItems} badge={badge} onDismiss={handleDismiss} />
  );
}
