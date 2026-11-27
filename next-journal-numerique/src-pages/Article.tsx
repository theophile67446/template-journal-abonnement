"use client";

import Link from "next/link";
import { usePathname, useParams, useSearchParams } from "next/navigation";
import { useState, useEffect } from "react";
import DailyEditionWidget from "@/components/DailyEditionWidget";
import SafeImage from "@/components/SafeImage";
import {
  Share2, Bookmark, Facebook, Twitter, Linkedin, MessageCircle,
  ChevronRight, Crown,
  CheckCircle2, Eye, Clock, TrendingUp, ArrowLeft, Type, Sun, Moon, Coffee, Settings2, X
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useFavorites } from "@/hooks/useFavorites";
import { ShareButtons } from "@/components/ShareButtons";
import CommentSection from "@/components/CommentSection";
import { useArticle, useArticles } from "@/lib/hooks";
import { useI18n } from "@/i18n/client";
import type { ArticleData } from "@/lib/hooks";
import { useSubscriberSession } from "@/lib/premiumAuth";
import { buildSubscriptionOffersUrl } from "@/lib/abonnementLinks";
import PremiumLoginModal from "@/components/PremiumLoginModal";
import PremiumPaywall from "@/components/PremiumPaywall";
import AdPlaceholder from "@/components/AdPlaceholder";
import { useReadingHistory } from "@/hooks/useReadingHistory";
import { getRecommendedArticles } from "@/lib/recommendations";
import SmartRecommendations from "@/components/SmartRecommendations";
import ArticleBody from "@/components/ArticleBody";
import { excerptFromHtml, truncateHtmlParagraphs } from "@/lib/article-body";
import SponsoredArticleTracker from "@/components/SponsoredArticleTracker";
import SponsoredBadge from "@/components/SponsoredBadge";
import SponsoredOutboundLinks from "@/components/SponsoredOutboundLinks";
import {
  shouldShowSponsoredBadge,
  shouldTrackSponsoredArticle,
  isCurrentlyFeatured,
} from "@/lib/sponsored-display";

function getRubricHref(rubric: string, rubricSlug?: string) {
  if (rubricSlug) return `/${rubricSlug}`;
  const normalized = rubric
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

  const rubricMap: Record<string, string> = {
    politique: "politique",
    economie: "economie",
    societe: "societe",
    regions: "regions",
    international: "international",
    sports: "sports",
    culture: "culture",
    presidentiel: "presidentiel",
  };

  return `/${rubricMap[normalized] || "politique"}`;
}

function PremiumBadge({ size = "sm" }: { size?: "sm" | "md" }) {
  if (size === "md") {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#E8C21A]/15 text-[#B8960A] text-[11px] font-black tracking-widest rounded-lg border border-[#E8C21A]/20 shadow-sm">
        <Crown className="w-3.5 h-3.5" /> ACCÈS PREMIUM
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#E8C21A]/15 text-[#B8960A] text-[9px] font-black tracking-widest rounded-md border border-[#E8C21A]/10">
      <Crown className="w-2.5 h-2.5" /> PREMIUM
    </span>
  );
}


interface ArticleProps {
  initialArticle?: ArticleData | null;
}

