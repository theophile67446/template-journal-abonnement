"use client";

/**
 * CT-DOC-SPONSOR-001 §M9.1 — Badge "Sponsorisé" unifié
 */

import { Target } from "lucide-react";
import { shouldShowSponsoredBadge } from "@/lib/sponsored-display";

interface Props {
  sponsoredBadgeActive?: boolean;
  isSponsored?: boolean;
  advertiserName?: string;
  size?: "sm" | "md";
  className?: string;
}

export default function SponsoredBadge({
  sponsoredBadgeActive,
  isSponsored,
  advertiserName,
  size = "sm",
  className = "",
}: Props) {
  const shouldShow = shouldShowSponsoredBadge({
    sponsoredBadgeActive,
    isSponsored,
  });

  if (!shouldShow) return null;

  const tooltip = advertiserName
    ? `Contenu sponsorisé par ${advertiserName}`
    : "Contenu sponsorisé";

  const sizeClasses =
    size === "md"
      ? "px-3 py-1.5 text-[11px] gap-1.5"
      : "px-2 py-0.5 text-[9px] gap-1";

  return (
    <span
      title={tooltip}
      className={`inline-flex items-center font-black tracking-widest rounded uppercase bg-[#1D2939]/10 text-[#1D2939] border border-[#1D2939]/15 ${sizeClasses} ${className}`}
    >
      <Target className={size === "md" ? "w-3.5 h-3.5" : "w-2.5 h-2.5"} />
      Sponsorisé
    </span>
  );
}
