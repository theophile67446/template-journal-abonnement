"use client";

import Link from "next/link";
import SponsoredBadge from "@/components/SponsoredBadge";
import { shouldShowSponsoredBadge } from "@/lib/sponsored-display";
import { Crown, Lock, Share2, Star } from "lucide-react";
import { ShareButtons } from "@/components/ShareButtons";
import { useState } from "react";
import SafeImage from "@/components/SafeImage";

/**
 * CHARTE GRAPHIQUE - Composant Article Card
 * - Liser� couleur rubrique � gauche
 * - Typographie: Titre en font-serif (Merriweather), meta en Inter
 * - Hover: titre change de couleur vers la couleur rubrique
 * - Image optionnelle avec zoom au hover
 * - Badge PREMIUM dor� pour les articles r�serv�s aux abonn�s
 * - Indicateur de contenu verrouill�
 * - Boutons de partage compact au hover
 */

interface ArticleCardProps {
  article: {
    id: number;
    slug?: string;
    rubric: string;
    rubricColor: string;
    title: string;
    excerpt?: string;
    image?: string;
    author: string;
    date: string;
    readTime: string;
    isPremium?: boolean;
    isBreaking?: boolean;
    isFeatured?: boolean;
    isSponsored?: boolean;
    sponsoredBadgeActive?: boolean;
  };
  variant?: "default" | "horizontal" | "compact";
}

