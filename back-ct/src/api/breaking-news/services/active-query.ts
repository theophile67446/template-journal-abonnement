/**
 * Requête alertes breaking actives (CDC §10.1, PROMPT 4.2).
 */

import {
  type DisplayMode,
  isDisplayMode,
  legacyLevelToPriority,
  normalizeDisplayModeList,
  priorityToLegacyLevel,
  priorityWeight,
  type Priority,
} from './display-rules';
import { popupDurationFromStorage } from './popup-duration';

const BREAKING_UID = 'api::breaking-news.breaking-news';

export const ACTIVE_CHANNELS = ['ticker', 'banner', 'hero', 'popup'] as const;
export type ActiveChannel = (typeof ACTIVE_CHANNELS)[number];

export function parseActiveChannel(value: unknown): ActiveChannel {
  const channel = typeof value === 'string' ? value : 'ticker';
  if ((ACTIVE_CHANNELS as readonly string[]).includes(channel)) {
    return channel as ActiveChannel;
  }
  return 'ticker';
}

function resolvePriority(entry: Record<string, unknown>): Priority {
  const p = entry.priority;
  if (p === 'critical' || p === 'elevated' || p === 'normal') {
    return p;
  }
  return legacyLevelToPriority(String(entry.level ?? 'info'));
}

function isActiveRecord(entry: Record<string, unknown>): boolean {
  if (entry.status === 'active') return true;
  if (!entry.status && entry.isActive === true) return true;
  return false;
}

function isInTimeWindow(entry: Record<string, unknown>, now: Date): boolean {
  if (entry.startAt && new Date(String(entry.startAt)) > now) return false;
  if (entry.expiresAt && new Date(String(entry.expiresAt)) <= now) return false;
  return true;
}

function hasDisplayChannel(
  entry: Record<string, unknown>,
  channel: ActiveChannel
): boolean {
  const modes = normalizeDisplayModeList(entry.displayModes);
  const effective = modes.length > 0 ? modes : (['ticker'] as DisplayMode[]);
  return effective.includes(channel);
}

function resolveCtaUrl(entry: Record<string, unknown>): string | null {
  const article = entry.article as Record<string, unknown> | null | undefined;
  if (article?.slug) return `/article/${article.slug}`;
  const external = entry.externalUrl ?? entry.link;
  return external ? String(external) : null;
}

export function mapActiveBreakingPublic(entry: Record<string, unknown>) {
  const priority = resolvePriority(entry);
  const level = String(entry.level ?? priorityToLegacyLevel(priority));
  const text = String(entry.text ?? entry.title ?? '');
  const link = entry.link ?? entry.externalUrl ?? null;

  const article = entry.article as Record<string, unknown> | null | undefined;

  return {
    id: entry.documentId ?? entry.id,
    documentId: entry.documentId ?? null,
    // legacy ticker
    text,
    link,
    level,
    // v2 public payload (§7.3)
    title: entry.title ?? entry.text ?? text,
    subtitle: entry.subtitle ?? null,
    summary: entry.summary ?? null,
    externalUrl: entry.externalUrl ?? entry.link ?? null,
    articleId: article?.documentId ?? null,
    articleSlug: article?.slug ?? null,
    ctaUrl: resolveCtaUrl(entry),
    priority,
    displayModes: normalizeDisplayModeList(entry.displayModes),
    status: entry.status ?? (entry.isActive ? 'active' : 'disabled'),
    startAt: entry.startAt ?? entry.publishedDate ?? null,
    expiresAt: entry.expiresAt ?? null,
    popupDurationSec: popupDurationFromStorage(entry.popupDurationSec),
    sortOrder: entry.sortOrder ?? entry.order ?? 0,
    updatedAt: entry.updatedAt ?? null,
  };
}

export async function fetchActiveBreakingNews(
  strapi: any,
  options: { channel?: ActiveChannel; limit?: number } = {}
) {
  const channel = options.channel ?? 'ticker';
  const limit = Math.min(Math.max(options.limit ?? 20, 1), 100);
  const now = new Date();

  const rows = await strapi.db.query(BREAKING_UID).findMany({
    populate: ['article'],
  });

  const filtered = rows
    .filter((entry: Record<string, unknown>) => isActiveRecord(entry))
    .filter((entry: Record<string, unknown>) => isInTimeWindow(entry, now))
    .filter((entry: Record<string, unknown>) => hasDisplayChannel(entry, channel))
    .sort((a: Record<string, unknown>, b: Record<string, unknown>) => {
      const byPriority =
        priorityWeight(resolvePriority(b)) - priorityWeight(resolvePriority(a));
      if (byPriority !== 0) return byPriority;

      const startB = new Date(String(b.startAt ?? b.publishedDate ?? b.createdAt ?? 0)).getTime();
      const startA = new Date(String(a.startAt ?? a.publishedDate ?? a.createdAt ?? 0)).getTime();
      return startB - startA;
    })
    .slice(0, limit)
    .map((entry: Record<string, unknown>) => mapActiveBreakingPublic(entry));

  return { channel, count: filtered.length, data: filtered };
}

export { isDisplayMode };
