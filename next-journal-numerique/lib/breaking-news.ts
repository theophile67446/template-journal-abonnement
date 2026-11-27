/**
 * Breaking News — fetch + normalisation ticker (CT-DOC-BREAKING-001, PROMPT 6.1)
 * Fallback legacy automatique si l'API v2 échoue.
 */

const STRAPI_URL =
  process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";

/** Breaking News v2 — toujours actif */
export const BREAKING_NEWS_V2_ENABLED = true;

/** Fusion articles isBreaking dans le ticker (défaut true) */
export const BREAKING_LEGACY_ARTICLE_MERGE =
  process.env.NEXT_PUBLIC_BREAKING_LEGACY_ARTICLE_MERGE !== "false" &&
  process.env.BREAKING_LEGACY_ARTICLE_MERGE !== "false";

/** SSE temps réel ticker (M14, PROMPT 9.1) */
export const BREAKING_WEBSOCKET_ENABLED =
  process.env.NEXT_PUBLIC_BREAKING_WEBSOCKET_ENABLED === "true" ||
  process.env.BREAKING_WEBSOCKET_ENABLED === "true";

export type BreakingLevel = "minor" | "info" | "major" | "urgent";
export type BreakingPriority = "critical" | "elevated" | "normal";

export type BreakingChannel = "ticker" | "banner" | "hero" | "popup";

export interface BreakingTickerItem {
  id: number | string;
  text: string;
  /** URL CTA résolue (article slug > externalUrl > link) */
  url?: string;
  level: BreakingLevel;
  priority?: BreakingPriority;
  title?: string;
  subtitle?: string;
  summary?: string;
  imageUrl?: string;
  popupDurationSec?: "5" | "10" | "15" | "permanent" | string;
  updatedAt?: string;
  startAt?: string;
  order?: number;
}

/** Alias compat — `link` = `url` pour BreakingNews.tsx et code legacy */
export type BreakingNewsItem = BreakingTickerItem & { link?: string };

const LEVEL_PRIORITY: Record<BreakingLevel, number> = {
  urgent: 4,
  major: 3,
  info: 2,
  minor: 1,
};

const PRIORITY_WEIGHT: Record<BreakingPriority, number> = {
  critical: 4,
  elevated: 3,
  normal: 2,
};

const PRIORITY_TO_LEVEL: Record<BreakingPriority, BreakingLevel> = {
  critical: "urgent",
  elevated: "major",
  normal: "info",
};

async function strapiGet<T>(path: string): Promise<T> {
  const res = await fetch(`${STRAPI_URL}/api${path}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Strapi ${path} -> ${res.status}`);
  return res.json();
}

/**
 * Résolution CTA : article slug > externalUrl > link
 */
export function resolveCtaUrl(item: {
  ctaUrl?: string | null;
  articleSlug?: string | null;
  article?: { slug?: string } | null;
  externalUrl?: string | null;
  link?: string | null;
  url?: string | null;
}): string | undefined {
  if (item.ctaUrl) return item.ctaUrl;
  const slug = item.articleSlug ?? item.article?.slug;
  if (slug) return `/article/${slug}`;
  const external = item.externalUrl ?? item.link ?? item.url;
  return external ? String(external).trim() || undefined : undefined;
}

function readLevel(raw: Record<string, unknown>): BreakingLevel {
  const level = raw.level;
  if (
    level === "urgent" ||
    level === "major" ||
    level === "info" ||
    level === "minor"
  ) {
    return level;
  }
  const priority = raw.priority;
  if (priority === "critical" || priority === "elevated" || priority === "normal") {
    return PRIORITY_TO_LEVEL[priority];
  }
  return "info";
}

function readPriority(raw: Record<string, unknown>): BreakingPriority | undefined {
  const p = raw.priority;
  if (p === "critical" || p === "elevated" || p === "normal") return p;
  return undefined;
}

function withLinkCompat(item: BreakingTickerItem): BreakingNewsItem {
  return { ...item, link: item.url };
}

