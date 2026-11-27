import "server-only";

import type { ReaderAccessResult } from "@/lib/reader-access-types";

export type ReaderAccessCacheKey = string;

const DEFAULT_TTL_MS = 900_000; // 15 min
const DENIED_TTL_MS = 120_000; // 2 min max for denied decisions

type CacheEntry = {
  result: ReaderAccessResult;
  expiresAt: number;
};

const cache = new Map<ReaderAccessCacheKey, CacheEntry>();

function parsePositiveInt(value: string | undefined, fallback: number): number {
  if (!value?.trim()) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function getDefaultTtlMs(): number {
  return parsePositiveInt(process.env.READER_ACCESS_CACHE_TTL_MS, DEFAULT_TTL_MS);
}

function resolveTtlMs(result: ReaderAccessResult, ttlMs?: number): number {
  if (typeof ttlMs === "number" && Number.isFinite(ttlMs) && ttlMs > 0) {
    return ttlMs;
  }
  if (!result.allowed) {
    return Math.min(getDefaultTtlMs(), DENIED_TTL_MS);
  }
  return getDefaultTtlMs();
}

function normalizeEditionDate(editionDate: string): string {
  return editionDate.trim().toLowerCase();
}

export function buildReaderAccessCacheKey(
  subscriberId: string,
  editionId: string,
  editionDate: string
): ReaderAccessCacheKey {
  const sub = subscriberId.trim();
  const edition = editionId.trim();
  const date = normalizeEditionDate(editionDate ?? "");
  return `${sub}:${edition}:${date}`;
}

function cloneResult(result: ReaderAccessResult): ReaderAccessResult {
  return {
    allowed: result.allowed,
    reason: result.reason,
    debug: { ...result.debug },
  };
}

export function getCachedReaderAccess(key: string): ReaderAccessResult | null {
  const entry = cache.get(key);
  if (!entry) {
    return null;
  }
  if (entry.expiresAt <= Date.now()) {
    cache.delete(key);
    return null;
  }
  return cloneResult(entry.result);
}

export function setCachedReaderAccess(
  key: string,
  result: ReaderAccessResult,
  ttlMs?: number
): void {
  const expiresAt = Date.now() + resolveTtlMs(result, ttlMs);
  cache.set(key, {
    result: cloneResult(result),
    expiresAt,
  });
}

function keyMatchesSubscriber(key: ReaderAccessCacheKey, subscriberId: string): boolean {
  const normalized = subscriberId.trim();
  if (!normalized) return false;
  return key === normalized || key.startsWith(`${normalized}:`);
}

function keyMatchesEdition(key: ReaderAccessCacheKey, editionId: string): boolean {
  const normalized = editionId.trim();
  if (!normalized) return false;
  const parts = key.split(":");
  return parts.length >= 2 && parts[1] === normalized;
}

export function invalidateReaderAccessForSubscriber(subscriberId: string): void {
  const normalized = subscriberId.trim();
  if (!normalized) return;

  for (const key of cache.keys()) {
    if (keyMatchesSubscriber(key, normalized)) {
      cache.delete(key);
    }
  }
}

export function invalidateReaderAccessForEdition(editionId: string): void {
  const normalized = editionId.trim();
  if (!normalized) return;

  for (const key of cache.keys()) {
    if (keyMatchesEdition(key, normalized)) {
      cache.delete(key);
    }
  }
}

export function clearReaderAccessCache(): void {
  cache.clear();
}
