"use client";

/**
 * CT-DOC-SPONSOR-001 — Tracking analytics articles sponsorisés (§M4)
 *
 * Client Component monté uniquement si :
 *   - La campagne est active (status === "active" ou "boost_ended")
 *   - SPONSORED_ARTICLES_ENABLED est true (vérifié côté parent Server Component)
 *
 * Événements envoyés :
 *   page_view       — au montage (1× par session via sessionStorage)
 *   read_progress   — aux seuils 25 / 50 / 75 % de scroll (1× chacun)
 *   read_complete   — à ≥ 90 % de scroll OU après 3 min de lecture
 *   outbound_click  — clic sur lien externe dans l'article
 */

import { useEffect, useRef } from "react";
import {
  trackEvent,
  getSponsoredSessionId,
} from "@/lib/sponsoredTracking";

interface Props {
  campaignId: string;
  articleContainerSelector?: string; // sélecteur CSS du conteneur article (défaut : "article, main")
}

const PROGRESS_THRESHOLDS = [25, 50, 75];
const READ_COMPLETE_THRESHOLD = 90; // % scroll
const READ_COMPLETE_DWELL_MS = 3 * 60 * 1000; // 3 min

export default function SponsoredArticleTracker({
  campaignId,
  articleContainerSelector = "article, main",
}: Props) {
  const firedThresholds = useRef<Set<number>>(new Set());
  const readCompleteFired = useRef(false);
  const mountTimeRef = useRef<number>(Date.now());
  const dwellTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // -------------------------------------------------------------------------
  // page_view — 1× par session
  // -------------------------------------------------------------------------
  useEffect(() => {
    if (!campaignId) return;

    const sessionId = getSponsoredSessionId();
    const pvKey = `ct_pv_${campaignId}_${sessionId}`;

    if (!sessionStorage.getItem(pvKey)) {
      sessionStorage.setItem(pvKey, "1");
      trackEvent(campaignId, "page_view", {
        referrer: document.referrer || undefined,
      });
    }
  }, [campaignId]);

  // -------------------------------------------------------------------------
  // read_complete après dwell
  // -------------------------------------------------------------------------
  useEffect(() => {
    if (!campaignId) return;

    dwellTimerRef.current = setTimeout(() => {
      if (!readCompleteFired.current) {
        readCompleteFired.current = true;
        trackEvent(campaignId, "read_complete", {
          dwellSeconds: Math.round(
            (Date.now() - mountTimeRef.current) / 1000
          ),
        });
      }
    }, READ_COMPLETE_DWELL_MS);

    return () => {
      if (dwellTimerRef.current) clearTimeout(dwellTimerRef.current);
    };
  }, [campaignId]);

  // -------------------------------------------------------------------------
  // read_progress + read_complete via scroll
  // -------------------------------------------------------------------------
  useEffect(() => {
    if (!campaignId) return;

    function getScrollPct(): number {
      const el =
        document.querySelector<HTMLElement>(articleContainerSelector) ??
        document.documentElement;
      const rect = el.getBoundingClientRect();
      const elHeight = rect.height || el.scrollHeight;
      const scrolled = window.scrollY + window.innerHeight - (window.scrollY + rect.top);
      return Math.min(100, Math.max(0, (scrolled / elHeight) * 100));
    }

    function onScroll() {
      const pct = getScrollPct();

      // Seuils progress
      for (const threshold of PROGRESS_THRESHOLDS) {
        if (pct >= threshold && !firedThresholds.current.has(threshold)) {
          firedThresholds.current.add(threshold);
          trackEvent(campaignId, "read_progress", { progressPct: threshold });
        }
      }

      // read_complete via scroll
      if (pct >= READ_COMPLETE_THRESHOLD && !readCompleteFired.current) {
        readCompleteFired.current = true;
        if (dwellTimerRef.current) clearTimeout(dwellTimerRef.current);
        trackEvent(campaignId, "read_complete", {
          dwellSeconds: Math.round(
            (Date.now() - mountTimeRef.current) / 1000
          ),
          progressPct: READ_COMPLETE_THRESHOLD,
        });
      }
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [campaignId, articleContainerSelector]);

  // -------------------------------------------------------------------------
  // outbound_click — délégation sur le conteneur article
  // -------------------------------------------------------------------------
  useEffect(() => {
    if (!campaignId) return;

    function onClickCapture(e: MouseEvent) {
      const target = (e.target as HTMLElement).closest("a");
      if (!target) return;

      const href = target.getAttribute("href") ?? "";
      const isExternal =
        href.startsWith("http") &&
        !href.includes(window.location.hostname);

      if (isExternal) {
        trackEvent(campaignId, "outbound_click", { url: href });
      }
    }

    const container =
      document.querySelector<HTMLElement>(articleContainerSelector) ??
      document.documentElement;

    container.addEventListener("click", onClickCapture, { capture: true });
    return () =>
      container.removeEventListener("click", onClickCapture, {
        capture: true,
      });
  }, [campaignId, articleContainerSelector]);

  // Ce composant ne rend rien — tracking pur
  return null;
}
