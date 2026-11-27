"use client";

import { PDF_HEAD_PREFETCH_RANGE } from "@/lib/pdf-reader-config";

type PrefetchInit = {
  credentials?: RequestCredentials;
};

const inflight = new Map<string, Promise<void>>();

/**
 * Précharge l'en-tête du PDF (xref en tête après linearisation qpdf / Fast Web View).
 */
export function prefetchPdfHead(
  url: string,
  init?: PrefetchInit
): Promise<void> {
  if (typeof window === "undefined" || !url.trim()) {
    return Promise.resolve();
  }

  const key = url.trim();
  const existing = inflight.get(key);
  if (existing) return existing;

  const credentials = init?.credentials ?? "omit";
  const promise = fetch(key, {
    credentials,
    headers: { Range: PDF_HEAD_PREFETCH_RANGE },
  })
    .then(() => undefined)
    .catch(() => undefined)
    .finally(() => {
      inflight.delete(key);
    });

  inflight.set(key, promise);
  return promise;
}

/** Alias — head-only depuis linearisation qpdf. */
export function prefetchPdfHeadTail(
  url: string,
  init?: PrefetchInit
): Promise<void> {
  return prefetchPdfHead(url, init);
}

export function abortPdfHeadTailPrefetch(url: string): void {
  inflight.delete(url.trim());
}
