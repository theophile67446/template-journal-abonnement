"use client";

/**
 * Hero breaking homepage (CDC §9, M9) — priorité critique + mode `hero`.
 * Remplace temporairement le hero éditorial dans la même zone layout (Z3).
 */

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { BreakingNewsItem } from "@/lib/breaking-news";
import { resolveCtaUrl } from "@/lib/breaking-news";

const DEFAULT_HERO_IMG =
  "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/hero-politique-3dmpbJ6hUFSJYkDX7V5qA5.webp";

interface Props {
  alert: BreakingNewsItem;
}

export default function BreakingHero({ alert }: Props) {
  const title = (alert.title || alert.text || "").trim();
  const subtitle = (alert.subtitle || alert.summary || "").trim();
  const href = resolveCtaUrl(alert) || alert.url || alert.link || "/article";
  const image = alert.imageUrl || DEFAULT_HERO_IMG;

  return (
    <div className="group block ring-2 ring-[#F21F26] ring-offset-2 ring-offset-white rounded-lg overflow-hidden">
      <div className="relative overflow-hidden rounded-lg bg-[#1a0506] aspect-[16/9]">
        <img
          src={image}
          alt=""
          className="w-full h-full object-cover opacity-60 group-hover:scale-[1.02] transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#F21F26]/90 via-[#F21F26]/40 to-black/30" />

        <div className="absolute top-4 left-4 right-4 flex items-start justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F21F26] text-white text-[11px] font-black tracking-wider rounded shadow-lg animate-pulse">
            🔴 BREAKING NEWS
          </span>
        </div>

        <div className="absolute bottom-0 left-0 right-0 p-6 lg:p-8">
          <h2 className="text-xl sm:text-3xl lg:text-4xl font-bold text-white leading-tight mb-2 sm:mb-3 font-serif">
            {title}
          </h2>
          {subtitle && (
            <p className="text-white/90 text-sm sm:text-base max-w-2xl leading-relaxed hidden sm:block mb-4">
              {subtitle}
            </p>
          )}
          <Link
            href={href}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white text-[#F21F26] text-sm font-bold rounded-lg hover:bg-white/90 transition-colors shadow-md"
          >
            Lire l&apos;article
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
