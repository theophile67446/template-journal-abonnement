"use client";

import Link from "next/link";
import { Crown, Clock, Globe, BarChart3, Zap, Palette, Bookmark, Star } from "lucide-react";
import FavoriteButton from "@/components/FavoriteButton";
import SponsoredBadge from "@/components/SponsoredBadge";
import { shouldShowSponsoredBadge } from "@/lib/sponsored-display";
import type { FavoriteArticle } from "@/hooks/useFavorites";
import SafeImage from "@/components/SafeImage";

/** Helper: Convertir un ArticleData en FavoriteArticle */
function toFavoriteArticle(a: ArticleData, rubricTitle: string, rubricColor: string): FavoriteArticle {
  return {
    id: `rubric-${a.id}`,
    slug: a.slug || "",
    title: a.title,
    rubric: rubricTitle,
    rubricColor,
    isPremium: a.premium || false,
    date: a.date,
    author: a.author,
    excerpt: a.excerpt,
    imageUrl: a.image || "",
    savedAt: Date.now(),
  };
}

/**
 * RUBRIC ARTICLE CARDS — Variations de design par rubrique
 * 
 * Composant dédié aux pages de rubriques, avec des designs distincts :
 * - politique/presidentiel : Institutionnel, sobre, bordure gauche, typographie forte
 * - economie : Data-driven, icônes business, badges sous-rubrique, séparateurs
 * - international : Éditorial moderne, image dominante, overlay gradient, tag pays
 * - sports : Dynamique, compact, fond gris, labels vifs jaunes
 * - culture : Visuel & inspiration, image dominante, overlay artistique, coins arrondis
 * - societe/regions : Sobre et humain, accent sur le texte
 * 
 * Toutes les variantes gardent la même grille et tailles.
 */

interface ArticleData {
  id: number;
  slug?: string;
  title: string;
  excerpt: string;
  image?: string;
  author: string;
  date: string;
  readTime: string;
  premium?: boolean;
  isFeatured?: boolean;
  subRubric?: string;
  isSponsored?: boolean;
  sponsoredBadgeActive?: boolean;
}

interface CardProps {
  article: ArticleData;
  rubricSlug: string;
  rubricColor: string;
  rubricTitle: string;
}

// ═══════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════

function getRubricType(slug: string): string {
  const map: Record<string, string> = {
    politique: "politique",
    presidentiel: "politique",
    economie: "economie",
    international: "international",
    sports: "sports",
    culture: "culture",
    societe: "default",
    regions: "default",
  };
  return map[slug] || "default";
}

function RubricSponsoredBadge({ article: a }: { article: ArticleData }) {
  if (!shouldShowSponsoredBadge(a)) return null;
  return <SponsoredBadge {...a} />;
}

function RubricSponsoredImageBadge({ article: a }: { article: ArticleData }) {
  if (!shouldShowSponsoredBadge(a)) return null;
  return (
    <div className="absolute top-2 right-2 z-10">
      <SponsoredBadge {...a} />
    </div>
  );
}

function RubricFeaturedBadge({ article: a }: { article: ArticleData }) {
  if (!a.isFeatured) return null;
  return (
    <span className="inline-flex items-center gap-0.5 bg-amber-400 text-amber-900 text-[8px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider">
      <Star className="w-2.5 h-2.5 fill-current" /> À la une
    </span>
  );
}

function RubricFeaturedImageBadge({ article: a }: { article: ArticleData }) {
  if (!a.isFeatured) return null;
  return (
    <span className="absolute top-3 left-3 z-10 inline-flex items-center gap-0.5 bg-amber-400 text-amber-900 text-[9px] font-black px-2 py-1 rounded-md uppercase tracking-wider shadow-sm">
      <Star className="w-2.5 h-2.5 fill-current" /> À la une
    </span>
  );
}

// ═══════════════════════════════════════
// FEATURED CARDS (article principal)
// ═══════════════════════════════════════

function FeaturedPolitique({ article: a, rubricColor, rubricTitle }: CardProps) {
  return (
    <Link href={a.slug ? `/article/${a.slug}` : "#"} className="group block mb-8">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {a.image && (
          <div className="overflow-hidden rounded-lg bg-gray-100 aspect-[4/3] relative">
            <SafeImage src={a.image} alt="" className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500" />
            {a.premium && (
              <span className="absolute top-3 left-3 flex items-center gap-1 px-2 py-0.5 bg-[#E8C21A] text-[#1D2939] text-[9px] font-bold rounded">
                <Crown className="w-2.5 h-2.5" /> PREMIUM
              </span>
            )}
            <RubricFeaturedImageBadge article={a} />
            <RubricSponsoredImageBadge article={a} />
          </div>
        )}
        <div className="flex flex-col justify-center">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[11px] font-bold tracking-wider" style={{ color: rubricColor }}>{rubricTitle.toUpperCase()}</span>
            {a.subRubric && <span className="text-[10px] text-[#667085]">/ {a.subRubric}</span>}
            <RubricFeaturedBadge article={a} />
            <RubricSponsoredBadge article={a} />
          </div>
          <div className="border-l-[3px] pl-4" style={{ borderColor: rubricColor }}>
            <h2 
              className="text-xl sm:text-2xl font-black text-[#1D2939] leading-snug mb-3 transition-colors" 
              style={{ 
                fontFamily: "'Merriweather', serif",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = rubricColor)}
              onMouseLeave={(e) => (e.currentTarget.style.color = "#1D2939")}
            >
              {a.title}
            </h2>
          </div>
          <p className="text-sm text-[#475467] leading-relaxed mb-3">{a.excerpt}</p>
          <div className="flex items-center gap-3 text-xs text-[#667085]">
            <span className="font-medium">{a.author}</span>
            <span>•</span>
            <span>{a.date}</span>
            <span>•</span>
            <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{a.readTime}</span>
            <FavoriteButton article={toFavoriteArticle(a, rubricTitle, rubricColor)} variant="badge" size="sm" className="ml-auto" />
          </div>
        </div>
      </div>
    </Link>
  );
}