export default function Article({ initialArticle }: ArticleProps = {}) {
  const { t, locale } = useI18n();
  const params = useParams<{ slug?: string }>();
  const location = usePathname() ?? "/";
  const searchParams = useSearchParams();
  const {
    canReadPremium,
    subscriber,
    entitlements,
    loading: sessionLoading,
    refetch: refetchSession,
    logout,
  } = useSubscriberSession();
  const [showLoginModal, setShowLoginModal] = useState(false);
  const { isFavorite, toggleFavorite } = useFavorites();
  const [fontSize, setFontSize] = useState<"normal" | "large" | "extra">("normal");
  const [readingTheme, setReadingTheme] = useState<"light" | "sepia" | "dark">("light");
  const [showReadingSettings, setShowReadingSettings] = useState(false);
  const { addToHistory, getTopRubrics } = useReadingHistory();

  const slug = params.slug || "";
  const { data: fetchedArticle, loading } = useArticle(slug);
  const { data: articlePool } = useArticles({ limit: 100 });

  // Prefer server initial data for SSR (full article content in HTML for SEO)
  const article: ArticleData | null = initialArticle ?? fetchedArticle ?? null;

  // Track article + rubric in reading history
  useEffect(() => {
    if (article?.slug) {
      addToHistory({
        articleSlug: article.slug,
        articleTitle: article.title,
        rubricSlug: article.rubric,
        progress: 100,
      });
    }
  }, [article?.slug, article?.title, article?.rubric, addToHistory]);

  // Incrémenter le compteur de vues (fire-and-forget)
  useEffect(() => {
    if (!article?.slug) return;
    fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug: article.slug }),
    }).catch(() => {/* silencieux */});
  }, [article?.slug]);

  // Scroll to top on load
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  if (loading && !article) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <Header />
        <div className="flex-1 flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-[#0A8A43] border-t-transparent rounded-full animate-spin" />
        </div>
        <Footer />
      </div>
    );
  }

  if (!article) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <Header />
        <div className="flex-1 flex flex-col items-center justify-center gap-4 py-20">
          <h2 className="text-2xl font-bold text-[#1D2939]">Article introuvable</h2>
          <p className="text-[#667085]">Cet article n&apos;est pas disponible pour le moment.</p>
          <Link href="/" className="text-[#0A8A43] font-bold hover:underline">← {t("common.backHome")}</Link>
        </div>
        <Footer />
      </div>
    );
  }

  const currentPath =
    location + (searchParams.toString() ? `?${searchParams.toString()}` : "");

  const freeParaCount = 2;
  const showPremiumGate =
    article.isPremium && (sessionLoading || !canReadPremium);

  const paywallVariant = sessionLoading
    ? "loading"
    : !subscriber
      ? "login"
      : "subscribe";

  const hasRichBody = !!article.bodyHtml?.trim();
  const bodyTruncated =
    hasRichBody && showPremiumGate
      ? truncateHtmlParagraphs(article.bodyHtml!, freeParaCount).truncated
      : false;

  const visibleContent = !hasRichBody
    ? showPremiumGate
      ? article.content.slice(0, freeParaCount)
      : article.content
    : [];

  const lockedContent =
    !hasRichBody && showPremiumGate ? article.content.slice(freeParaCount) : [];

  const shareExcerpt = hasRichBody
    ? excerptFromHtml(article.bodyHtml!, 200)
    : (article.content?.[0] ?? article.subtitle ?? "");

  const pool = articlePool ?? [];
  const sameRubricRecommendations = getRecommendedArticles(pool, {
    currentArticle: article,
    limit: 3,
  });

  const personalizedRecommendations = getRecommendedArticles(pool, {
    currentArticle: article,
    topRubrics: getTopRubrics(),
    limit: 3,
  });

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Header />
      {shouldTrackSponsoredArticle(article) && (
          <SponsoredArticleTracker campaignId={article.sponsoredCampaignId!} />
        )}

      <main className="flex-1">
        {/* Breadcrumb */}
        <div className="border-b border-gray-100">
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-3">
            <nav className="flex items-center gap-2 text-xs text-[#667085]">
              <Link href="/" className="hover:text-[#0A8A43] transition-colors">Accueil</Link>
              <ChevronRight className="w-3 h-3" />
              <Link href={getRubricHref(article.rubric, article.rubricSlug)} className="hover:text-[#0A8A43] transition-colors">{article.rubric}</Link>
              <ChevronRight className="w-3 h-3" />
              <span className="text-[#1D2939] font-medium truncate max-w-[200px]">Article {article.isPremium ? "Premium" : ""}</span>
            </nav>
          </div>
        </div>

        {article.isArchived && (
          <div className="bg-amber-50 border-b border-amber-200">
            <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-3">
              <p className="text-sm text-amber-900">
                Contenu archivé — cet article n&apos;apparaît plus dans les listes éditoriales mais reste accessible par lien direct.
              </p>
            </div>
          </div>
        )}

        <article className="max-w-[1280px] mx-auto px-4 lg:px-8 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Main Content */}
            <div className="lg:col-span-8">
              {/* Article Header */}
              <div className="mb-8">
                <div className="flex flex-wrap items-center gap-2 mb-6">
                  <span className="inline-block px-3 py-1 bg-[#066833] text-white text-[11px] font-black tracking-widest rounded uppercase">
                    {article.rubric}
                  </span>
                  {article.isPremium && <PremiumBadge size="md" />}
                  {shouldShowSponsoredBadge(article) && (
                    <SponsoredBadge size="md" {...article} />
                  )}
                {article.isBreaking && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#F21F26] text-white text-[11px] font-bold tracking-wider rounded shadow-sm animate-pulse">⚡ {t("hero.breaking")}</span>
                )}
                {isCurrentlyFeatured(article) && !article.isBreaking && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#1D2939] text-white text-[11px] font-bold tracking-wider rounded">★ {t("hero.featured").toUpperCase()}</span>
                )}
                </div>
                {!article.isPremium && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-gray-100 text-gray-500 text-[11px] font-bold tracking-wider rounded">
                    {t("common.free").toUpperCase()}
                  </span>
                )}
                {locale === "en" && (
                  <div className="flex items-center gap-2 px-4 py-2 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-700 mb-4">
                    <span>ℹ️</span>
                    <span>{t("article.frenchOnly")}</span>
                  </div>
                )}
                <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#1D2939] leading-[1.15] mb-4 font-serif">
                  {article.title}
                </h1>
                <p className="text-lg text-[#475467] leading-relaxed font-serif">
                  {article.subtitle}
                </p>
              </div>

              {/* Author & Meta */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-6 mb-8 border-b border-gray-200">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 bg-[#066833] rounded-full flex items-center justify-center text-white font-bold text-sm">
                    {article.author.avatar}
                  </div>
                  <div>
                    <p className="font-bold text-[#1D2939] text-sm">{article.author.name}</p>
                    <p className="text-xs text-[#667085]">{article.author.bio}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-xs text-[#667085] sm:ml-auto flex-wrap">
                  <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {article.date}</span>
                  <span className="opacity-40">·</span>
                  <span>{article.readTime}</span>
                  <span className="opacity-40">·</span>
                  <span className="flex items-center gap-1"><Eye className="w-3 h-3" /> {article.views} vues</span>
                </div>
              </div>

              {/* Featured Image */}
              <figure className="mb-10">
                <div className="overflow-hidden rounded-lg bg-gray-100 aspect-video lg:aspect-[16/9]">
                  <SafeImage src={article.image} alt="" className="w-full h-full object-cover" />
                </div>
                <figcaption className="text-xs text-[#667085] mt-3 italic pl-4 border-l-2 border-gray-200">
                  {article.imageCaption}
                </figcaption>
              </figure>

              {/* Reading Settings Contextual Toolbar */}
              <div className="relative mb-8">
                <AnimatePresence mode="wait">
                  {!showReadingSettings && (
                    <motion.div 
                      initial={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20, scale: 0.95 }}
                      className="flex items-center gap-4 bg-[#F9FAFB] border border-[#EAECF0] p-4 sm:pr-20 rounded-2xl shadow-sm z-30"
                    >
                      <div className="flex items-center gap-1.5 text-[#1D2939] font-bold text-xs uppercase tracking-wider mr-2">
                        <Settings2 className="w-4 h-4 text-[#0A8A43]" /> Configuration
                      </div>
                      
                      <div className="h-6 w-px bg-gray-200 mx-2 hidden sm:block" />
                      
                      <div className="flex items-center bg-gray-200/50 rounded-lg p-1">
                        {(["normal", "large", "extra"] as const).map((size) => (
                          <button 
                            key={size}
                            onClick={() => setFontSize(size)}
                            className={`px-3 py-1 rounded-md text-sm font-bold transition-all ${fontSize === size ? "bg-white text-[#0A8A43] shadow-sm" : "text-[#667085] hover:text-[#1D2939]"}`}
                          >
                            {size === "normal" ? "A" : size === "large" ? "A+" : "A++"}
                          </button>
                        ))}
                      </div>
                      
                      <div className="h-6 w-px bg-gray-200 mx-2 hidden sm:block" />
                      
                      <div className="flex items-center bg-gray-200/50 rounded-lg p-1">
                        <button onClick={() => setReadingTheme("light")} className={`p-1.5 rounded-md ${readingTheme === "light" ? "bg-white text-orange-500 shadow-sm" : "text-[#667085]"}`}><Sun className="w-4 h-4" /></button>
                        <button onClick={() => setReadingTheme("sepia")} className={`p-1.5 rounded-md ${readingTheme === "sepia" ? "bg-[#F4ECD8] text-[#5F4B32] shadow-sm" : "text-[#667085]"}`}><Coffee className="w-4 h-4" /></button>
                        <button onClick={() => setReadingTheme("dark")} className={`p-1.5 rounded-md ${readingTheme === "dark" ? "bg-[#1D2939] text-white shadow-sm" : "text-[#667085]"}`}><Moon className="w-4 h-4" /></button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="absolute top-1/2 right-0 z-[40] hidden -translate-y-1/2 translate-x-4 sm:flex lg:translate-x-5">
                  <motion.div
                    initial={false}
                    animate={showReadingSettings ? "open" : "closed"}
                    className="relative"
                  >
                    {!showReadingSettings && (
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setShowReadingSettings(true)}
                        className="w-12 h-12 bg-white border-2 border-[#EAECF0] rounded-full shadow-xl flex items-center justify-center text-[#1D2939] hover:border-[#0A8A43] hover:text-[#0A8A43] transition-all overflow-hidden"
                      >
                        <Type className="w-5 h-5" />
                        <motion.div 
                          className="absolute bottom-0 left-0 right-0 h-1 bg-[#0A8A43]"
                          style={{ scaleX: fontSize === "normal" ? 0.3 : fontSize === "large" ? 0.6 : 1 }}
                        />
                      </motion.button>
                    )}

                    <AnimatePresence>
                      {showReadingSettings && (
                        <motion.div 
                          initial={{ opacity: 0, x: 20, scale: 0.8 }}
                          animate={{ opacity: 1, x: 0, scale: 1 }}
                          exit={{ opacity: 0, x: 20, scale: 0.8 }}
                          className="absolute right-0 top-1/2 min-w-[300px] -translate-y-1/2 bg-white border-2 border-[#0A8A43] p-2 rounded-[2rem] shadow-2xl flex items-center gap-1"
                        >
                          <div className="p-2.5 bg-[#F0FFF4] rounded-full text-[#0A8A43]">
                            <Type className="w-5 h-5" />
                          </div>
                          
                          <div className="flex bg-gray-100 rounded-2xl p-1 mx-1">
                            {([["normal", "A"], ["large", "A+"], ["extra", "A++"]] as const).map(([size, label]) => (
                              <button 
                                key={size}
                                onClick={() => setFontSize(size)}
                                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all ${fontSize === size ? "bg-white text-[#0A8A43] shadow-sm" : "text-gray-400 hover:text-gray-600"}`}
                              >
                                {label}
                              </button>
                            ))}
                          </div>

                          <div className="flex bg-gray-100 rounded-2xl p-1 mr-1">
                            <button onClick={() => setReadingTheme("light")} className={`p-2 rounded-xl ${readingTheme === "light" ? "bg-white text-orange-500 shadow-sm" : "text-gray-400"}`}><Sun className="w-4 h-4" /></button>
                            <button onClick={() => setReadingTheme("sepia")} className={`p-2 rounded-xl ${readingTheme === "sepia" ? "bg-[#F4ECD8] text-[#5F4B32] shadow-sm" : "text-gray-400"}`}><Coffee className="w-4 h-4" /></button>
                            <button onClick={() => setReadingTheme("dark")} className={`p-2 rounded-xl ${readingTheme === "dark" ? "bg-[#1D2939] text-white shadow-sm" : "text-gray-400"}`}><Moon className="w-4 h-4" /></button>
                          </div>

                          <button 
                            onClick={() => setShowReadingSettings(false)}
                            className="p-2.5 text-gray-400 hover:text-red-500 transition-colors"
                          >
                            <X className="w-5 h-5" />
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                </div>
              </div>

              <div 
                className={`max-w-[640px] relative transition-all duration-300 rounded-xl ${
                  readingTheme === "sepia" ? "bg-[#F4ECD8] p-8 text-[#5F4B32] shadow-inner" : 
                  readingTheme === "dark" ? "bg-[#121826] p-8 text-gray-200 shadow-inner" : ""
                }`}
              >
                <div className={`${
                  fontSize === "normal" ? "text-[17px] sm:text-lg" :
                  fontSize === "large" ? "text-xl sm:text-2xl" :
                  "text-2xl sm:text-3xl"
                }`}>
                  {hasRichBody ? (
                    <>
                      <ArticleBody
                        html={article.bodyHtml!}
                        theme={readingTheme}
                        fontSize={fontSize}
                        maxParagraphs={showPremiumGate ? freeParaCount : undefined}
                      />
                      {!article.isPremium && !showPremiumGate && (
                        <div className="my-10">
                          <AdPlaceholder format="640×120" placement="article-incontent" className="w-full" />
                        </div>
                      )}
                    </>
                  ) : (
                    visibleContent.map((paragraph, index) => (
                      <div key={index}>
                        <p className={`leading-[1.75] mb-7 font-serif ${
                          readingTheme === "dark" ? "text-gray-300" :
                          readingTheme === "sepia" ? "text-[#5F4B32]" : "text-[#1D2939]"
                        }`}>
                          {index === 0 && (
                            <span className={`text-5xl font-bold float-left mr-3 mt-1 leading-none font-serif ${
                              readingTheme === "sepia" ? "text-[#8C6D46]" : "text-[#066833]"
                            }`}>
                              {paragraph.charAt(0)}
                            </span>
                          )}
                          {index === 0 ? paragraph.slice(1) : paragraph}
                        </p>

                        {!article.isPremium && index === 2 && (
                          <div className="my-10">
                            <AdPlaceholder format="640×120" placement="article-incontent" className="w-full" />
                          </div>
                        )}

                        {!article.isPremium && index === 4 && (
                          <div className="my-10">
                            <AdPlaceholder format="300×250" placement="home-mrec" className="w-full" />
                          </div>
                        )}
                      </div>
                    ))
                  )}

                  {showPremiumGate && (
                      <PremiumPaywall
                        variant={paywallVariant}
                        rubric={article.rubric}
                        currentPath={currentPath}
                        entitlements={entitlements}
                        onOpenLogin={() => setShowLoginModal(true)}
                      />
                    )}

                  {!hasRichBody && !showPremiumGate && article.content.slice(freeParaCount).map((paragraph, index) => (
                    <div key={`locked-${index}`}>
                      <p className={`leading-[1.75] mb-7 font-serif ${
                        readingTheme === "dark" ? "text-gray-300" :
                        readingTheme === "sepia" ? "text-[#5F4B32]" : "text-[#1D2939]"
                      }`}>
                        {paragraph}
                      </p>

                      {index === 1 && (
                        <div className="my-10">
                          <AdPlaceholder format="640×250" placement="article-incontent" variant="box" className="w-full" />
                        </div>
                      )}
                    </div>
                  ))}

                  {shouldTrackSponsoredArticle(article) &&
                    article.outboundLinks &&
                    article.outboundLinks.length > 0 && (
                      <SponsoredOutboundLinks
                        campaignId={article.sponsoredCampaignId!}
                        links={article.outboundLinks}
                      />
                    )}

                  {canReadPremium && article.isPremium && (
                    <div className="mt-4 mb-8 flex items-center gap-2 px-4 py-2.5 bg-[#F0FFF4] border border-[#0A8A43]/20 rounded-lg">
                      <Crown className="w-4 h-4 text-[#0A8A43]" />
                      <span className="text-xs font-bold text-[#0A8A43]">{t("article.premiumTitle")} · {t("nav.account")}</span>
                      {subscriber && (
                        <span className="ml-1 text-[10px] text-[#667085]">{subscriber.name}</span>
                      )}
                      <button onClick={logout} className="ml-auto text-[10px] text-[#667085] hover:text-[#F21F26] transition-colors">
                        {t("nav.logout")}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-10 pt-6 border-t border-gray-200">
                <p className="text-xs font-bold text-[#1D2939] uppercase tracking-wider mb-3">Mots-clés</p>
                <div className="flex flex-wrap gap-2">
                  {article.tags.map((tag) => (
                    <Link key={tag} href={`/recherche?q=${tag}`} className="px-3 py-1.5 bg-[#F2F4F0] text-[#475467] rounded text-xs font-medium hover:bg-gray-200 transition-colors no-underline">
                      {tag}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-gray-200 flex items-center gap-4">
                <ShareButtons
                  title={article.title}
                  url={`/article/${article.slug}`}
                  description={shareExcerpt}
                  rubrique={article.rubric}
                  variant="inline"
                  showLabel={true}
                />
                <button
                  onClick={() => toggleFavorite({
                    id: article.id,
                    title: article.title,
                    rubric: article.rubric,
                    rubricColor: article.rubricColor,
                    isPremium: article.isPremium,
                    date: article.date,
                    author: article.author.name,
                    slug: article.slug,
                    excerpt: shareExcerpt.substring(0, 150) + (shareExcerpt.length > 150 ? "..." : ""),
                    imageUrl: article.image,
                    savedAt: Date.now(),
                  })}
                  className={`ml-auto flex items-center gap-1.5 text-xs font-bold transition-colors bg-transparent border-none cursor-pointer ${
                    isFavorite(article.slug) ? "text-[#E8C21A]" : "text-[#475467] hover:text-[#0A8A43]"
                  }`}
                >
                  <Bookmark className={`w-4 h-4 ${isFavorite(article.slug) ? "fill-current" : ""}`} />
                  {isFavorite(article.slug) ? t("common.pinned") : t("common.save")}
                </button>
              </div>

              <div className="mt-10 bg-[#F8F8F5] rounded-lg p-6 border border-gray-100">
                <div className="flex gap-4">
                  <div className="w-14 h-14 bg-[#066833] rounded-full flex items-center justify-center text-white font-bold flex-shrink-0">
                    {article.author.avatar}
                  </div>
                  <div>
                    <p className="font-bold text-[#1D2939] mb-1">{article.author.name}</p>
                    <p className="text-sm text-[#475467] mb-3">{article.author.bio}. Spécialiste reconnu pour ses analyses approfondies.</p>
                    <Link
                      href={`/recherche?q=${encodeURIComponent(article.author.name)}`}
                      className="text-sm font-bold text-[#0A8A43] hover:underline no-underline"
                    >
                      Voir tous les articles de {article.author.name}
                    </Link>
                  </div>
                </div>
              </div>

              <SmartRecommendations 
                articles={sameRubricRecommendations} 
                title="Dans le même sujet" 
                variant="inline" 
              />
              
              <CommentSection
                articleId={article.id}
                articleTitle={article.title}
                user={subscriber ? { name: subscriber.name, email: subscriber.email } : null}
              />
            </div>

            <aside className="lg:col-span-4">
              <div className="sticky top-20 space-y-8">
                <DailyEditionWidget />

                <Link href="/" className="inline-flex items-center gap-2 text-sm font-bold text-[#0A8A43] hover:text-[#066833] transition-colors mb-2 no-underline">
                  <ArrowLeft className="w-4 h-4" /> {t("common.backHome")}
                </Link>

                {/* Sidebar Article MREC — clé stricte article-sidebar (distinct de rubrique-mrec et home-mrec) */}
                <AdPlaceholder format="300×250" placement="article-sidebar" variant="box" className="w-full" />

                <div className="bg-white rounded-lg border border-gray-200 p-5">
                  <h3 className="text-sm font-black text-[#1D2939] uppercase tracking-wider mb-4 pb-3 border-b border-gray-200 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-[#F21F26]" /> Les plus lus
                  </h3>
                  <div className="space-y-4">
                    {[
                      { title: "MC14 : Le Cameroun prêt à accueillir les délégués", premium: false, slug: "preparations-mc14" },
                      { title: "Assemblée nationale : Prorogation de mandat expliquée", premium: true, slug: "prorogation-mandat" },
                      { title: "Économie : Le FMI revoit la croissance à la hausse", premium: false, slug: "free-economy" },
                      { title: "Sports : Fc Ebolowa confirme sa suprématie", premium: false, slug: "guinness-super-league" },
                    ].map((item, i) => (
                      <Link key={i} href={`/article/${item.slug}`} className="flex items-start gap-3 group no-underline text-inherit">
                        <span className="text-2xl font-black text-[#E4E7EC] group-hover:text-[#0A8A43] transition-colors leading-none w-7 flex-shrink-0">{i + 1}</span>
                        <div>
                          <p className="text-sm font-medium text-[#1D2939] leading-snug group-hover:text-[#0A8A43] transition-colors">{item.title}</p>
                          {item.premium && (
                            <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-[#B8960A] mt-1">
                              <Crown className="w-2.5 h-2.5" /> PREMIUM
                            </span>
                          )}
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>

                <SmartRecommendations 
                  articles={personalizedRecommendations} 
                  title="Recommandé pour vous" 
                  variant="sidebar" 
                />

                <div className="bg-gradient-to-br from-[#066833] to-[#0A8A43] rounded-xl p-5 text-white overflow-hidden relative">
                  <div className="absolute top-0 right-0 w-24 h-24 bg-white/5 rounded-full -translate-y-8 translate-x-8" />
                  <div className="absolute bottom-0 left-0 w-16 h-16 bg-white/5 rounded-full translate-y-6 -translate-x-6" />
                  <div className="relative">
                    <div className="flex items-center gap-1.5 mb-3">
                      <Crown className="w-4 h-4 text-[#E8C21A]" />
                      <span className="text-[10px] font-bold tracking-wider text-green-200">OFFRE INTÉGRALE</span>
                    </div>
                    <h3 className="font-bold text-lg mb-2">Accès illimité</h3>
                    <p className="text-green-100 text-sm mb-4 leading-relaxed">
                      Articles premium + Journal PDF. Tout Cameroon Tribune, partout.
                    </p>
                    <div className="flex items-end gap-1 mb-4">
                      <span className="text-3xl font-black">6 500</span>
                      <span className="text-green-200 text-sm mb-0.5">FCFA/mois</span>
                    </div>
                    <Link href={buildSubscriptionOffersUrl()} className="block text-center px-4 py-2.5 bg-[#F21F26] hover:bg-[#C9171D] text-white font-bold text-sm rounded-lg transition-colors no-underline">
                      {t("footer.links.subscribe")}
                    </Link>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </article>
      </main>

      <Footer />

      <PremiumLoginModal
        open={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        onSuccess={() => refetchSession()}
        articleTitle={article?.title}
        returnPath={currentPath}
      />
    </div>
  );
}
