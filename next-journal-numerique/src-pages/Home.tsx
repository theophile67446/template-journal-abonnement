"use client";

import Link from "next/link";
import {
  Search, Menu, X, ChevronRight, Newspaper, Calendar, Globe,
  TrendingUp, Play, MapPin, FileText, ArrowRight, Lock, Crown,
  Users, Eye, ShieldCheck, Layers, Smartphone, Star
} from "lucide-react";
import { useArticles, useEditions, useMultimedia, usePersonalitiesCT } from "@/lib/hooks";
import { useI18n } from "@/i18n/client";
import type { ArticleData } from "@/lib/mockArticles";
import { useState, useMemo, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import DailyEditionWidget from "@/components/DailyEditionWidget";
import SafeImage from "@/components/SafeImage";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { ABONNEMENT_BASE_URL } from "@/lib/hooks";
import { ScrollReveal, StaggerContainer, StaggerItem } from "@/components/ScrollReveal";
import PersonalityAvatar from "@/components/PersonalityAvatar";
import AdPlaceholder from "@/components/AdPlaceholder";
import { EmptyArticles, EmptyMultimedia, EmptyPersonalities, EmptyEditions } from "@/components/EmptyState";
import SponsoredBadge from "@/components/SponsoredBadge";
import {
  pickEditorialHeroArticle,
  sortFeaturedArticlesForHome,
  shouldShowSponsoredBadge,
} from "@/lib/sponsored-display";


/**
 * CHARTE GRAPHIQUE - HOMEPAGE 12 ZONES + ANIMATIONS SCROLL:
 * Z1: Header Sticky (3 niveaux)
 * Z2: Breaking News Bar (rouge fin)
 * Z3: Zone HERO (La Une) — fadeUp
 * Z4: Zone "En Continu" — fadeIn + stagger
 * Z5: Espace Publicitaire 1 — fadeIn
 * Z6: Bloc "Politique & Présidentiel" — fadeUp + stagger
 * Z7: Bloc "Régions" — fadeUp + stagger cards
 * Z8: Zone Abonnement / Kiosque — fadeLeft + fadeRight
 * Z9: Bloc Multimédia (fond sombre) — scaleIn + stagger
 * Z10: Espace Publicitaire 2 — fadeIn
 * Z11: Blocs Thématiques — stagger columns
 * Z12: Footer Riche — fadeUp
 */

const HERO_IMG = "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/hero-politique-3dmpbJ6hUFSJYkDX7V5qA5.webp";
const ECO_IMG = "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/hero-economie-4nueLyZZJmfjdpjgdLiBzV.webp";
const SOCIETE_IMG = "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/hero-societe-YcFm6ghBBRafnyG5YPqUmX.webp";
const KIOSQUE_IMG = "/images/ct.jpeg";

function PremiumBadge({ size = "sm" }: { size?: "sm" | "md" }) {
  const { t } = useI18n();
  if (size === "md") {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#E8C21A]/15 text-[#B8960A] text-[11px] font-black tracking-widest rounded-lg border border-[#E8C21A]/20 shadow-sm">
        <Crown className="w-3.5 h-3.5" /> {t("hero.premium")}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#E8C21A]/15 text-[#B8960A] text-[9px] font-black tracking-widest rounded-md border border-[#E8C21A]/10">
      <Crown className="w-2.5 h-2.5" /> {t("hero.premium")}
    </span>
  );
}


// Couleur par nom de sous-rubrique régionale
const REGION_COLORS: Record<string, string> = {
  Centre:          "#0A8A43",
  Littoral:        "#1FA9E1",
  Ouest:           "#7C3AED",
  "Nord-Ouest":    "#EA580C",
  "Sud-Ouest":     "#066833",
  Est:             "#F21F26",
  Nord:            "#E8C21A",
  "Extrême-Nord":  "#475467",
  Adamaoua:        "#D97706",
  Sud:             "#059669",
};
const REGION_COLOR_FALLBACKS = ["#0A8A43","#1FA9E1","#7C3AED","#E8C21A","#066833"];

export default function Home({
  initialArticles,
  initialFeaturedArticles,
  initialHighlightArticles,
  initialHeroArticle,
  initialRegionArticles,
}: {
  initialArticles?: ArticleData[];
  initialFeaturedArticles?: ArticleData[];
  initialHighlightArticles?: ArticleData[];
  initialHeroArticle?: ArticleData;
  initialRegionArticles?: ArticleData[];
} = {}) {
  const { t, locale } = useI18n();
  const { data: hookArticles } = useArticles({ limit: 50 });
  const { data: editionsData } = useEditions();
  const { data: multimediaData } = useMultimedia();
  const { data: govPersonalitiesData } = usePersonalitiesCT();

  const router = useRouter();

  // Articles généraux (SSR prioritaire)
  const articles: ArticleData[] = (initialArticles && initialArticles.length > 0) ? initialArticles : (hookArticles || []);

  // ── Articles À la une (isFeatured) — source SSR dédiée ──────────────────────
  const featuredArticles: ArticleData[] = (initialFeaturedArticles && initialFeaturedArticles.length > 0)
    ? initialFeaturedArticles
    : articles.filter((a) => a.isFeatured);

  // ── Articles Mis en avant (isHighlight) — source SSR dédiée ─────────────────
  const highlightArticles: ArticleData[] = useMemo(() => {
    const fromDedicated = (initialHighlightArticles ?? []).filter((a) => !a.isArchived);
    if (fromDedicated.length > 0) return fromDedicated;
    return articles.filter((a) => a.isHighlight && !a.isArchived);
  }, [initialHighlightArticles, articles]);

  // ── Article hero : fourni par le serveur (aléatoire au premier chargement) ──
  const heroArticle = useMemo(() => {
    if (initialHeroArticle) return initialHeroArticle;
    const fallback = (
      articles.find((a) => !a.isArchived && !a.isSponsored) ??
      articles.find((a) => !a.isArchived) ??
      null
    );
    // Si on a des highlights mais pas de hero serveur (fallback client), prendre le premier
    if (!fallback && highlightArticles.length > 0) return highlightArticles[0];
    return fallback;
  }, [initialHeroArticle, highlightArticles, articles]);

  // Sidebar héro : toujours 3 articles
  // Priorité 1 : autres articles mis en avant (hors hero principal)
  // Priorité 2 : compléter avec des articles récents pour atteindre 3
  const heroSideArticles = useMemo(() => {
    const heroSlug = heroArticle?.slug;
    const used = new Set<string>([heroSlug ?? ""]);

    // Articles highlight disponibles (hors hero)
    const fromHighlight = highlightArticles
      .filter((a) => !used.has(a.slug))
      .slice(0, 3);
    fromHighlight.forEach((a) => used.add(a.slug));

    // Compléter jusqu'à 3 avec des articles récents quelconques
    const needed = 3 - fromHighlight.length;
    const fillers = needed > 0
      ? articles.filter((a) => !used.has(a.slug) && !a.isArchived).slice(0, needed)
      : [];

    return [...fromHighlight, ...fillers];
  }, [highlightArticles, heroArticle, articles]);

  // Slugs du hero — déduplique les sections suivantes
  const heroSlugs = useMemo(() => {
    return new Set([heroArticle?.slug, ...heroSideArticles.map(a => a.slug)].filter(Boolean));
  }, [heroArticle, heroSideArticles]);

  // À la une : source dédiée SSR, en excluant uniquement le hero principal
  const uneArticles = useMemo(() =>
    featuredArticles.filter((a) => a.slug !== heroArticle?.slug),
    [featuredArticles, heroArticle]
  );

  // 4 premiers à afficher dans la grille
  const uneArticlesVisible = uneArticles.slice(0, 4);
  const hasMoreUneArticles = uneArticles.length > 4;

  const remainingArticles = useMemo(() =>
    articles.filter(a => !heroSlugs.has(a.slug) && !a.isArchived),
    [articles, heroSlugs]
  );
  const secondaryArticles = heroSideArticles;

  // En continu : isBreaking en priorité, puis chronologique, avec timestamp précis
  const enContinuArticles = useMemo(() => {
    const breaking = articles.filter(a => a.isBreaking && !a.isArchived);
    const regular  = articles.filter(a => !a.isBreaking && !a.isArchived);
    const combined = [...breaking, ...regular];
    // Déduplique par slug
    const seen = new Set<string>();
    return combined.filter(a => { if (seen.has(a.slug)) return false; seen.add(a.slug); return true; }).slice(0, 8);
  }, [articles]);

  // Auto-refresh toutes les 60 secondes
  useEffect(() => {
    const id = setInterval(() => router.refresh(), 60_000);
    return () => clearInterval(id);
  }, [router]);
  const politiqueArticles = articles.filter(
    (a) => a.rubric === "POLITIQUE" || a.rubric === "PRÉSIDENTIEL"
  );
  const econArticles = articles.filter((a) => a.rubric === "ÉCONOMIE");
  const societeArticles = articles.filter((a) => a.rubric === "SOCIÉTÉ");
  const sportsArticles = articles.filter(
    (a) => a.rubric === "SPORTS" || a.rubric === "CULTURE"
  );
  const latestEdition = editionsData?.[0];
  const multimedia = (multimediaData || []).slice(0, 3);
  const govPersonalities = (govPersonalitiesData || []).slice(0, 4);

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Z1: Header */}
      <Header />


      <main className="flex-1">
        {/* Z3: ZONE HERO */}
        <section className="max-w-[1280px] mx-auto px-4 lg:px-8 pt-8 pb-6">
          <StaggerContainer className="grid grid-cols-1 lg:grid-cols-12 gap-6" staggerDelay={0.15}>
            {/* Article Principal */}
            <StaggerItem className="lg:col-span-8" variant="fadeUp" duration={0.7}>
              {heroArticle ? (
              <Link href={`/article/${heroArticle.slug}`} className="group block">
                <div
                  className="relative overflow-hidden rounded-lg bg-gray-100 aspect-[16/9]"
                >
                  <img
                    src={heroArticle.image || HERO_IMG}
                    alt={heroArticle.title}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                  {heroArticle.isPremium && (
                  <div className="absolute top-4 left-4 flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#E8C21A] text-white text-[11px] font-bold tracking-wider rounded shadow-sm">
                      <Crown className="w-3.5 h-3.5" /> PREMIUM
                    </span>
                  </div>
                  )}
                  <div className="absolute bottom-0 left-0 right-0 p-6 lg:p-8">
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                      <span className="inline-block px-3 py-1 bg-[#066833] text-white text-[11px] font-bold tracking-wider rounded">
                        {heroArticle.rubric}
                      </span>
                      {shouldShowSponsoredBadge(heroArticle) && (
                        <SponsoredBadge
                          isSponsored={heroArticle.isSponsored}
                          sponsoredBadgeActive={heroArticle.sponsoredBadgeActive}
                        />
                      )}
                    </div>
                    <h2 className="text-xl sm:text-3xl lg:text-4xl font-bold text-white leading-tight mb-2 sm:mb-3 font-serif">
                      {heroArticle.title}
                    </h2>
                    <p className="text-white/80 text-sm sm:text-base max-w-2xl leading-relaxed hidden sm:block">
                      {heroArticle.subtitle}
                    </p>
                    <div className="flex items-center gap-2 sm:gap-3 mt-3 sm:mt-4 text-white/70 text-[11px] sm:text-xs">
                      <span>{heroArticle.author.name}</span>
                      <span>•</span>
                      <span>{heroArticle.date}</span>
                    </div>
                  </div>
                  {heroArticle.isPremium && (
                  <div className="absolute top-4 right-4 lg:top-auto lg:bottom-0 lg:right-0 lg:m-6">
                    <div className="w-8 h-8 bg-[#E8C21A]/90 rounded-full flex items-center justify-center shadow-lg">
                      <Lock className="w-4 h-4 text-white" />
                    </div>
                  </div>
                  )}
                </div>
              </Link>
              ) : (
                <div className="relative overflow-hidden rounded-lg bg-gray-100 aspect-[16/9] flex items-center justify-center">
                  <EmptyArticles className="w-full border-0 rounded-lg" />
                </div>
              )}
            </StaggerItem>

            {/* Articles Secondaires */}
            <StaggerItem className="lg:col-span-4" variant="fadeRight" duration={0.7}>
              <div className="flex flex-col gap-5 h-full">
                {secondaryArticles.length > 0 ? secondaryArticles.map((a, i) => (
                  <div key={a.slug}>
                    {i > 0 && <div className="border-t border-gray-100" />}
                    <Link href={`/article/${a.slug}`} className="group flex-1 block">
                      <article className="h-full border-l-4 border-[#066833] pl-4 flex flex-col">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-[11px] font-bold text-[#066833] tracking-wider">{a.rubric}</span>
                          {a.isPremium && <PremiumBadge />}
                          {shouldShowSponsoredBadge(a) && (
                            <SponsoredBadge
                              isSponsored={a.isSponsored}
                              sponsoredBadgeActive={a.sponsoredBadgeActive}
                            />
                          )}
                        </div>
                        <h3 className="text-lg font-bold text-[#1D2939] leading-snug mb-2 group-hover:text-[#066833] transition-colors font-serif">
                          {a.title}
                        </h3>
                        <div className="text-xs text-[#667085]">{a.author.name} • {a.date}</div>
                      </article>
                    </Link>
                  </div>
                )) : (
                  <div className="flex items-center justify-center h-full text-gray-300 text-sm">—</div>
                )}
              </div>
            </StaggerItem>
          </StaggerContainer>
        </section>

        {/* Z3b: ARTICLES À LA UNE */}
        {uneArticles.length > 0 && (
          <ScrollReveal variant="fadeUp" duration={0.6}>
            <section className="border-b border-gray-100 bg-white py-8">
              <div className="max-w-[1280px] mx-auto px-4 lg:px-8">
                <div className="flex items-center gap-3 mb-6">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-[#E8C21A]" />
                    <h2 className="text-sm font-black text-[#1D2939] uppercase tracking-wider">
                      {t("sections.aLaUne")}
                    </h2>
                  </div>
                  <div className="flex-1 h-px bg-gray-200" />
                  <span className="text-[11px] font-bold uppercase tracking-widest text-[#667085]">
                    {t("sections.selectionEditoriale")}
                  </span>
                </div>

                <StaggerContainer
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
                  staggerDelay={0.08}
                >
                  {uneArticlesVisible.map((item) => (
                    <StaggerItem key={item.slug} variant="fadeUp">
                      <Link href={`/article/${item.slug}`} className="group block h-full">
                        <article className="flex h-full flex-col overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm transition-shadow hover:shadow-md">
                          <div className="relative aspect-[16/10] overflow-hidden bg-gray-100">
                            <img
                              src={item.image || HERO_IMG}
                              alt={item.title}
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                            />
                            <div className="absolute top-3 left-3 flex items-center gap-1.5">
                              <span className="inline-flex items-center gap-0.5 bg-amber-400 text-amber-900 text-[9px] font-black px-2 py-1 rounded-md uppercase tracking-wider shadow-sm">
                                <Star className="w-2.5 h-2.5 fill-current" /> {t("hero.featured")}
                              </span>
                              {item.isPremium && (
                                <div className="">
                                  <PremiumBadge />
                                </div>
                              )}
                            </div>
                            {shouldShowSponsoredBadge(item) && (
                              <div className="absolute right-3 top-3">
                                <SponsoredBadge {...item} />
                              </div>
                            )}
                          </div>
                          <div className="flex flex-1 flex-col p-4">
                            <span
                              className="mb-2 text-[10px] font-black uppercase tracking-widest"
                              style={{ color: item.rubricColor || "#066833" }}
                            >
                              {item.rubric}
                            </span>
                            <h3 className="mb-2 line-clamp-3 flex-1 font-serif text-base font-bold leading-snug text-[#1D2939] transition-colors group-hover:text-[#066833]">
                              {item.title}
                            </h3>
                            <p className="line-clamp-2 text-xs leading-relaxed text-[#667085]">
                              {item.subtitle || item.content?.[0] || ""}
                            </p>
                            <div className="mt-3 text-[11px] text-[#98A2B3]">
                              {item.author.name} · {item.date}
                            </div>
                          </div>
                        </article>
                      </Link>
                    </StaggerItem>
                  ))}
                </StaggerContainer>

                {hasMoreUneArticles && (
                  <div className="mt-6 text-center">
                    <Link
                      href="/a-la-une"
                      className="inline-flex items-center gap-2 px-6 py-3 bg-[#1D2939] hover:bg-black text-white text-sm font-bold rounded-lg transition-colors shadow-sm"
                    >
                      Voir tous les articles à la une
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                )}
              </div>
            </section>
          </ScrollReveal>
        )}

        {/* Z4: EN CONTINU */}
        <ScrollReveal variant="fadeIn" duration={0.5}>
          <section className="border-y border-gray-200 bg-[#F8F8F5]">
            <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-5">
              <div className="flex items-center gap-3 mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-[#F21F26] rounded-full animate-pulse" />
                  <h2 className="text-sm font-black text-[#1D2939] uppercase tracking-wider">{t("sections.enContinu")}</h2>
                </div>
                <div className="flex-1 h-px bg-gray-200" />
                <Link href="/en-continu" className="text-xs font-bold text-[#0A8A43] hover:underline flex items-center gap-1">
                  {t("sections.seeAll")} <ChevronRight className="w-3 h-3" />
                </Link>
              </div>
              <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-0 divide-y md:divide-y-0 md:divide-x divide-gray-200" staggerDelay={0.08}>
                {enContinuArticles.length > 0 ? enContinuArticles.map((item, i) => (
                  <StaggerItem key={i} variant="fadeUp" className="px-4 py-3 md:py-0 md:first:pl-0 md:last:pr-0">
                    <Link href={`/article/${item.slug}`} className="group block">
                      <div className="flex items-start gap-2">
                        <div className="w-full">
                          {/* Heure de publication en rouge */}
                          <time
                            dateTime={item.publishedAt ?? ""}
                            className="text-[10px] font-black text-[#F21F26] tabular-nums"
                          >
                            {item.publishedAt
                              ? `${new Date(item.publishedAt).getHours().toString().padStart(2,"0")}h${new Date(item.publishedAt).getMinutes().toString().padStart(2,"0")}`
                              : item.date}
                          </time>
                          <div className="flex items-center gap-1.5 mt-0.5 mb-0.5 flex-wrap">
                            <span className="text-[10px] font-bold text-[#667085] tracking-wider">{item.rubric}</span>
                            {item.isBreaking && (
                              <span className="px-1 bg-[#F21F26] text-white text-[8px] font-black rounded uppercase tracking-wider" aria-label="Breaking news">{t("hero.breaking")}</span>
                            )}
                            {item.isPremium && <PremiumBadge />}
                            {shouldShowSponsoredBadge(item) && (
                              <SponsoredBadge isSponsored={item.isSponsored} sponsoredBadgeActive={item.sponsoredBadgeActive} />
                            )}
                          </div>
                          <p className="text-sm font-medium leading-snug group-hover:text-[#0A8A43] transition-colors text-[#1D2939]">
                            {item.title}
                          </p>
                        </div>
                      </div>
                    </Link>
                  </StaggerItem>
                )) : (
                  <StaggerItem variant="fadeUp" className="md:col-span-2 lg:col-span-4 px-4 py-6">
                    <p className="text-sm text-[#667085] text-center">{t("common.loading")}</p>
                  </StaggerItem>
                )}
              </StaggerContainer>
            </div>
          </section>
        </ScrollReveal>

        {/* ═══════════════════════════════════════════════════════
            Z5: ESPACE PUBLICITAIRE 1 — Leaderboard Accueil (après En continu)
            Clé stricte "home-leaderboard" : réservation header N'APPARAÎT PAS ICI.
        ═══════════════════════════════════════════════════════ */}
        <ScrollReveal variant="fadeIn" delay={0.1}>
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-4">
            <AdPlaceholder format="970×90" placement="home-leaderboard" className="w-full" />
          </div>
        </ScrollReveal>

        {/* Z6: BLOC POLITIQUE */}
        <section className="max-w-[1280px] mx-auto px-4 lg:px-8 py-8">
          <ScrollReveal variant="fadeUp">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-1.5 h-8 bg-[#066833] rounded-full" />
              <h2 className="text-2xl font-bold text-[#1D2939]">{t("sections.politique")}</h2>
              <div className="flex-1 h-px bg-gray-200" />
              <Link href="/politique" className="text-sm font-bold text-[#066833] hover:underline flex items-center gap-1">
                {t("sections.seeAll")} <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </ScrollReveal>

          <StaggerContainer className="grid grid-cols-1 lg:grid-cols-12 gap-6" staggerDelay={0.12}>
            {/* Featured */}
            <StaggerItem className="lg:col-span-5" variant="fadeUp">
              {(() => {
                const a = politiqueArticles[0] || heroArticle;
                if (!a) return null;
                return (
                  <Link href={`/article/${a.slug}`} className="group block">
                    <div className="relative overflow-hidden rounded-lg bg-gray-100 aspect-[4/3] mb-4">
                      <img src={a.image || HERO_IMG} alt="" className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500" />
                      <div className="absolute top-3 left-3 flex items-center gap-1.5 flex-wrap">
                        <span className="inline-block px-2.5 py-0.5 bg-[#066833] text-white text-[10px] font-bold tracking-wider rounded">{t("rubrics.politique")}</span>
                        {a.isPremium && <PremiumBadge size="md" />}
                      </div>
                    </div>
                    <h3 className="text-xl font-bold text-[#1D2939] leading-snug mb-2 group-hover:text-[#066833] transition-colors font-serif">
                      {a.title}
                    </h3>
                    <p className="text-sm text-[#475467] leading-relaxed mb-3">{a.subtitle}</p>
                    <div className="flex items-center gap-2 text-xs text-[#667085]">
                      <span>{a.author.name} • {a.date}</span>
                    </div>
                  </Link>
                );
              })()}
            </StaggerItem>

            {/* List */}
            <StaggerItem className="lg:col-span-4" variant="fadeUp">
              <div className="flex flex-col gap-0 divide-y divide-gray-100">
                {(politiqueArticles.slice(1, 5).length > 0 ? politiqueArticles.slice(1, 5) : articles.slice(1, 5)).map((item, i) => (
                  <Link href={`/article/${item.slug}`} key={i} className="group py-4 first:pt-0 last:pb-0">
                    <div className="flex items-center gap-2 mb-1">
                      {item.isPremium && <PremiumBadge />}
                    </div>
                    <h4 className="text-[15px] font-bold text-[#1D2939] leading-snug mb-1.5 group-hover:text-[#066833] transition-colors">
                      {item.title}
                    </h4>
                    <div className="flex items-center gap-2 text-xs text-[#667085]">
                      <span>{item.date}</span>
                    </div>
                  </Link>
                ))}
              </div>
            </StaggerItem>

            {/* Sidebar */}
            <StaggerItem className="lg:col-span-3" variant="fadeRight">
              <div className="bg-[#F8F8F5] rounded-lg p-5 border border-gray-100">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-1 h-5 bg-[#C9171D] rounded-full" />
                  <h3 className="text-sm font-black text-[#1D2939] uppercase tracking-wider">{t("home.editorial.title")}</h3>
                </div>
                <blockquote className="border-l-3 border-[#C9171D] pl-4 mb-4">
                  <p className="text-[15px] font-serif text-[#1D2939] leading-relaxed italic">
                    {t("home.editorial.quote")}
                  </p>
                </blockquote>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center text-sm font-bold text-[#475467]">MN</div>
                  <div>
                    <p className="text-sm font-bold text-[#1D2939]">{t("home.editorial.author")}</p>
                    <p className="text-xs text-[#667085]">{t("home.editorial.role")}</p>
                  </div>
                </div>
              </div>
            </StaggerItem>
          </StaggerContainer>
        </section>

        {/* ═══════════════════════════════════════════════════════
            Z7: BLOC RÉGIONS — stagger cards animation
        ═══════════════════════════════════════════════════════ */}
        {(initialRegionArticles && initialRegionArticles.length > 0) && (
        <section className="bg-[#F8F8F5] border-y border-gray-200">
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-10">
            <ScrollReveal variant="fadeUp">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-1.5 h-8 bg-[#475467] rounded-full" />
                <h2 className="text-2xl font-bold text-[#1D2939]">{t("rubrics.regions")}</h2>
                <div className="flex-1 h-px bg-gray-300" />
                <Link href="/regions" className="text-sm font-bold text-[#475467] hover:underline flex items-center gap-1">
                  {t("home.regions.allRegions")} <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            </ScrollReveal>

            <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4" staggerDelay={0.08}>
              {initialRegionArticles.map((article, i) => {
                const regionName = article.subRubric || "";
                const color = REGION_COLORS[regionName] ?? REGION_COLOR_FALLBACKS[i % REGION_COLOR_FALLBACKS.length];
                return (
                  <StaggerItem key={article.slug} variant="scaleIn">
                    <Link href={`/article/${article.slug}`} className="group bg-white rounded-lg p-4 border border-gray-200 hover:border-gray-300 hover:shadow-sm transition-all block h-full">
                      <div className="flex items-center gap-2 mb-3">
                        <MapPin className="w-4 h-4" style={{ color }} />
                        <span className="text-xs font-bold uppercase tracking-wider" style={{ color }}>{regionName}</span>
                      </div>
                      <h4 className="text-sm font-bold text-[#1D2939] leading-snug group-hover:text-[#0A8A43] transition-colors">
                        {article.title}
                      </h4>
                    </Link>
                  </StaggerItem>
                );
              })}
            </StaggerContainer>
          </div>
        </section>
        )}

        {/* Z8: ABONNEMENT / KIOSQUE */}
        <section className="max-w-[1280px] mx-auto px-4 lg:px-8 py-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Kiosque */}
            <ScrollReveal variant="fadeLeft">
              <div className="bg-white rounded-lg border border-gray-200 p-6 flex gap-6">
                <div className="flex-shrink-0 w-36 sm:w-44">
                  <Link href={`${ABONNEMENT_BASE_URL}/espace-abonne/kiosque`}>
                    <img src={latestEdition?.coverUrl || KIOSQUE_IMG} alt="Édition du jour" className="w-full rounded shadow-lg hover:shadow-xl transition-shadow" />
                  </Link>
                </div>
                <div className="flex-1 flex flex-col justify-center">
                  <span className="text-[10px] font-bold text-[#667085] uppercase tracking-wider mb-2">{t("home.kiosque.todayTag")}</span>
                  <h3 className="text-xl font-bold text-[#1D2939] mb-2 font-serif">Cameroon Tribune</h3>
                  <p className="text-sm text-[#475467] mb-4">
                    {latestEdition ? t("home.kiosque.numberAndDate", { num: latestEdition.num, date: latestEdition.date }) : t("home.kiosque.lastAvailable")}
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Link 
                      href={latestEdition ? `${ABONNEMENT_BASE_URL}/espace-abonne/lecture/${encodeURIComponent(latestEdition.id)}` : `${ABONNEMENT_BASE_URL}/espace-abonne/kiosque`} 
                      className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#0A8A43] hover:bg-[#066833] text-white text-sm font-bold rounded transition-colors"
                    >
                      <Eye className="w-4 h-4" /> {t("home.kiosque.readEpaper")}
                    </Link>
                    <Link href={`${ABONNEMENT_BASE_URL}/espace-abonne/kiosque`} className="inline-flex items-center justify-center gap-2 px-4 py-2 border border-gray-300 text-[#475467] text-sm font-bold rounded hover:bg-gray-50 transition-colors">
                      <FileText className="w-4 h-4" /> {t("home.kiosque.archives")}
                    </Link>
                  </div>
                </div>
              </div>
            </ScrollReveal>

            {/* Abonnement CTA */}
            <ScrollReveal variant="fadeRight">
              <div className="bg-gradient-to-br from-[#066833] to-[#0A8A43] rounded-lg p-6 text-white flex flex-col justify-center relative overflow-hidden h-full">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -translate-y-12 translate-x-12" />
                <div className="absolute bottom-0 left-0 w-20 h-20 bg-white/5 rounded-full translate-y-8 -translate-x-8" />
                <div className="relative">
                  <div className="flex items-center gap-1.5 mb-2">
                    <Crown className="w-4 h-4 text-[#E8C21A]" />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-green-200">{t("home.premium.tag")}</span>
                  </div>
                  <h3 className="text-2xl font-bold mb-3">{t("home.premium.title")}</h3>
                  <p className="text-green-100 text-sm leading-relaxed mb-5">
                    {t("home.premium.desc")}
                  </p>
                  <div className="flex items-end gap-2 mb-5">
                    <span className="text-4xl font-black">26 250</span>
                    <span className="text-green-200 text-sm mb-1">{t("home.premium.price")}</span>
                  </div>
                  <Link href="/abonnement" className="inline-flex items-center justify-center px-6 py-3 bg-[#F21F26] hover:bg-[#C9171D] text-white font-bold rounded transition-colors w-fit">
                    {t("home.premium.cta")}
                  </Link>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </section>

        {/* Z9: BLOC MULTIMÉDIA */}
        <section className="bg-[#1D2939]">
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-10">
            <ScrollReveal variant="fadeUp">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-1.5 h-8 bg-[#1FA9E1] rounded-full" />
                <h2 className="text-2xl font-bold text-white">{t("nav.multimedia")}</h2>
                <div className="flex-1 h-px bg-white/10" />
              </div>
            </ScrollReveal>

            <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5" staggerDelay={0.15}>
              {multimedia.length > 0 ? multimedia.map((m: any, i: number) => (
                <StaggerItem key={i} variant="scaleIn">
                  <Link href="/multimedia" className="group block">
                    <div className="relative overflow-hidden rounded-lg bg-gray-800 aspect-video mb-3">
                      {(m.thumbnail || m.thumbnailMedia?.url) && (
                        <img src={m.thumbnail || m.thumbnailMedia?.url} alt={m.title} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 group-hover:scale-[1.02] transition-all duration-500" />
                      )}
                      <div className="absolute inset-0 bg-black/30 group-hover:bg-black/10 transition-colors" />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-14 h-14 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center group-hover:bg-white/30 transition-colors">
                          <Play className="w-6 h-6 text-white fill-white ml-0.5" />
                        </div>
                      </div>
                      <div className="absolute bottom-3 left-3 flex items-center gap-2">
                        <span className="px-2 py-0.5 bg-[#1FA9E1] text-white text-[10px] font-bold rounded capitalize">{m.type}</span>
                        {m.duration && <span className="text-white/80 text-xs">{m.duration}</span>}
                      </div>
                    </div>
                    <h4 className="text-white font-bold text-[15px] leading-snug group-hover:text-[#1FA9E1] transition-colors">
                      {m.title}
                    </h4>
                  </Link>
                </StaggerItem>
              )) : (
                <StaggerItem variant="scaleIn" className="lg:col-span-3">
                  <EmptyMultimedia className="w-full" />
                </StaggerItem>
              )}
            </StaggerContainer>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════
            Z9b: PERSONNALITÉS MENTIONNÉES — Maillage interne
        {/* Z9b: PERSONNALITÉS */}
        <section className="bg-[#FAFAF7] border-y border-gray-200">
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-10">
            <ScrollReveal variant="fadeUp">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-1.5 h-8 bg-[#E8C21A] rounded-full" />
                <h2 className="text-2xl font-bold text-[#1D2939]">{t("personalities.subtitle")}</h2>
                <div className="flex-1 h-px bg-gray-300" />
                <Link href="/personnalites" className="text-sm font-bold text-[#B8960A] hover:text-[#E8C21A] flex items-center gap-1 transition-colors">
                  {t("sections.seeAll")} <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </ScrollReveal>

            <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5" staggerDelay={0.1}>
              {govPersonalities.length === 0 && (
                <StaggerItem variant="fadeUp" className="sm:col-span-2 lg:col-span-4">
                  <EmptyPersonalities />
                </StaggerItem>
              )}
              {govPersonalities.map((person: any, i: number) => (
                <StaggerItem key={i} variant="fadeUp">
                  <Link href={`/personnalite/${person.id}`} className="group block">
                    <div className="bg-white rounded-lg border border-gray-200 p-5 hover:shadow-md hover:border-[#E8C21A]/40 transition-all duration-300 h-full">
                      <div className="flex items-start gap-3.5 mb-4">
                        <div className="relative flex-shrink-0">
                          <PersonalityAvatar
                            name={person.name}
                            category={(person.category || "politique").toLowerCase() as any}
                            imageUrl={person.photo || ""}
                            size="sm"
                            className="w-14 h-14"
                          />
                          <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-[#0A8A43] rounded-full border-2 border-white flex items-center justify-center">
                            <div className="w-1.5 h-1.5 bg-white rounded-full" />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-[13px] sm:text-[15px] font-bold text-[#1D2939] leading-tight group-hover:text-[#066833] transition-colors truncate">
                            {person.name}
                          </h4>
                          <p className="text-[11px] text-[#667085] leading-snug mt-0.5 line-clamp-2">
                            {person.function}
                          </p>
                        </div>
                      </div>
                      <span className="inline-block px-2 py-0.5 text-[10px] font-bold tracking-wider rounded mb-2.5 bg-[#06683310] text-[#066833]">
                        {(person.category || "").toUpperCase()}
                      </span>
                      <p className="text-[13px] text-[#475467] leading-relaxed mb-4 line-clamp-2">
                        {Array.isArray(person.bio) ? person.bio.join(" ") : (person.bio || "")}
                      </p>
                      <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                        <span className="text-[11px] text-[#667085] flex items-center gap-1">
                          <FileText className="w-3 h-3" /> {person.articlesCount || 0} {t("personalities.stats.articles")}
                        </span>
                        <span className="text-[11px] font-bold text-[#B8960A] group-hover:text-[#E8C21A] transition-colors flex items-center gap-0.5">
                          {t("home.personalities.viewProfile")} <ChevronRight className="w-3 h-3" />
                        </span>
                      </div>
                    </div>
                  </Link>
                </StaggerItem>
              ))}
            </StaggerContainer>

            {/* Extra personalities bar */}
            {govPersonalities.length > 4 && (
            <ScrollReveal variant="fadeIn" delay={0.3}>
              <div className="mt-6 bg-white rounded-lg border border-gray-200 p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Users className="w-4 h-4 text-[#667085]" />
                  <span className="text-xs font-bold text-[#667085] uppercase tracking-wider">{t("home.personalities.alsoInNews")}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(govPersonalitiesData || []).slice(4, 12).map((p: any, i: number) => (
                    <Link
                      key={i}
                      href={`/personnalite/${p.id}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F8F8F5] hover:bg-[#E8C21A]/10 border border-gray-200 hover:border-[#E8C21A]/30 rounded-full text-[12px] font-medium text-[#475467] hover:text-[#1D2939] transition-all"
                    >
                      <div className="w-5 h-5 rounded-full bg-gradient-to-br from-[#0A8A43]/20 to-[#066833]/20 flex items-center justify-center text-[9px] font-bold text-[#066833]">
                        {p.name.split(" ").map((n: string) => n[0]).join("").slice(0, 2)}
                      </div>
                      {p.name}
                    </Link>
                  ))}
                </div>
              </div>
            </ScrollReveal>
            )}
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════
            Z10: ESPACE PUBLICITAIRE 2 — MREC Milieu Accueil
            Clé stricte "home-mrec" (après Personnalités). Distinct des sidebars rubrique/article.
        ═══════════════════════════════════════════════════════ */}
        <ScrollReveal variant="fadeIn" delay={0.1}>
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-4">
            <AdPlaceholder format="970×250" placement="home-mrec" className="w-full" />
          </div>
        </ScrollReveal>

        {/* Z11: BLOCS THÉMATIQUES */}
        <section className="max-w-[1280px] mx-auto px-4 lg:px-8 py-8">
          <StaggerContainer className="grid grid-cols-1 lg:grid-cols-3 gap-8" staggerDelay={0.15}>
            {/* Économie */}
            <StaggerItem variant="fadeUp">
              <div>
                <div className="flex items-center gap-2 mb-5 pb-3 border-b-2 border-[#0A8A43]">
                  <TrendingUp className="w-5 h-5 text-[#0A8A43]" />
                  <h2 className="text-lg font-bold text-[#1D2939]">{t("rubrics.economie")}</h2>
                  <div className="flex-1" />
                  <Link href="/economie" className="text-xs font-bold text-[#0A8A43] hover:underline">{t("sections.seeAll")}</Link>
                </div>
                {econArticles[0] && (
                  <Link href={`/article/${econArticles[0].slug}`} className="group block mb-4">
                    <div className="relative overflow-hidden rounded-lg bg-gray-100 aspect-video mb-3">
                      {econArticles[0].image && <SafeImage src={econArticles[0].image} alt="" className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500" />}
                      {econArticles[0].isPremium && <div className="absolute top-2 left-2"><PremiumBadge size="md" /></div>}
                    </div>
                    <h3 className="text-[15px] font-bold text-[#1D2939] leading-snug mb-1.5 group-hover:text-[#0A8A43] transition-colors">
                      {econArticles[0].title}
                    </h3>
                    <div className="text-xs text-[#667085]">{econArticles[0].date}</div>
                  </Link>
                )}
                <div className="space-y-3 divide-y divide-gray-100">
                  {econArticles.slice(1, 4).map((a, i) => (
                    <Link key={i} href={`/article/${a.slug}`} className="flex items-center gap-2 pt-3 first:pt-0 text-sm font-medium text-[#1D2939] hover:text-[#0A8A43] transition-colors leading-snug">
                      <span className="flex-1">{a.title}</span>
                      {a.isPremium && <Crown className="w-3 h-3 text-[#B8960A] flex-shrink-0" />}
                    </Link>
                  ))}
                </div>
              </div>
            </StaggerItem>

            {/* Société */}
            <StaggerItem variant="fadeUp">
              <div>
                <div className="flex items-center gap-2 mb-5 pb-3 border-b-2 border-[#0A8A43]">
                  <h2 className="text-lg font-bold text-[#1D2939]">{t("rubrics.societe")}</h2>
                  <div className="flex-1" />
                  <Link href="/societe" className="text-xs font-bold text-[#0A8A43] hover:underline">{t("sections.seeAll")}</Link>
                </div>
                {societeArticles[0] && (
                  <Link href={`/article/${societeArticles[0].slug}`} className="group block mb-4">
                    <div className="relative overflow-hidden rounded-lg bg-gray-100 aspect-video mb-3">
                      {societeArticles[0].image && <SafeImage src={societeArticles[0].image} alt="" className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500" />}
                    </div>
                    <h3 className="text-[15px] font-bold text-[#1D2939] leading-snug mb-1.5 group-hover:text-[#0A8A43] transition-colors">
                      {societeArticles[0].title}
                    </h3>
                    <div className="text-xs text-[#667085]">{societeArticles[0].date}</div>
                  </Link>
                )}
                <div className="space-y-3 divide-y divide-gray-100">
                  {societeArticles.slice(1, 4).map((a, i) => (
                    <Link key={i} href={`/article/${a.slug}`} className="flex items-center gap-2 pt-3 first:pt-0 text-sm font-medium text-[#1D2939] hover:text-[#0A8A43] transition-colors leading-snug">
                      <span className="flex-1">{a.title}</span>
                      {a.isPremium && <Crown className="w-3 h-3 text-[#B8960A] flex-shrink-0" />}
                    </Link>
                  ))}
                </div>
              </div>
            </StaggerItem>

            {/* Sports & Culture */}
            <StaggerItem variant="fadeUp">
              <div>
                <div className="flex items-center gap-2 mb-5 pb-3 border-b-2 border-[#0A8A43]">
                  <h2 className="text-lg font-bold text-[#1D2939]">{t("rubrics.sports")} &amp; {t("rubrics.culture")}</h2>
                  <div className="flex-1" />
                  <Link href="/sports" className="text-xs font-bold text-[#0A8A43] hover:underline">{t("sections.seeAll")}</Link>
                </div>
                <div className="space-y-4">
                  {sportsArticles.slice(0, 5).map((a, i) => (
                    <Link key={i} href={`/article/${a.slug}`} className="group flex items-start gap-3 py-3 border-b border-gray-100 last:border-0">
                      <span className="text-3xl font-black text-[#E4E7EC] group-hover:text-[#0A8A43] transition-colors leading-none w-8 text-center flex-shrink-0">
                        {i + 1}
                      </span>
                      <div className="flex-1">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <span className="text-[10px] font-bold tracking-wider text-[#0A8A43]">{a.rubric}</span>
                          {a.isPremium && <PremiumBadge />}
                        </div>
                        <h4 className="text-sm font-bold text-[#1D2939] leading-snug group-hover:text-[#0A8A43] transition-colors">
                          {a.title}
                        </h4>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </StaggerItem>
          </StaggerContainer>
        </section>
      </main>

      {/* Z12: Footer */}
      <ScrollReveal variant="fadeUp">
        <Footer />
      </ScrollReveal>
    </div>
  );
}
