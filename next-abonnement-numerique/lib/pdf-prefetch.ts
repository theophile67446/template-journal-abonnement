"use client";

import { PDF_CACHE_NAME } from "@/lib/pdf-reader-config";
import { readerFetch } from "@/lib/reader-fetch";

type InflightEntry = {
  promise: Promise<void>;
  abortController: AbortController;
};

const inflight = new Map<string, InflightEntry>();

function editionPdfUrl(editionId: string) {
  return `/api/reader/editions/${editionId}`;
}

function inflightKeysForEdition(editionId: string): string[] {
  const url = editionPdfUrl(editionId);
  return [url, `warm:${url}`];
}

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

function startInflight(
  key: string,
  task: (signal: AbortSignal) => Promise<void>
): Promise<void> {
  const existing = inflight.get(key);
  if (existing && !existing.abortController.signal.aborted) {
    return existing.promise;
  }

  const abortController = new AbortController();
  const promise = task(abortController.signal).catch((error) => {
    if (!isAbortError(error)) {
      // Prefetch / warm : best-effort, pas de rejet non géré.
    }
  }).finally(() => {
      const current = inflight.get(key);
      if (current?.abortController === abortController) {
        inflight.delete(key);
      }
    });

  inflight.set(key, { promise, abortController });
  return promise;
}

async function putPdfInCache(
  url: string,
  options?: { onProgress?: (pct: number) => void; signal?: AbortSignal }
) {
  const { onProgress, signal } = options ?? {};

  if (signal?.aborted) {
    throw new DOMException("Aborted", "AbortError");
  }

  const cache = await caches.open(PDF_CACHE_NAME);
  const req = new Request(url, { method: "GET" });
  const hit = await cache.match(req);
  if (hit?.ok) return;

  if (signal?.aborted) {
    throw new DOMException("Aborted", "AbortError");
  }

  const res = await readerFetch(url, { signal });
  if (!res.ok) return;

  const contentLength = res.headers.get("content-length");
  const total = contentLength ? parseInt(contentLength, 10) : 0;
  if (!total || !res.body) {
    await cache.put(req, res.clone());
    onProgress?.(100);
    return;
  }

  const reader = res.body.getReader();
  const chunks: BlobPart[] = [];
  let received = 0;
  try {
    for (;;) {
      if (signal?.aborted) {
        await reader.cancel();
        throw new DOMException("Aborted", "AbortError");
      }
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      received += value.length;
      onProgress?.(Math.min(99, Math.round((received / total) * 100)));
    }
  } catch (error) {
    await reader.cancel().catch(() => {});
    throw error;
  }

  if (signal?.aborted) {
    throw new DOMException("Aborted", "AbortError");
  }

  onProgress?.(100);
  const blob = new Blob(chunks, {
    type: res.headers.get("content-type") || "application/pdf",
  });
  await cache.put(
    req,
    new Response(blob, {
      status: res.status,
      statusText: res.statusText,
      headers: res.headers,
    })
  );
}

/** Annule prefetch / warm en cours pour une édition (ex. ouverture lecteur). */
export function abortEditionPdfPrefetch(editionId: string): void {
  if (!editionId) return;
  for (const key of inflightKeysForEdition(editionId)) {
    const entry = inflight.get(key);
    if (!entry) continue;
    entry.abortController.abort();
    inflight.delete(key);
  }
}

/** Annule tous les prefetch / warm PDF en cours. */
export function abortAllPdfPrefetches(): void {
  for (const entry of inflight.values()) {
    entry.abortController.abort();
  }
  inflight.clear();
}

/**
 * Précharge le PDF d'une édition dans le Cache API (hover kiosque / dashboard).
 */
export function prefetchEditionPdf(editionId: string): void {
  if (typeof window === "undefined" || !editionId || !("caches" in window)) return;
  const url = editionPdfUrl(editionId);
  void startInflight(url, (signal) => putPdfInCache(url, { signal }));
}

/**
 * Met en cache le PDF après ouverture (lecture en flux) — n'altère pas l'URL affichée.
 */
export function warmEditionPdfCache(
  editionId: string,
  onProgress?: (pct: number) => void
): void {
  if (typeof window === "undefined" || !editionId || !("caches" in window)) return;
  const url = editionPdfUrl(editionId);
  const key = `warm:${url}`;
  void startInflight(key, (signal) =>
    putPdfInCache(url, { onProgress, signal })
  );
}
