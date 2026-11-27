"use client";

/**
 * Bandeau fixe breaking (CDC §8.3, M8) — **en plus** du ticker défilant.
 *
 * Placement : **sous** `<BreakingNews />` (ticker reste le premier canal visuel
 * sous le header ; le bandeau affiche une seule alerte prioritaire en complément).
 *
 * Actif si `NEXT_PUBLIC_BREAKING_NEWS_V2_ENABLED=true` et alerte avec mode `banner`.
 */

import { useEffect, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { useBreakingBanner } from "@/lib/hooks";
import {
  BREAKING_NEWS_V2_ENABLED,
  resolveCtaUrl,
} from "@/lib/breaking-news";

function dismissKey(id: string | number) {
  return `bn-banner-dismiss-${id}`;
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

export default function BreakingBanner() {
  const { data: alert } = useBreakingBanner();
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (!alert?.id) return;
    setVisible(!isDismissed(alert.id));
  }, [alert?.id]);

  if (!BREAKING_NEWS_V2_ENABLED || !alert || !visible) return null;

  const title = (alert.title || alert.text || "").trim();
  if (!title) return null;

  const href = resolveCtaUrl(alert) || alert.url || alert.link || "/article";

  function handleDismiss() {
    persistDismiss(alert!.id);
    setVisible(false);
  }

  return (
    <div
      className="bg-[#101820] text-white border-b-2 border-[#F21F26]"
      role="region"
      aria-label="Alerte breaking news"
    >
      <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-2.5 flex items-center gap-3">
        <span className="shrink-0 text-[10px] font-black tracking-wider uppercase text-[#F21F26] bg-[#F21F26]/10 px-2 py-0.5 rounded">
          Alerte
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-[13px] font-semibold leading-snug truncate">{title}</p>
          {alert.subtitle && (
            <p className="text-[11px] text-gray-400 truncate hidden sm:block">
              {alert.subtitle}
            </p>
          )}
        </div>
        <Link
          href={href}
          className="shrink-0 text-[12px] font-semibold px-3 py-1.5 rounded-md bg-[#F21F26] hover:bg-[#d91a20] text-white transition-colors"
        >
          Lire
        </Link>
        <button
          type="button"
          onClick={handleDismiss}
          className="shrink-0 p-1 rounded hover:bg-white/10 transition-colors"
          aria-label="Fermer le bandeau d'alerte"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