function FeaturedInternational({ article: a, rubricColor, rubricTitle }: CardProps) {
  return (
    <Link href={a.slug ? `/article/${a.slug}` : "#"} className="group block mb-8">
      <div className="relative rounded-xl overflow-hidden aspect-[16/8] bg-gray-100">
        {a.image && (
          <SafeImage src={a.image} alt="" className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
        {a.premium && (
          <span className="absolute top-4 left-4 flex items-center gap-1 px-2.5 py-1 bg-[#E8C21A] text-[#1D2939] text-[9px] font-bold rounded-full">
            <Crown className="w-2.5 h-2.5" /> PREMIUM
          </span>
        )}
        <RubricSponsoredImageBadge article={a} />
        {a.subRubric && (
          <span className="absolute top-4 right-4 flex items-center gap-1 px-2.5 py-1 bg-white/20 backdrop-blur-sm text-white text-[10px] font-bold rounded-full">
            <Globe className="w-3 h-3" /> {a.subRubric}
          </span>
        )}
        <div className="absolute bottom-0 left-0 right-0 p-6">
          <span className="text-[11px] font-bold tracking-wider text-white/80 mb-2 block">{rubricTitle.toUpperCase()}</span>
          <h2 className="text-xl sm:text-2xl font-black text-white leading-snug mb-2" style={{ fontFamily: "'Merriweather', serif" }}>
            {a.title}
          </h2>
          <p className="text-sm text-white/70 leading-relaxed mb-3 line-clamp-2">{a.excerpt}</p>
          <div className="flex items-center gap-3 text-xs text-white/60">
            <span>{a.author} • {a.date} • {a.readTime}</span>
            <FavoriteButton article={toFavoriteArticle(a, rubricTitle, rubricColor)} variant="overlay" size="sm" className="ml-auto" />
          </div>
        </div>
      </div>
    </Link>
  );
}

function FeaturedEconomie({ article: a, rubricColor, rubricTitle }: CardProps) {
  return (
    <Link href={`/article/${a.slug || "free-economy"}`} className="group block mb-8">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {a.image && (
          <div className="overflow-hidden rounded-lg bg-gray-100 aspect-[4/3] relative">
            <SafeImage src={a.image} alt="" className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500" />
            {a.premium && (
              <span className="absolute top-3 left-3 flex items-center gap-1 px-2 py-0.5 bg-[#E8C21A] text-[#1D2939] text-[9px] font-bold rounded">
                <Crown className="w-2.5 h-2.5" /> PREMIUM
              </span>
            )}
            <RubricFeaturedImageBadge article={a} />
            <RubricSponsoredImageBadge article={a} />
          </div>
        )}
        <div className="flex flex-col justify-center">
          <div className="flex items-center gap-2 mb-2">
            <BarChart3 className="w-3.5 h-3.5" style={{ color: rubricColor }} />
            <span className="text-[11px] font-bold tracking-wider" style={{ color: rubricColor }}>{rubricTitle.toUpperCase()}</span>
            {a.subRubric && (
              <span className="px-2 py-0.5 rounded text-[9px] font-bold" style={{ backgroundColor: `${rubricColor}15`, color: rubricColor }}>
                {a.subRubric}
              </span>
            )}
            <RubricFeaturedBadge article={a} />
            <RubricSponsoredBadge article={a} />
          </div>
          <h2 
            className="text-xl sm:text-2xl font-bold text-[#1D2939] leading-snug mb-3 transition-colors"
            onMouseEnter={(e) => (e.currentTarget.style.color = rubricColor)}
            onMouseLeave={(e) => (e.currentTarget.style.color = "#1D2939")}
          >
            {a.title}
          </h2>
          <p className="text-sm text-[#475467] leading-relaxed mb-3">{a.excerpt}</p>
          <div className="flex items-center gap-4 pt-3 border-t border-gray-100 text-xs text-[#667085]">
            <span>{a.author}</span>
            <span>{a.date}</span>
            <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{a.readTime}</span>
            <FavoriteButton article={toFavoriteArticle(a, rubricTitle, rubricColor)} variant="badge" size="sm" className="ml-auto" />
          </div>
        </div>
      </div>
    </Link>
  );
}

function FeaturedSports({ article: a, rubricColor, rubricTitle }: CardProps) {
  return (
    <Link href={a.slug ? `/article/${a.slug}` : "#"} className="group block mb-8">
      <div className="relative rounded-xl overflow-hidden bg-gray-100">
        <div className="grid grid-cols-1 sm:grid-cols-5">
          {a.image && (
            <div className="sm:col-span-3 aspect-[4/3] sm:aspect-auto overflow-hidden relative">
              <SafeImage src={a.image} alt="" className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500" />
              {a.premium && (
                <span className="absolute top-3 left-3 flex items-center gap-1 px-2 py-0.5 bg-[#E8C21A] text-[#1D2939] text-[9px] font-bold rounded">
                  <Crown className="w-2.5 h-2.5" /> PREMIUM
                </span>
              )}
              <RubricFeaturedImageBadge article={a} />
            <RubricSponsoredImageBadge article={a} />
            </div>
          )}
          <div className="sm:col-span-2 p-5 flex flex-col justify-center bg-[#1D2939]">
            <div className="flex items-center gap-2 mb-3">
              <Zap className="w-3.5 h-3.5 text-[#E8C21A]" />
              <span className="text-[11px] font-bold tracking-wider text-[#E8C21A]">{rubricTitle.toUpperCase()}</span>
              {a.subRubric && <span className="text-[10px] text-gray-400">/ {a.subRubric}</span>}
              <RubricFeaturedBadge article={a} />
            <RubricSponsoredBadge article={a} />
            </div>
            <h2 className="text-lg sm:text-xl font-black text-white leading-snug mb-3 group-hover:text-[#E8C21A] transition-colors">
              {a.title}
            </h2>
            <p className="text-sm text-gray-300 leading-relaxed mb-3 line-clamp-3">{a.excerpt}</p>
            <div className="flex items-center gap-3 text-xs text-gray-400">
              <span>{a.author} • {a.date} • {a.readTime}</span>
              <FavoriteButton article={toFavoriteArticle(a, rubricTitle, rubricColor)} variant="overlay" size="sm" className="ml-auto" />
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}

function FeaturedCulture({ article: a, rubricColor, rubricTitle }: CardProps) {
  return (
    <Link href={a.slug ? `/article/${a.slug}` : "#"} className="group block mb-8">
      <div className="relative rounded-2xl overflow-hidden aspect-[16/9] bg-gray-100">
        {a.image && (
          <SafeImage src={a.image} alt="" className="w-full h-full object-cover group-hover:scale-[1.05] transition-transform duration-700" />
        )}
        <div className="absolute inset-0" style={{ background: `linear-gradient(135deg, ${rubricColor}CC 0%, transparent 60%)` }} />
        {a.premium && (
          <span className="absolute top-4 right-4 flex items-center gap-1 px-2.5 py-1 bg-[#E8C21A] text-[#1D2939] text-[9px] font-bold rounded-full">
            <Crown className="w-2.5 h-2.5" /> PREMIUM
          </span>
        )}
        <RubricSponsoredImageBadge article={a} />
        <div className="absolute bottom-0 left-0 p-6 max-w-lg">
          <div className="flex items-center gap-2 mb-2">
            <Palette className="w-3.5 h-3.5 text-white/80" />
            <span className="text-[11px] font-bold tracking-wider text-white/80">{rubricTitle.toUpperCase()}</span>
            {a.subRubric && <span className="text-[10px] text-white/60">/ {a.subRubric}</span>}
            <RubricFeaturedBadge article={a} />
            <RubricSponsoredBadge article={a} />
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white leading-snug mb-2" style={{ fontFamily: "'Merriweather', serif" }}>
            {a.title}
          </h2>
          <div className="flex items-center gap-3 text-xs text-white/60">
            <span>{a.author} • {a.date}</span>
            <FavoriteButton article={toFavoriteArticle(a, rubricTitle, rubricColor)} variant="overlay" size="sm" className="ml-auto" />
          </div>
        </div>
      </div>
    </Link>
  );
}

function FeaturedDefault({ article: a, rubricColor, rubricTitle }: CardProps) {
  return (
    <Link href={`/article/${a.slug || "free-economy"}`} className="group block mb-8">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {a.image && (
          <div className="overflow-hidden rounded-lg bg-gray-100 aspect-[4/3] relative">
            <SafeImage src={a.image} alt="" className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500" />
            {a.premium && (
              <span className="absolute top-3 left-3 flex items-center gap-1 px-2 py-0.5 bg-[#E8C21A] text-[#1D2939] text-[9px] font-bold rounded">
                <Crown className="w-2.5 h-2.5" /> PREMIUM
              </span>
            )}
            <RubricFeaturedImageBadge article={a} />
            <RubricSponsoredImageBadge article={a} />
          </div>
        )}
        <div className="flex flex-col justify-center">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[11px] font-bold tracking-wider" style={{ color: rubricColor }}>{rubricTitle.toUpperCase()}</span>
            {a.subRubric && <span className="text-[10px] text-[#667085]">/ {a.subRubric}</span>}
            <RubricFeaturedBadge article={a} />
            <RubricSponsoredBadge article={a} />
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-[#1D2939] leading-snug mb-3 group-hover:text-[#066833] transition-colors" style={{ fontFamily: "'Merriweather', serif" }}>
            {a.title}
          </h2>
          <p className="text-sm text-[#475467] leading-relaxed mb-3">{a.excerpt}</p>
          <div className="flex items-center gap-3 text-xs text-[#667085]">
            <span>{a.author} • {a.date} • {a.readTime}</span>
            <FavoriteButton article={toFavoriteArticle(a, rubricTitle, rubricColor)} variant="badge" size="sm" className="ml-auto" />
          </div>
        </div>
      </div>
    </Link>
  );
}

// ═══════════════════════════════════════
// GRID CARDS (articles secondaires)
// ═══════════════════════════════════════

function GridPolitique({ article: a, rubricColor, rubricTitle }: CardProps) {
  return (
    <Link href={a.slug ? `/article/${a.slug}` : "#"} className="group block">
      {a.image && (
        <div className="overflow-hidden rounded-lg bg-gray-100 aspect-video mb-3 relative">
          <SafeImage src={a.image} alt="" className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500" />
          {a.premium && (
            <span className="absolute top-2 left-2 flex items-center gap-0.5 px-1.5 py-0.5 bg-[#E8C21A] text-[#1D2939] text-[8px] font-bold rounded">
              <Crown className="w-2 h-2" /> PREMIUM
            </span>
          )}
          <RubricSponsoredImageBadge article={a} />
        </div>
      )}
      <div className="border-l-2 pl-3" style={{ borderColor: rubricColor }}>
        <div className="flex items-center gap-2 mb-1">
          <span className="text-[10px] font-bold tracking-wider" style={{ color: rubricColor }}>{rubricTitle.toUpperCase()}</span>
          {a.subRubric && <span className="text-[9px] text-[#667085]">/ {a.subRubric}</span>}
          <RubricSponsoredBadge article={a} />
        </div>
        <h3 
          className="text-[15px] font-black text-[#1D2939] leading-snug mt-1 mb-1.5 transition-colors line-clamp-2" 
          style={{ fontFamily: "'Merriweather', serif" }}
          onMouseEnter={(e) => (e.currentTarget.style.color = rubricColor)}
          onMouseLeave={(e) => (e.currentTarget.style.color = "#1D2939")}
        >
          {a.title}
        </h3>
        <p className="text-sm text-[#475467] line-clamp-2 mb-2">{a.excerpt}</p>
        <div className="flex items-center text-xs text-[#667085]">
          <span>{a.author} • {a.date}</span>
          <FavoriteButton article={toFavoriteArticle(a, rubricTitle, rubricColor)} variant="icon" size="sm" className="ml-auto" />
        </div>
      </div>
    </Link>
  );
}

function GridInternational({ article: a, rubricColor, rubricTitle }: CardProps) {
  return (
    <Link href={a.slug ? `/article/${a.slug}` : "#"} className="group block">
      <div className="overflow-hidden rounded-xl bg-gray-100 aspect-video mb-3 relative">
        {a.image && (
          <SafeImage src={a.image} alt="" className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-600" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        {a.premium && (
          <span className="absolute top-2 left-2 flex items-center gap-0.5 px-1.5 py-0.5 bg-[#E8C21A] text-[#1D2939] text-[8px] font-bold rounded">
            <Crown className="w-2 h-2" /> PREMIUM
          </span>
        )}
        {a.subRubric && (
          <span className="absolute bottom-2 left-2 flex items-center gap-1 px-2 py-0.5 bg-white/20 backdrop-blur-sm text-white text-[9px] font-bold rounded-full">
            <Globe className="w-2.5 h-2.5" /> {a.subRubric}
          </span>
        )}
        <RubricSponsoredImageBadge article={a} />
      </div>
      <div className="flex items-center gap-2 mb-1">
        <span className="text-[10px] font-bold tracking-wider" style={{ color: rubricColor }}>{rubricTitle.toUpperCase()}</span>
        <RubricSponsoredBadge article={a} />
      </div>
      <h3 
        className="text-[15px] font-bold text-[#1D2939] leading-snug mt-1 mb-1.5 transition-colors line-clamp-2"
        onMouseEnter={(e) => (e.currentTarget.style.color = rubricColor)}
        onMouseLeave={(e) => (e.currentTarget.style.color = "#1D2939")}
      >
        {a.title}
      </h3>
      <p className="text-sm text-[#475467] line-clamp-2 mb-2">{a.excerpt}</p>
      <div className="flex items-center text-xs text-[#667085]">
        <span>{a.author} • {a.date}</span>
        <FavoriteButton article={toFavoriteArticle(a, rubricTitle, rubricColor)} variant="icon" size="sm" className="ml-auto" />
      </div>
    </Link>
  );
}

function GridEconomie({ article: a, rubricColor, rubricTitle }: CardProps) {
  return (
    <Link href={`/article/${a.slug || "free-economy"}`} className="group block">
      {a.image && (
        <div className="overflow-hidden rounded-lg bg-gray-100 aspect-video mb-3 relative">
          <SafeImage src={a.image} alt="" className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500" />
          {a.premium && (
            <span className="absolute top-2 left-2 flex items-center gap-0.5 px-1.5 py-0.5 bg-[#E8C21A] text-[#1D2939] text-[8px] font-bold rounded">
              <Crown className="w-2 h-2" /> PREMIUM
            </span>
          )}
          <RubricSponsoredImageBadge article={a} />
        </div>
      )}
      <div className="flex items-center gap-2 mb-1">
        <BarChart3 className="w-3 h-3" style={{ color: rubricColor }} />
        <span className="text-[10px] font-bold tracking-wider" style={{ color: rubricColor }}>{rubricTitle.toUpperCase()}</span>
        {a.subRubric && (
          <span className="px-1.5 py-0.5 rounded text-[8px] font-bold" style={{ backgroundColor: `${rubricColor}15`, color: rubricColor }}>
            {a.subRubric}
          </span>
        )}
        <RubricSponsoredBadge article={a} />
      </div>
      <h3 
        className="text-[15px] font-bold text-[#1D2939] leading-snug mt-1 mb-1.5 transition-colors line-clamp-2"
        onMouseEnter={(e) => (e.currentTarget.style.color = rubricColor)}
        onMouseLeave={(e) => (e.currentTarget.style.color = "#1D2939")}
      >
        {a.title}
      </h3>
      <p className="text-sm text-[#475467] line-clamp-2 mb-2">{a.excerpt}</p>
      <div className="flex items-center gap-3 pt-2 border-t border-gray-100 text-xs text-[#667085]">
        <span>{a.author}</span>
        <span>{a.date}</span>
        <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{a.readTime}</span>
        <FavoriteButton article={toFavoriteArticle(a, rubricTitle, rubricColor)} variant="icon" size="sm" className="ml-auto" />
      </div>
    </Link>
  );
}

function GridSports({ article: a, rubricColor, rubricTitle }: CardProps) {
  return (
    <Link href={a.slug ? `/article/${a.slug}` : "#"} className="group block bg-[#F8F8F5] rounded-xl overflow-hidden hover:shadow-md transition-shadow">
      {a.image && (
        <div className="overflow-hidden bg-gray-100 aspect-video relative">
          <SafeImage src={a.image} alt="" className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-400" />
          {a.premium && (
            <span className="absolute top-2 left-2 flex items-center gap-0.5 px-1.5 py-0.5 bg-[#E8C21A] text-[#1D2939] text-[8px] font-bold rounded">
              <Crown className="w-2 h-2" /> PREMIUM
            </span>
          )}
          <RubricSponsoredImageBadge article={a} />
        </div>
      )}
      <div className="p-3">
        <div className="flex items-center gap-2 mb-1">
          <Zap className="w-3 h-3 text-[#E8C21A]" />
          <span className="text-[10px] font-bold tracking-wider" style={{ color: rubricColor }}>{rubricTitle.toUpperCase()}</span>
          {a.subRubric && (
            <span className="px-1.5 py-0.5 rounded text-[8px] font-bold bg-[#E8C21A]/20 text-[#B8960A]">
              {a.subRubric}
            </span>
          )}
        </div>
        <h3 
          className="text-[14px] font-bold text-[#1D2939] leading-snug mb-1.5 transition-colors line-clamp-2"
          onMouseEnter={(e) => (e.currentTarget.style.color = rubricColor)}
          onMouseLeave={(e) => (e.currentTarget.style.color = "#1D2939")}
        >
          {a.title}
        </h3>
        <div className="flex items-center text-[11px] text-[#667085]">
          <span>{a.author} • {a.date} • {a.readTime}</span>
          <FavoriteButton article={toFavoriteArticle(a, rubricTitle, rubricColor)} variant="icon" size="sm" className="ml-auto" />
        </div>
      </div>
    </Link>
  );
}

function GridCulture({ article: a, rubricColor, rubricTitle }: CardProps) {
  return (
    <Link href={a.slug ? `/article/${a.slug}` : "#"} className="group block">
      <div className="overflow-hidden rounded-2xl bg-gray-100 aspect-[4/5] mb-3 relative">
        {a.image && (
          <SafeImage src={a.image} alt="" className="w-full h-full object-cover group-hover:scale-[1.05] transition-transform duration-700" />
        )}
        <div className="absolute inset-0" style={{ background: `linear-gradient(to top, ${rubricColor}BB 0%, transparent 50%)` }} />
        {a.premium && (
          <span className="absolute top-3 right-3 flex items-center gap-0.5 px-1.5 py-0.5 bg-[#E8C21A] text-[#1D2939] text-[8px] font-bold rounded-full">
            <Crown className="w-2 h-2" /> PREMIUM
          </span>
        )}
        <div className="absolute bottom-0 left-0 right-0 p-4">
          <div className="flex items-center gap-2 mb-1">
            <Palette className="w-3 h-3 text-white/80" />
            <span className="text-[10px] font-bold tracking-wider text-white/80">{rubricTitle.toUpperCase()}</span>
          </div>
          <h3 className="text-[15px] font-bold text-white leading-snug line-clamp-2">
            {a.title}
          </h3>
          <div className="flex items-center text-[11px] text-white/60 mt-1">
            <span>{a.author} • {a.date}</span>
            <FavoriteButton article={toFavoriteArticle(a, rubricTitle, rubricColor)} variant="overlay" size="sm" className="ml-auto" />
          </div>
        </div>
      </div>
    </Link>
  );
}

function GridDefault({ article: a, rubricColor, rubricTitle }: CardProps) {
  return (
    <Link href={`/article/${a.slug || "free-economy"}`} className="group block">
      {a.image && (
        <div className="overflow-hidden rounded-lg bg-gray-100 aspect-video mb-3 relative">
          <SafeImage src={a.image} alt="" className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500" />
          {a.premium && (
            <span className="absolute top-2 left-2 flex items-center gap-0.5 px-1.5 py-0.5 bg-[#E8C21A] text-[#1D2939] text-[8px] font-bold rounded">
              <Crown className="w-2 h-2" /> PREMIUM
            </span>
          )}
          <RubricSponsoredImageBadge article={a} />
        </div>
      )}
      <div className="flex items-center gap-2 mb-1">
        <span className="text-[10px] font-bold tracking-wider" style={{ color: rubricColor }}>{rubricTitle.toUpperCase()}</span>
        {a.subRubric && <span className="text-[9px] text-[#667085]">/ {a.subRubric}</span>}
        <RubricSponsoredBadge article={a} />
      </div>
      <h3 className="text-[15px] font-bold text-[#1D2939] leading-snug mt-1 mb-1.5 group-hover:text-[#066833] transition-colors line-clamp-2" style={{ fontFamily: "'Merriweather', serif" }}>
        {a.title}
      </h3>
      <p className="text-sm text-[#475467] line-clamp-2 mb-2">{a.excerpt}</p>
      <div className="flex items-center text-xs text-[#667085]">
        <span>{a.author} • {a.date}</span>
        <FavoriteButton article={toFavoriteArticle(a, rubricTitle, rubricColor)} variant="icon" size="sm" className="ml-auto" />
      </div>
    </Link>
  );
}

// ═══════════════════════════════════════
// LIST CARDS (vue liste)
// ═══════════════════════════════════════

function ListPolitique({ article: a, rubricColor, rubricTitle }: CardProps) {
  return (
    <Link href={a.slug ? `/article/${a.slug}` : "#"} className="group flex gap-4 py-4 first:pt-0">
      {a.image && (
        <div className="flex-shrink-0 w-32 h-24 overflow-hidden rounded-lg bg-gray-100 relative">
          <SafeImage src={a.image} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
          {a.premium && (
            <span className="absolute top-1 left-1 flex items-center gap-0.5 px-1 py-0.5 bg-[#E8C21A] text-[#1D2939] text-[7px] font-bold rounded">
              <Crown className="w-2 h-2" />
            </span>
          )}
          <RubricSponsoredImageBadge article={a} />
        </div>
      )}
      <div className="flex-1 min-w-0 border-l-2 pl-3" style={{ borderColor: rubricColor }}>
        <div className="flex items-center gap-2 mb-0.5">
          <span className="text-[10px] font-bold tracking-wider" style={{ color: rubricColor }}>{rubricTitle.toUpperCase()}</span>
          {a.subRubric && <span className="text-[9px] text-[#667085]">/ {a.subRubric}</span>}
          <RubricSponsoredBadge article={a} />
        </div>
        <h3 
          className="text-[15px] font-black text-[#1D2939] leading-snug mt-1 mb-1 transition-colors line-clamp-2" 
          style={{ fontFamily: "'Merriweather', serif" }}
          onMouseEnter={(e) => (e.currentTarget.style.color = rubricColor)}
          onMouseLeave={(e) => (e.currentTarget.style.color = "#1D2939")}
        >
          {a.title}
        </h3>
        <p className="text-sm text-[#475467] line-clamp-1 mb-1.5">{a.excerpt}</p>
        <div className="flex items-center text-xs text-[#667085]">
          <span>{a.author} • {a.date} • {a.readTime}</span>
          <FavoriteButton article={toFavoriteArticle(a, rubricTitle, rubricColor)} variant="icon" size="sm" className="ml-auto" />
        </div>
      </div>
    </Link>
  );
}

function ListInternational({ article: a, rubricColor, rubricTitle }: CardProps) {
  return (
    <Link href={a.slug ? `/article/${a.slug}` : "#"} className="group flex gap-4 py-4 first:pt-0">
      {a.image && (
        <div className="flex-shrink-0 w-36 h-24 overflow-hidden rounded-xl bg-gray-100 relative">
          <SafeImage src={a.image} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent to-black/20" />
          {a.premium && (
            <span className="absolute top-1 left-1 flex items-center gap-0.5 px-1 py-0.5 bg-[#E8C21A] text-[#1D2939] text-[7px] font-bold rounded">
              <Crown className="w-2 h-2" />
            </span>
          )}
          {a.subRubric && (
            <span className="absolute bottom-1 right-1 flex items-center gap-0.5 px-1.5 py-0.5 bg-white/20 backdrop-blur-sm text-white text-[7px] font-bold rounded-full">
              <Globe className="w-2 h-2" /> {a.subRubric}
            </span>
          )}
          <RubricSponsoredImageBadge article={a} />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <span className="text-[10px] font-bold tracking-wider" style={{ color: rubricColor }}>{rubricTitle.toUpperCase()}</span>
          <RubricSponsoredBadge article={a} />
        </div>
        <h3 
          className="text-[15px] font-bold text-[#1D2939] leading-snug mt-1 mb-1 transition-colors line-clamp-2"
          onMouseEnter={(e) => (e.currentTarget.style.color = rubricColor)}
          onMouseLeave={(e) => (e.currentTarget.style.color = "#1D2939")}
        >
          {a.title}
        </h3>
        <p className="text-sm text-[#475467] line-clamp-1 mb-1.5">{a.excerpt}</p>
        <div className="flex items-center text-xs text-[#667085]">
          <span>{a.author} • {a.date} • {a.readTime}</span>
          <FavoriteButton article={toFavoriteArticle(a, rubricTitle, rubricColor)} variant="icon" size="sm" className="ml-auto" />
        </div>
      </div>
    </Link>
  );
}

function ListEconomie({ article: a, rubricColor, rubricTitle }: CardProps) {
  return (
    <Link href={`/article/${a.slug || "free-economy"}`} className="group flex gap-4 py-4 first:pt-0">
      {a.image && (
        <div className="flex-shrink-0 w-32 h-24 overflow-hidden rounded-lg bg-gray-100 relative">
          <SafeImage src={a.image} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
          {a.premium && (
            <span className="absolute top-1 left-1 flex items-center gap-0.5 px-1 py-0.5 bg-[#E8C21A] text-[#1D2939] text-[7px] font-bold rounded">
              <Crown className="w-2 h-2" />
            </span>
          )}
          <RubricSponsoredImageBadge article={a} />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <BarChart3 className="w-3 h-3" style={{ color: rubricColor }} />
          <span className="text-[10px] font-bold tracking-wider" style={{ color: rubricColor }}>{rubricTitle.toUpperCase()}</span>
          {a.subRubric && (
            <span className="px-1.5 py-0.5 rounded text-[8px] font-bold" style={{ backgroundColor: `${rubricColor}15`, color: rubricColor }}>
              {a.subRubric}
            </span>
          )}
          <RubricSponsoredBadge article={a} />
        </div>
        <h3 
          className="text-[15px] font-bold text-[#1D2939] leading-snug mt-1 mb-1 transition-colors line-clamp-2"
          onMouseEnter={(e) => (e.currentTarget.style.color = rubricColor)}
          onMouseLeave={(e) => (e.currentTarget.style.color = "#1D2939")}
        >
          {a.title}
        </h3>
        <p className="text-sm text-[#475467] line-clamp-1 mb-1.5">{a.excerpt}</p>
        <div className="flex items-center gap-3 text-xs text-[#667085] pt-1 border-t border-gray-100">
          <span>{a.author}</span>
          <span>{a.date}</span>
          <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{a.readTime}</span>
          <FavoriteButton article={toFavoriteArticle(a, rubricTitle, rubricColor)} variant="icon" size="sm" className="ml-auto" />
        </div>
      </div>
    </Link>
  );
}

function ListSports({ article: a, rubricColor, rubricTitle }: CardProps) {
  return (
    <Link href={a.slug ? `/article/${a.slug}` : "#"} className="group flex gap-4 py-3 first:pt-0 bg-[#F8F8F5] rounded-lg px-3 mb-1">
      {a.image && (
        <div className="flex-shrink-0 w-28 h-20 overflow-hidden rounded-lg bg-gray-100 relative">
          <SafeImage src={a.image} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
          {a.premium && (
            <span className="absolute top-1 left-1 flex items-center gap-0.5 px-1 py-0.5 bg-[#E8C21A] text-[#1D2939] text-[7px] font-bold rounded">
              <Crown className="w-2 h-2" />
            </span>
          )}
          <RubricSponsoredImageBadge article={a} />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <Zap className="w-3 h-3 text-[#E8C21A]" />
          <span className="text-[10px] font-bold tracking-wider" style={{ color: rubricColor }}>{rubricTitle.toUpperCase()}</span>
          {a.subRubric && (
            <span className="px-1.5 py-0.5 rounded text-[8px] font-bold bg-[#E8C21A]/20 text-[#B8960A]">
              {a.subRubric}
            </span>
          )}
          <RubricSponsoredBadge article={a} />
        </div>
        <h3 
          className="text-[14px] font-bold text-[#1D2939] leading-snug mt-1 mb-1 transition-colors line-clamp-2"
          onMouseEnter={(e) => (e.currentTarget.style.color = rubricColor)}
          onMouseLeave={(e) => (e.currentTarget.style.color = "#1D2939")}
        >
          {a.title}
        </h3>
        <div className="flex items-center text-[11px] text-[#667085]">
          <span>{a.author} • {a.date} • {a.readTime}</span>
          <FavoriteButton article={toFavoriteArticle(a, rubricTitle, rubricColor)} variant="icon" size="sm" className="ml-auto" />
        </div>
      </div>
    </Link>
  );
}

function ListCulture({ article: a, rubricColor, rubricTitle }: CardProps) {
  return (
    <Link href={a.slug ? `/article/${a.slug}` : "#"} className="group flex gap-4 py-4 first:pt-0">
      {a.image && (
        <div className="flex-shrink-0 w-36 h-28 overflow-hidden rounded-2xl bg-gray-100 relative">
          <SafeImage src={a.image} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
          <div className="absolute inset-0" style={{ background: `linear-gradient(135deg, ${rubricColor}66, transparent)` }} />
          {a.premium && (
            <span className="absolute top-1 right-1 flex items-center gap-0.5 px-1 py-0.5 bg-[#E8C21A] text-[#1D2939] text-[7px] font-bold rounded-full">
              <Crown className="w-2 h-2" />
            </span>
          )}
          <RubricSponsoredImageBadge article={a} />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <Palette className="w-3 h-3" style={{ color: rubricColor }} />
          <span className="text-[10px] font-bold tracking-wider" style={{ color: rubricColor }}>{rubricTitle.toUpperCase()}</span>
          {a.subRubric && <span className="text-[9px] text-[#667085]">/ {a.subRubric}</span>}
          <RubricSponsoredBadge article={a} />
        </div>
        <h3 
          className="text-[15px] font-bold text-[#1D2939] leading-snug mt-1 mb-1 transition-colors line-clamp-2" 
          style={{ fontFamily: "'Merriweather', serif" }}
          onMouseEnter={(e) => (e.currentTarget.style.color = rubricColor)}
          onMouseLeave={(e) => (e.currentTarget.style.color = "#1D2939")}
        >
          {a.title}
        </h3>
        <p className="text-sm text-[#475467] line-clamp-1 mb-1.5">{a.excerpt}</p>
        <div className="flex items-center text-xs text-[#667085]">
          <span>{a.author} • {a.date}</span>
          <FavoriteButton article={toFavoriteArticle(a, rubricTitle, rubricColor)} variant="icon" size="sm" className="ml-auto" />
        </div>
      </div>
    </Link>
  );
}

function ListDefault({ article: a, rubricColor, rubricTitle }: CardProps) {
  return (
    <Link href={`/article/${a.slug || "free-economy"}`} className="group flex gap-4 py-4 first:pt-0">
      {a.image && (
        <div className="flex-shrink-0 w-32 h-24 overflow-hidden rounded-lg bg-gray-100 relative">
          <SafeImage src={a.image} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
          {a.premium && (
            <span className="absolute top-1 left-1 flex items-center gap-0.5 px-1 py-0.5 bg-[#E8C21A] text-[#1D2939] text-[7px] font-bold rounded">
              <Crown className="w-2 h-2" />
            </span>
          )}
          <RubricSponsoredImageBadge article={a} />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <span className="text-[10px] font-bold tracking-wider" style={{ color: rubricColor }}>{rubricTitle.toUpperCase()}</span>
          {a.subRubric && <span className="text-[9px] text-[#667085]">/ {a.subRubric}</span>}
          <RubricSponsoredBadge article={a} />
        </div>
        <h3 
          className="text-[15px] font-bold text-[#1D2939] leading-snug mt-1 mb-1 transition-colors line-clamp-2"
          onMouseEnter={(e) => (e.currentTarget.style.color = rubricColor)}
          onMouseLeave={(e) => (e.currentTarget.style.color = "#1D2939")}
        >
          {a.title}
        </h3>
        <p className="text-sm text-[#475467] line-clamp-1 mb-1.5">{a.excerpt}</p>
        <div className="flex items-center text-xs text-[#667085]">
          <span>{a.author} • {a.date} • {a.readTime}</span>
          <FavoriteButton article={toFavoriteArticle(a, rubricTitle, rubricColor)} variant="icon" size="sm" className="ml-auto" />
        </div>
      </div>
    </Link>
  );
}

// ═══════════════════════════════════════
// EXPORTS — Dispatch par rubrique
// ═══════════════════════════════════════

export function RubricFeaturedCard(props: CardProps) {
  const type = getRubricType(props.rubricSlug);
  switch (type) {
    case "politique": return <FeaturedPolitique {...props} />;
    case "international": return <FeaturedInternational {...props} />;
    case "economie": return <FeaturedEconomie {...props} />;
    case "sports": return <FeaturedSports {...props} />;
    case "culture": return <FeaturedCulture {...props} />;
    default: return <FeaturedDefault {...props} />;
  }
}

export function RubricGridCard(props: CardProps) {
  const type = getRubricType(props.rubricSlug);
  switch (type) {
    case "politique": return <GridPolitique {...props} />;
    case "international": return <GridInternational {...props} />;
    case "economie": return <GridEconomie {...props} />;
    case "sports": return <GridSports {...props} />;
    case "culture": return <GridCulture {...props} />;
    default: return <GridDefault {...props} />;
  }
}

export function RubricListCard(props: CardProps) {
  const type = getRubricType(props.rubricSlug);
  switch (type) {
    case "politique": return <ListPolitique {...props} />;
    case "international": return <ListInternational {...props} />;
    case "economie": return <ListEconomie {...props} />;
    case "sports": return <ListSports {...props} />;
    case "culture": return <ListCulture {...props} />;
    default: return <ListDefault {...props} />;
  }
}
