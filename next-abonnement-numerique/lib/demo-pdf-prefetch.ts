"use client";



import { PDF_CACHE_NAME } from "@/lib/pdf-reader-config";

import { isSameOriginDemoPdfUrl } from "@/lib/demo-pdf-url";

import { prefetchPdfHeadTail } from "@/lib/pdf-range-prefetch";



type InflightEntry = {

  promise: Promise<void>;

  abortController: AbortController;

};



const inflight = new Map<string, InflightEntry>();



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

  const promise = task(abortController.signal)

    .catch((error) => {

      if (!isAbortError(error)) {

        // best-effort

      }

    })

    .finally(() => {

      const current = inflight.get(key);

      if (current?.abortController === abortController) {

        inflight.delete(key);

      }

    });



  inflight.set(key, { promise, abortController });

  return promise;

}



async function putDemoPdfInCache(

  url: string,

  options?: { onProgress?: (pct: number) => void; signal?: AbortSignal }

) {

  const { onProgress, signal } = options ?? {};

  if (!isSameOriginDemoPdfUrl(url)) return;

  if (signal?.aborted) throw new DOMException("Aborted", "AbortError");



  const cache = await caches.open(PDF_CACHE_NAME);

  const req = new Request(url, { method: "GET" });

  const hit = await cache.match(req);

  if (hit?.ok) return;



  const res = await fetch(url, { signal, credentials: "omit" });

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



/** Complète le script inline SSR (hydration). */

export function prefetchDemoPdfHeadTail(streamUrl: string): void {

  if (!isSameOriginDemoPdfUrl(streamUrl)) return;

  void prefetchPdfHeadTail(streamUrl, { credentials: "omit" });

}



export function abortDemoPdfPrefetch(url: string): void {

  if (!url) return;

  for (const key of [url, `warm:${url}`]) {

    const entry = inflight.get(key);

    if (!entry) continue;

    entry.abortController.abort();

    inflight.delete(key);

  }

}



/** Mise en cache différée après ouverture en flux (hors chemin critique TTFPage). */

export function warmDemoPdfCache(

  streamUrl: string,

  onProgress?: (pct: number) => void

): void {

  if (typeof window === "undefined" || !streamUrl || !("caches" in window)) return;

  if (!isSameOriginDemoPdfUrl(streamUrl)) return;

  const key = `warm:${streamUrl}`;

  void startInflight(key, (signal) =>

    putDemoPdfInCache(streamUrl, { onProgress, signal })

  );

}