export default function ArticleCard({ article, variant = "default" }: ArticleCardProps) {
  const [showShare, setShowShare] = useState(false);

  if (variant === "horizontal") {
    return (
      <div className="group flex gap-4 py-4 border-b border-gray-100 last:border-0 relative">
        <Link href={article.slug ? `/article/${article.slug}` : "#"} className="flex gap-4 flex-1 min-w-0">
          {article.image && (
            <div className="flex-shrink-0 w-28 h-20 overflow-hidden rounded bg-gray-100 relative">
              <SafeImage src={article.image} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
              {article.isPremium && (
                <div className="absolute top-1 right-1 w-5 h-5 bg-[#E8C21A] rounded flex items-center justify-center shadow-sm">
                  <Lock className="w-2.5 h-2.5 text-white" />
                </div>
              )}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-0.5">
              <span className="text-[10px] font-bold tracking-wider" style={{ color: article.rubricColor }}>{article.rubric}</span>
              {article.isPremium && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-[#E8C21A]/15 text-[#B8960A] text-[8px] font-bold tracking-wider rounded">
                  <Crown className="w-2.5 h-2.5" /> PREMIUM
                </span>
              )}
              {article.isBreaking && (
                <span className="inline-flex items-center gap-0.5 text-[8px] font-bold text-[#F21F26] bg-[#F21F26]/10 px-1.5 py-0.5 rounded">⚡ BREAKING</span>
              )}
              {article.isFeatured && (
                <span className="inline-flex items-center gap-0.5 bg-amber-400 text-amber-900 text-[8px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider">
                  <Star className="w-2.5 h-2.5 fill-current" /> À la une
                </span>
              )}
              {shouldShowSponsoredBadge(article) && (
                <SponsoredBadge {...article} />
              )}
            </div>
            <h3 className="text-sm font-bold text-[#1D2939] leading-snug mt-1 line-clamp-2 group-hover:text-[#0A8A43] transition-colors">
              {article.title}
            </h3>
            <div className="text-xs text-[#667085] mt-1.5">{article.author} � {article.date}</div>
          </div>
        </Link>
        {/* Share button on hover */}
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setShowShare(!showShare);
          }}
          className="absolute top-4 right-0 w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-[#0A8A43] hover:text-white text-[#667085]"
          title="Partager"
        >
          <Share2 className="w-3.5 h-3.5" />
        </button>
        {showShare && (
          <div className="absolute top-12 right-0 z-30 bg-white shadow-lg rounded-lg p-3 border border-gray-200">
            <ShareButtons title={article.title} url="/article" variant="compact" />
          </div>
        )}
      </div>
    );
  }

  if (variant === "compact") {
    return (
      <Link href={article.slug ? `/article/${article.slug}` : "#"} className="group block py-3 border-b border-gray-100 last:border-0">
        <div className="flex items-center gap-2 mb-0.5">
          <span className="text-[10px] font-bold tracking-wider" style={{ color: article.rubricColor }}>{article.rubric}</span>
          {article.isPremium && (
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-[#E8C21A]/15 text-[#B8960A] text-[8px] font-bold tracking-wider rounded">
              <Crown className="w-2.5 h-2.5" /> PREMIUM
            </span>
          )}
          {article.isFeatured && (
            <span className="inline-flex items-center gap-0.5 bg-amber-400 text-amber-900 text-[8px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider">
              <Star className="w-2.5 h-2.5 fill-current" /> À la une
            </span>
          )}
          {shouldShowSponsoredBadge(article) && (
            <SponsoredBadge {...article} />
          )}
        </div>
        <h3 className="text-sm font-bold text-[#1D2939] leading-snug mt-1 line-clamp-2 group-hover:text-[#0A8A43] transition-colors">
          {article.title}
        </h3>
        <div className="text-xs text-[#667085] mt-1">{article.date} � {article.readTime}</div>
      </Link>
    );
  }

  // --- VARIANTE DEFAULT ---
  return (
    <div className="group block h-full relative" onMouseLeave={() => setShowShare(false)}>
      <Link href={article.slug ? `/article/${article.slug}` : "#"} className="block h-full">
        <article className="h-full flex flex-col">
          {article.image && (
            <div className="relative overflow-hidden rounded-lg bg-gray-100 aspect-video mb-4">
              <img
                src={article.image}
                alt=""
                className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
              />
              <div className="absolute top-3 left-3 flex items-center gap-1.5">
                <span
                  className="inline-block px-2.5 py-0.5 text-white text-[10px] font-bold tracking-wider rounded"
                  style={{ backgroundColor: article.rubricColor }}
                >
                  {article.rubric}
                </span>
                {article.isPremium && (
                  <span className="inline-flex items-center gap-0.5 px-2 py-0.5 bg-[#E8C21A] text-white text-[10px] font-bold tracking-wider rounded shadow-sm">
                    <Crown className="w-3 h-3" /> PREMIUM
                  </span>
                )}
                {article.isFeatured && (
                  <span className="inline-flex items-center gap-0.5 bg-amber-400 text-amber-900 text-[10px] font-black px-2 py-0.5 rounded-md uppercase tracking-wider shadow-sm">
                    <Star className="w-3 h-3 fill-current" /> À la une
                  </span>
                )}
                {shouldShowSponsoredBadge(article) && (
                  <SponsoredBadge {...article} />
                )}
              </div>
              {/* Lock overlay for premium */}
              {article.isPremium && (
                <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-black/20 to-transparent flex items-end justify-end px-3 pb-1.5">
                  <Lock className="w-3 h-3 text-white/80" />
                </div>
              )}
            </div>
          )}

          {!article.image && (
            <div className="flex items-center gap-2 mb-2">
              <span
                className="text-[10px] font-bold tracking-wider"
                style={{ color: article.rubricColor }}
              >
                {article.rubric}
              </span>
              {article.isPremium && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-[#E8C21A]/15 text-[#B8960A] text-[8px] font-bold tracking-wider rounded">
                  <Crown className="w-2.5 h-2.5" /> PREMIUM
                </span>
              )}
              {article.isFeatured && (
                <span className="inline-flex items-center gap-0.5 bg-amber-400 text-amber-900 text-[8px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider">
                  <Star className="w-2.5 h-2.5 fill-current" /> À la une
                </span>
              )}
              {shouldShowSponsoredBadge(article) && (
                <SponsoredBadge {...article} />
              )}
            </div>
          )}

          <h3 className="text-[15px] font-bold text-[#1D2939] leading-snug mb-2 line-clamp-3 group-hover:text-[#0A8A43] transition-colors font-serif flex-1">
            {article.title}
          </h3>

          {article.excerpt && (
            <p className="text-sm text-[#475467] mb-3 line-clamp-2 leading-relaxed">{article.excerpt}</p>
          )}

          <div className="flex items-center gap-2 text-xs text-[#667085] pt-3 border-t border-gray-100 mt-auto">
            <span>{article.author}</span>
            <span className="opacity-40">�</span>
            <span>{article.date}</span>
            <span className="opacity-40">�</span>
            <span>{article.readTime}</span>
            {article.isPremium && (
              <>
                <span className="opacity-40">�</span>
                <span className="flex items-center gap-0.5 text-[#B8960A] font-bold">
                  <Lock className="w-3 h-3" /> Abonn�s
                </span>
              </>
            )}
          </div>
        </article>
      </Link>

      {/* Share button overlay on hover */}
      <button
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setShowShare(!showShare);
        }}
        className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all hover:bg-[#0A8A43] hover:text-white text-[#667085] shadow-sm z-10"
        title="Partager cet article"
      >
        <Share2 className="w-4 h-4" />
      </button>

      {/* Share dropdown */}
      {showShare && (
        <div
          className="absolute top-12 right-3 z-30 bg-white shadow-xl rounded-lg p-3 border border-gray-200"
          onClick={(e) => e.stopPropagation()}
        >
          <p className="text-[10px] font-bold text-[#667085] uppercase tracking-wider mb-2">Partager</p>
          <ShareButtons title={article.title} url="/article" variant="compact" />
        </div>
      )}
    </div>
  );
}