function normalizeLegacyRaw(b: Record<string, unknown>): BreakingNewsItem {
  const url = resolveCtaUrl({
    link: b.link as string | undefined,
    externalUrl: b.externalUrl as string | undefined,
    url: b.url as string | undefined,
  });
  return withLinkCompat({
    id: (b.id ?? b.documentId ?? "") as number | string,
    text: String(b.text ?? b.title ?? ""),
    title: b.title ? String(b.title) : undefined,
    subtitle: b.subtitle ? String(b.subtitle) : undefined,
    url,
    level: readLevel(b),
    priority: readPriority(b),
    updatedAt: b.updatedAt ? String(b.updatedAt) : undefined,
    order:
      typeof b.order === "number"
        ? b.order
        : typeof b.sortOrder === "number"
          ? b.sortOrder
          : 0,
  });
}

function normalizeV2Raw(b: Record<string, unknown>): BreakingNewsItem {
  const url = resolveCtaUrl({
    ctaUrl: b.ctaUrl as string | undefined,
    articleSlug: b.articleSlug as string | undefined,
    externalUrl: b.externalUrl as string | undefined,
    link: b.link as string | undefined,
  });
  return withLinkCompat({
    id: (b.id ?? b.documentId ?? "") as number | string,
    text: String(b.text ?? b.title ?? ""),
    title: b.title ? String(b.title) : undefined,
    subtitle: b.subtitle ? String(b.subtitle) : undefined,
    summary: b.summary ? String(b.summary) : undefined,
    popupDurationSec: b.popupDurationSec ? String(b.popupDurationSec) : undefined,
    url,
    level: readLevel(b),
    priority: readPriority(b),
    updatedAt: b.updatedAt ? String(b.updatedAt) : undefined,
    startAt: b.startAt ? String(b.startAt) : undefined,
    order:
      typeof b.sortOrder === "number"
        ? b.sortOrder
        : typeof b.order === "number"
          ? b.order
          : 0,
  });
}

/** R-BN-03 — hero réservé à la priorité critique */
export function isCriticalHeroAlert(item: BreakingNewsItem): boolean {
  if (item.priority === "critical") return true;
  if (!item.priority && item.level === "urgent") return true;
  return false;
}

export function sortBreakingTickerItems(items: BreakingTickerItem[]): BreakingTickerItem[] {
  return [...items].sort((a, b) => {
    const aScore = a.priority
      ? PRIORITY_WEIGHT[a.priority]
      : LEVEL_PRIORITY[a.level];
    const bScore = b.priority
      ? PRIORITY_WEIGHT[b.priority]
      : LEVEL_PRIORITY[b.level];
    if (bScore !== aScore) return bScore - aScore;
    const aStart = Date.parse(a.startAt ?? a.updatedAt ?? "") || 0;
    const bStart = Date.parse(b.startAt ?? b.updatedAt ?? "") || 0;
    if (bStart !== aStart) return bStart - aStart;
    return (a.order ?? 0) - (b.order ?? 0);
  });
}

/** Une seule alerte : max priorité puis ordre (R-BN-02). */
export function pickTopBreakingAlert(
  items: BreakingNewsItem[]
): BreakingNewsItem | null {
  const sorted = sortBreakingTickerItems(items);
  return sorted[0] ?? null;
}

async function fetchLegacyBreaking(): Promise<BreakingNewsItem[]> {
  const r = await strapiGet<{ data: Record<string, unknown>[] }>(
    "/breaking-news-items?pagination[limit]=20&filters[isActive][$eq]=true&sort=order:asc"
  );
  return (r.data || []).map(normalizeLegacyRaw);
}

async function fetchV2Breaking(channel: BreakingChannel): Promise<BreakingNewsItem[]> {
  const r = await strapiGet<{ data: Record<string, unknown>[] }>(
    `/breaking-news/active?channel=${encodeURIComponent(channel)}&limit=20`
  );
  return (r.data || []).map(normalizeV2Raw);
}

/**
 * Charge les alertes actives pour un canal.
 * v2 si flag ON (fallback legacy en cas d'erreur), sinon legacy seul.
 */
export async function fetchActiveBreaking(
  channel: BreakingChannel = "ticker"
): Promise<BreakingNewsItem[]> {
  if (BREAKING_NEWS_V2_ENABLED) {
    try {
      return await fetchV2Breaking(channel);
    } catch (err) {
      if (typeof console !== "undefined") {
        console.warn("[breaking-news] API v2 indisponible, fallback legacy", err);
      }
      if (channel !== "ticker") return [];
      return fetchLegacyBreaking();
    }
  }
  // Legacy API sans filtre canal — réservé au ticker
  if (channel !== "ticker") return [];
  return fetchLegacyBreaking();
}
