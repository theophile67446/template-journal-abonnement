import { useCallback, useRef } from "react";
import { useFocusEffect } from "expo-router";
import { useApp } from "@/contexts/app-context";

/**
 * Triggers a non-blocking background data refresh every time the screen
 * comes into focus. The user sees stale data immediately (from cache/context)
 * while the refresh runs silently in the background. When the fetch succeeds,
 * React re-renders with the fresh data — no loading spinners, no blocking.
 *
 * A minimum interval (default 15s) prevents rapid re-fetches when the user
 * navigates quickly between tabs.
 */
export function useRefreshOnFocus(minIntervalMs = 15_000) {
  const { refreshData } = useApp();
  const lastRefreshRef = useRef(0);

  useFocusEffect(
    useCallback(() => {
      const now = Date.now();
      if (now - lastRefreshRef.current < minIntervalMs) return;
      lastRefreshRef.current = now;

      // Fire-and-forget: never blocks the screen, never shows an error
      refreshData().catch((err: unknown) => {
        console.warn("[REFRESH-ON-FOCUS] Background refresh failed (non-blocking):", err);
      });
    }, [refreshData, minIntervalMs]),
  );
}
