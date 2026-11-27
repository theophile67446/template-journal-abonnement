"use client";

import { X, Zap } from "lucide-react";
import type { BreakingLevel } from "@/lib/breaking-news";

export interface TickerDisplayItem {
  label: string;
  href: string;
}

const LEVEL_LABEL: Record<BreakingLevel, string> = {
  urgent: "URGENT",
  major: "ALERTE",
  info: "INFO",
  minor: "FLASH",
};

const LEVEL_ICON: Record<BreakingLevel, React.ReactNode> = {
  urgent: <Zap className="w-3.5 h-3.5 fill-white" />,
  major: <Zap className="w-3.5 h-3.5 fill-white" />,
  info: <Zap className="w-3.5 h-3.5 fill-white" />,
  minor: <Zap className="w-3.5 h-3.5 fill-white" />,
};

interface Props {
  items: TickerDisplayItem[];
  badge: BreakingLevel;
  onDismiss: () => void;
}

/**
 * Bandeau ticker défilant — UI sacrée (PROMPT 6.2).
 * Ne pas remplacer animate-ticker ni la duplication des items.
 */
export default function BreakingTickerBar({ items, badge, onDismiss }: Props) {
  return (
    <div className="bg-[#F21F26] text-white relative overflow-hidden">
      <div className="max-w-[1280px] mx-auto px-4 lg:px-8">
        <div className="flex items-center h-9 gap-3">
          {/* Badge niveau */}
          <div className="flex items-center gap-1.5 flex-shrink-0 pr-3 border-r border-white/30">
            {LEVEL_ICON[badge]}
            <span className="text-[11px] font-black tracking-wider uppercase">
              {LEVEL_LABEL[badge]}
            </span>
          </div>

          {/* Scrolling Text — animate-ticker obligatoire */}
          <div className="flex-1 overflow-hidden relative">
            <div className="animate-ticker whitespace-nowrap flex items-center gap-12">
              {[...items, ...items].map((item, idx) => (
                <a
                  key={idx}
                  href={item.href}
                  className="text-[13px] font-medium hover:underline inline-block"
                >
                  {item.label}
                  <span className="mx-6 opacity-40">•</span>
                </a>
              ))}
            </div>
          </div>

          {/* Close */}
          <button
            type="button"
            onClick={onDismiss}
            className="flex-shrink-0 p-1 hover:bg-white/20 rounded transition-colors ml-2"
            aria-label="Fermer le bandeau breaking news"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
