"use client";

/**
 * Popup urgence breaking (CDC §10, M10).
 * Portail plein écran — le ticker reste visible sous le backdrop semi-transparent.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { X, AlertTriangle } from "lucide-react";
import { useBreakingPopup } from "@/lib/hooks";
import {
  BREAKING_NEWS_V2_ENABLED,
  resolveCtaUrl,
  type BreakingNewsItem,
} from "@/lib/breaking-news";

const POPUP_DURATION_MS: Record<string, number | null> = {
  "5": 5000,
  "10": 10000,
  "15": 15000,
  permanent: null,
};

function dismissKey(id: string | number) {
  return `bn-popup-dismiss-${id}`;
}

function isDismissed(id: string | number): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(dismissKey(id)) === "1";
}

function persistDismiss(id: string | number) {
  if (typeof window !== "undefined") {
    localStorage.setItem(dismissKey(id), "1");
  }
}

function popupAutoCloseMs(alert: BreakingNewsItem): number | null {
  const raw = alert.popupDurationSec ?? "10";
  return POPUP_DURATION_MS[raw] ?? POPUP_DURATION_MS["10"];
}

function useFocusTrap(
  containerRef: React.RefObject<HTMLElement | null>,
  active: boolean,
  onEscape: () => void
) {
  useEffect(() => {
    if (!active || !containerRef.current) return;

    const root = containerRef.current;
    const selector =
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
    const nodes = () =>
      Array.from(root.querySelectorAll<HTMLElement>(selector)).filter(
        (el) => !el.hasAttribute("disabled")
      );

    const first = nodes()[0];
    first?.focus();

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onEscape();
        return;
      }
      if (e.key !== "Tab") return;

      const focusable = nodes();
      if (focusable.length === 0) return;

      const firstEl = focusable[0];
      const lastEl = focusable[focusable.length - 1];

      if (e.shiftKey && document.activeElement === firstEl) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault();
        firstEl.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [active, containerRef, onEscape]);
}

export default function BreakingPopup() {
  const { data: alert } = useBreakingPopup();
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => {
    if (alert?.id) persistDismiss(alert.id);
    setVisible(false);
  }, [alert?.id]);

  useFocusTrap(dialogRef, visible, close);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!BREAKING_NEWS_V2_ENABLED || !alert?.id) {
      setVisible(false);
      return;
    }
    const title = (alert.title || alert.text || "").trim();
    if (!title) {
      setVisible(false);
      return;
    }
    setVisible(!isDismissed(alert.id));
  }, [alert?.id, alert?.title, alert?.text, alert?.updatedAt]);

  useEffect(() => {
    if (!visible || !alert) return;

    const ms = popupAutoCloseMs(alert);
    if (ms === null) return;

    const timer = window.setTimeout(close, ms);
    return () => window.clearTimeout(timer);
  }, [visible, alert, close]);

  if (!mounted || !visible || !alert) return null;

  const title = (alert.title || alert.text || "").trim();
  const body = (alert.summary || alert.subtitle || "").trim();
  const href = resolveCtaUrl(alert) || alert.url || alert.link || "/article";

  return createPortal(
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center p-4 pointer-events-none"
      role="presentation"
    >
      {/* Backdrop léger — ticker/header restent perceptibles en haut */}
      <div
        className="absolute inset-0 bg-black/40 pointer-events-auto"
        aria-hidden
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="breaking-popup-title"
        className="relative z-[111] w-full max-w-md bg-white rounded-xl shadow-2xl border-2 border-[#F21F26] pointer-events-auto overflow-hidden"
      >
        <div className="bg-[#F21F26] px-5 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-white">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <span className="text-sm font-black tracking-wide uppercase">
              Urgence
            </span>
          </div>
          <button
            type="button"
            onClick={close}
            className="p-1 rounded hover:bg-white/20 text-white transition-colors"
            aria-label="Fermer la popup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-5 space-y-3">
          <h2
            id="breaking-popup-title"
            className="text-lg font-bold text-[#1D2939] leading-snug font-serif"
          >
            {title}
          </h2>
          {body && (
            <p className="text-sm text-[#667085] leading-relaxed">{body}</p>
          )}
        </div>

        <div className="px-5 pb-5 flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
          <button
            type="button"
            onClick={close}
            className="px-4 py-2.5 text-sm font-medium text-[#667085] border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Fermer
          </button>
          <Link
            href={href}
            onClick={close}
            className="px-4 py-2.5 text-sm font-bold text-center bg-[#F21F26] hover:bg-[#d91a20] text-white rounded-lg transition-colors"
          >
            Lire
          </Link>
        </div>
      </div>
    </div>,
    document.body
  );
}
