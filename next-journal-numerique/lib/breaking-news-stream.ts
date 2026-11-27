"use client";

/**
 * SSE breaking news — refetch ticker (PROMPT 9.1, CDC §M14)
 * Fallback polling 60s si SSE indisponible ou erreur connexion.
 */

import { useEffect } from "react";
import { BREAKING_WEBSOCKET_ENABLED } from "./breaking-news";

const POLL_MS = 60_000;
const STREAM_PATH = "/api/breaking-news/stream";

const BREAKING_EVENTS = [
  "BREAKING_CREATED",
  "BREAKING_UPDATED",
  "BREAKING_EXPIRED",
] as const;

type RefreshListener = () => void;

const refreshListeners = new Set<RefreshListener>();

export function subscribeBreakingRefresh(listener: RefreshListener): () => void {
  refreshListeners.add(listener);
  return () => refreshListeners.delete(listener);
}

function notifyBreakingRefresh() {
  for (const listener of refreshListeners) {
    try {
      listener();
    } catch {
      /* ignore */
    }
  }
}

/**
 * Ouvre le canal SSE (si flag ON) et déclenche le refetch ticker sur événement.
 * À appeler une fois via `useBreakingNews()` — ne pas dupliquer dans plusieurs composants.
 */
export function useBreakingNewsStream() {
  useEffect(() => {
    if (!BREAKING_WEBSOCKET_ENABLED) return;

    let es: EventSource | null = null;
    let pollId: ReturnType<typeof setInterval> | null = null;
    let closed = false;

    const startPolling = () => {
      if (pollId || closed) return;
      pollId = setInterval(notifyBreakingRefresh, POLL_MS);
    };

    const stopPolling = () => {
      if (pollId) {
        clearInterval(pollId);
        pollId = null;
      }
    };

    const onStreamEvent = () => {
      stopPolling();
      notifyBreakingRefresh();
    };

    try {
      es = new EventSource(STREAM_PATH);

      for (const name of BREAKING_EVENTS) {
        es.addEventListener(name, onStreamEvent);
      }

      es.onopen = () => stopPolling();

      es.onerror = () => {
        es?.close();
        es = null;
        startPolling();
      };
    } catch {
      startPolling();
    }

    return () => {
      closed = true;
      es?.close();
      stopPolling();
    };
  }, []);
}
