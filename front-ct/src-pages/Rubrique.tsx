"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useParams, usePathname, useSearchParams, useRouter } from "next/navigation";
import { useState, useEffect, useMemo } from "react";
import DailyEditionWidget from "@/components/DailyEditionWidget";
import { ChevronRight, Grid3X3, List, TrendingUp, Crown, Newspaper, BarChart3, Sparkles } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { RubricFeaturedCard, RubricGridCard, RubricListCard } from "@/components/RubricArticleCard";
import AdPlaceholder from "@/components/AdPlaceholder";
import { useArticles, useRubric, useRubrics } from "@/lib/hooks";
import type { ArticleData as StrapiArticleData, RubricConfig } from "@/lib/hooks";
import { EmptyArticles } from "@/components/EmptyState";
import { buildSubscriptionOffersUrl } from "@/lib/abonnementLinks";
import { useI18n } from "@/i18n/client";

/**
 * PAGE RUBRIQUE DYNAMIQUE — Cameroon Tribune
 * Chaque rubrique a sa propre couleur, sous-rubriques, articles et sidebar.
 * Routes : /politique, /economie, /societe, /regions, /international, /sports, /culture, /presidentiel
 */

const DESKTOP_PAGE_SIZE = 12;
const MOBILE_PAGE_SIZE = 6;
const MIN_DESKTOP_ARTICLES = 13;

type RubricLayoutFamily = "institutionnel" | "data" | "magazine";

const RUBRIC_SLUGS = [
  "politique",
  "economie",
  "societe",
  "regions",
  "international",
  "sports",
  "culture",
  "presidentiel",
] as const;

function rubricSlugFromPathname(pathname: string | null): string | null {
  if (!pathname) return null;
  const segment = pathname.split("/").filter(Boolean)[0];
  return RUBRIC_SLUGS.includes(segment as (typeof RUBRIC_SLUGS)[number])
    ? segment
    : null;
}

const rubricLayoutMap: Record<string, RubricLayoutFamily> = {
  politique: "institutionnel",
  presidentiel: "institutionnel",
  economie: "data",
  international: "data",
  societe: "magazine",
  regions: "magazine",
  sports: "magazine",
  culture: "magazine",
};

function getRubricLayout(slug: string): RubricLayoutFamily {
  return rubricLayoutMap[slug] ?? "magazine";
}

// Color fallbacks per known rubric
const RUBRIC_COLORS: Record<string, { color: string; colorLight: string }> = {
  politique:    { color: "#F21F26", colorLight: "#FEF2F2" },
  presidentiel: { color: "#1D2939", colorLight: "#F2F4F7" },
  economie:     { color: "#1FA9E1", colorLight: "#F0F9FF" },
  international:{ color: "#1FA9E1", colorLight: "#EBF8FF" },
  societe:      { color: "#475467", colorLight: "#F8F9FA" },
  regions:      { color: "#7C3AED", colorLight: "#F5F3FF" },
  sports:       { color: "#D97706", colorLight: "#FFFBEB" },
  culture:      { color: "#9333EA", colorLight: "#FAF5FF" },
};

function fallbackConfig(slug: string): RubricConfig {
  const { color, colorLight } = RUBRIC_COLORS[slug] || { color: "#066833", colorLight: "#F0FFF4" };
  return {
    slug,
    title: slug.charAt(0).toUpperCase() + slug.slice(1),
    description: "",
    color,
    colorLight,
    subRubrics: ["Tout"],
    topArticles: [],
    newsletterTitle: `Newsletter ${slug}`,
    newsletterDesc: "",
    isVisible: true,
    order: 0,
  };
}

// Local card format expected by RubricArticleCard
interface CardArticle {
  id: number;
  listKey: string;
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
  region?: string;
  tags?: string[];
  isSponsored?: boolean;
  sponsoredBadgeActive?: boolean;
}

function toCardArticle(a: StrapiArticleData, index: number): CardArticle {
  return {
    id: parseInt(a.id, 10) || index + 1,
    listKey: a.slug || `article-${a.id}-${index}`,
    slug: a.slug,
    title: a.title,
    excerpt: a.subtitle || (Array.isArray(a.content) && a.content.length > 0 ? a.content[0].slice(0, 200) : ""),
    image: a.image || undefined,
    author: a.author.name,
    date: a.date,
    readTime: a.readTime,
    premium: a.isPremium,
    isFeatured: a.isFeatured,
    subRubric: a.subRubric || "",
    region: a.region || undefined,
    tags: a.tags || [],
    isSponsored: a.isSponsored,
    sponsoredBadgeActive: a.sponsoredBadgeActive,
  };
}

function extendArticlesForDesktop(articles: CardArticle[]): CardArticle[] {
  if (articles.length === 0 || articles.length >= MIN_DESKTOP_ARTICLES) return articles;
  const extended = [...articles];
  let cloneIndex = 1;
  while (extended.length < MIN_DESKTOP_ARTICLES) {
    const base = articles[(extended.length - articles.length) % articles.length];
    extended.push({
      ...base,
      listKey: `${base.listKey}-dossier-${cloneIndex}`,
      id: base.id + 10000 + cloneIndex,
      title: `${base.title} — Dossier ${cloneIndex}`,
    });
    cloneIndex += 1;
  }
  return extended;
}

interface RubriquePageProps {
  rubricSlug?: string;
  initialRubric?: RubricConfig | null;
  initialArticles?: StrapiArticleData[];
  initialRubrics?: RubricConfig[];
}

function RubriqueContent({ rubricSlug, initialRubric, initialArticles, initialRubrics }: RubriquePageProps) {
  const params = useParams() as { rubric?: string };
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { t } = useI18n();
  const detectedSlug =
    rubricSlug || params?.rubric || rubricSlugFromPathname(pathname) || "politique";

  const subParam = searchParams.get("sub");

  const { data: rubricData } = useRubric(detectedSlug);
  // Always fetch ALL articles — filtering is done client-side to avoid
  // API casing mismatches (e.g. "numérique" vs "Numérique" in URL).
  const { data: rawArticles, loading: articlesLoading } = useArticles({
    rubric: detectedSlug,
    limit: 100,
  });
  const { data: allRubrics } = useRubrics();

  // Prefer server-provided initial data for SSR (SEO: content in HTML)
  const config: RubricConfig = initialRubric ?? rubricData ?? fallbackConfig(detectedSlug);
  // rawArticles takes precedence once loaded (and non-empty).
  // initialArticles is the SSR fallback until rawArticles resolves.
  const strapiArticles: StrapiArticleData[] =
    rawArticles && rawArticles.length > 0 ? rawArticles : (initialArticles ?? []);
  const rubricsList = initialRubrics ?? allRubrics ?? [];

  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  // Case-insensitive match: find the canonical sub-rubric name from config.
  // This tolerates URL casing variations (e.g. "numérique" → "Numérique").
  const activeFilter = subParam
    ? (config.subRubrics.find(s => s.toLowerCase() === subParam.toLowerCase()) ?? "Tout")
    : "Tout";

  const handleFilterChange = (sub: string) => {
    const next = new URLSearchParams(searchParams.toString());
    if (sub === "Tout") next.delete("sub");
    else next.set("sub", sub);
    const q = next.toString();
    router.push(q ? `${pathname}?${q}` : pathname);
  };

  const [currentPage, setCurrentPage] = useState(1);
  const [isDesktop, setIsDesktop] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    return window.matchMedia("(min-width: 1024px)").matches;
  });

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const onChange = (event: MediaQueryListEvent) => setIsDesktop(event.matches);
    setIsDesktop(media.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeFilter, detectedSlug]);

  const allArticles: CardArticle[] = useMemo(
    () => strapiArticles.map((a, i) => toCardArticle(a, i)),
    [strapiArticles]
  );

  // Derive topArticles from the most-viewed articles if Strapi doesn't provide them
  const topArticleTitles: string[] = useMemo(() => {
    if (config.topArticles.length > 0) return config.topArticles;
    return strapiArticles.slice(0, 5).map((a) => a.title);
  }, [config.topArticles, strapiArticles]);

  const topArticlesBySlug = useMemo(
    () =>
      strapiArticles.slice(0, 5).map((a) => ({
        title: a.title,
        slug: a.slug,
      })),
    [strapiArticles]
  );

  const filteredArticles = useMemo(() => {
    const base =
      activeFilter === "Tout"
        ? allArticles
        : allArticles.filter((a) => a.subRubric === activeFilter);
    return activeFilter === "Tout" ? extendArticlesForDesktop(base) : base;
  }, [activeFilter, allArticles]);

  const pageSize = isDesktop ? DESKTOP_PAGE_SIZE : MOBILE_PAGE_SIZE;
  const totalPages = Math.max(1, Math.ceil(filteredArticles.length / pageSize));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedArticles = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredArticles.slice(start, start + pageSize);
  }, [currentPage, filteredArticles, pageSize]);

  const layoutFamily = getRubricLayout(detectedSlug);

  // Prefer isFeatured article as the phare; fallback to first article
  const featuredRaw = strapiArticles.find(a => a.isFeatured) ?? strapiArticles[0] ?? null;
  const featuredSlug = featuredRaw?.slug ?? null;
  const featured = featuredRaw ? toCardArticle(featuredRaw, -1) : (paginatedArticles[0] ?? null);

  // "institutionnel" / "magazine" render the phare separately, so exclude it from rest.
  const leadStrip = layoutFamily === "data" ? paginatedArticles.slice(0, 3) : [];
  const rest = layoutFamily === "data"
    ? paginatedArticles.slice(3)
    : paginatedArticles.filter(a => a.slug !== featuredSlug);

  const visiblePages = useMemo(() => {
    const maxButtons = 5;
    let start = Math.max(1, currentPage - 2);
    let end = Math.min(totalPages, start + maxButtons - 1);
    if (end - start + 1 < maxButtons) {
      start = Math.max(1, end - maxButtons + 1);
    }
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  }, [currentPage, totalPages]);

  // Sidebar: autres rubriques
  const otherRubrics = useMemo(
    () => rubricsList.filter((r) => r.slug !== detectedSlug),
    [rubricsList, detectedSlug]
  );

  // Loading
  if (articlesLoading && allArticles.length === 0) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <p className="text-[#667085] text-sm">{t("rubrique.loading")}</p>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Header />

      <main className="flex-1">
        {/* Rubric Banner */}
        <div className="border-b-4" style={{ borderColor: config.color }}>
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-6 lg:py-8">
            <nav className="flex items-center gap-2 text-xs text-[#667085] mb-3">
              <Link href="/" className="hover:text-[#0A8A43] transition-colors">{t("rubrique.home")}</Link>
              <ChevronRight className="w-3 h-3" />
              <span className="font-bold" style={{ color: config.color }}>{config.title}</span>
            </nav>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-1.5 h-8 rounded-full" style={{ backgroundColor: config.color }} />
              <h1 className="text-3xl sm:text-4xl font-black text-[#1D2939]">{config.title}</h1>
            </div>
            <p className="text-[#475467] mt-2 text-sm max-w-2xl leading-relaxed">{config.description}</p>
          </div>
        </div>

        {/* Sub-Rubric Filters & Controls */}
        <div className="border-b border-gray-200 bg-[#F8F8F5]">
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8">
            <div className="flex items-center justify-between py-3 gap-4 overflow-x-auto">
              <div className="flex items-center gap-1.5 flex-shrink-0">
                {config.subRubrics.map((f) => (
                  <button
                    key={f}
                    onClick={() => handleFilterChange(f)}
                    className="px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap"
                    style={{
                      backgroundColor: activeFilter === f ? config.color : "transparent",
                      color: activeFilter === f ? "white" : "#475467",
                    }}
                  >
                    {f === "Tout" ? t("rubrique.all") : f}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <button onClick={() => setViewMode("grid")} className={`p-1.5 rounded-lg transition-colors ${viewMode === "grid" ? "bg-gray-200" : "hover:bg-gray-100"}`}>
                  <Grid3X3 className="w-4 h-4 text-[#475467]" />
                </button>
                <button onClick={() => setViewMode("list")} className={`p-1.5 rounded-lg transition-colors ${viewMode === "list" ? "bg-gray-200" : "hover:bg-gray-100"}`}>
                  <List className="w-4 h-4 text-[#475467]" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Main Content */}
            <div className="lg:col-span-8">
              {layoutFamily === "institutionnel" && (
                <>
                  {featured && (
                    <RubricFeaturedCard
                      article={featured}
                      rubricSlug={detectedSlug}
                      rubricColor={config.color}
                      rubricTitle={config.title}
                    />
                  )}

                  <div className="border-t border-gray-200 pt-6 grid grid-cols-1 xl:grid-cols-2 gap-6">
                    <div>
                      <h2 className="text-xs font-black uppercase tracking-[0.18em] text-[#667085] mb-3 flex items-center gap-2">
                        <Crown className="w-4 h-4" style={{ color: config.color }} />
                        {t("rubrique.latestDecisions")}
                      </h2>
                      <div className="divide-y divide-gray-100 border border-gray-100 rounded-xl px-4">
                        {rest.slice(0, 4).map((a) => (
                          <RubricListCard
                            key={a.listKey}
                            article={a}
                            rubricSlug={detectedSlug}
                            rubricColor={config.color}
                            rubricTitle={config.title}
                          />
                        ))}
                      </div>
                    </div>

                    <div>
                      <h2 className="text-xs font-black uppercase tracking-[0.18em] text-[#667085] mb-3">{t("rubrique.currentDossiers")}</h2>
                      <div className="grid grid-cols-1 gap-5">
                        {rest.slice(4).map((a) => (
                          <RubricGridCard
                            key={a.listKey}
                            article={a}
                            rubricSlug={detectedSlug}
                            rubricColor={config.color}
                            rubricTitle={config.title}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              )}

              {layoutFamily === "data" && (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {leadStrip.map((a) => (
                      <RubricGridCard
                        key={a.listKey}
                        article={a}
                        rubricSlug={detectedSlug}
                        rubricColor={config.color}
                        rubricTitle={config.title}
                      />
                    ))}
                  </div>


                  <div className="mt-6 border-t border-gray-200 pt-6">
                    {paginatedArticles.length === 0 && (
                      <p className="text-center text-[#667085] py-10">{t("rubrique.noArticles")}</p>
                    )}
                    {viewMode === "grid" ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        {rest.map((a) => (
                          <RubricGridCard
                            key={a.listKey}
                            article={a}
                            rubricSlug={detectedSlug}
                            rubricColor={config.color}
                            rubricTitle={config.title}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="divide-y divide-gray-100">
                        {rest.map((a) => (
                          <RubricListCard
                            key={a.listKey}
                            article={a}
                            rubricSlug={detectedSlug}
                            rubricColor={config.color}
                            rubricTitle={config.title}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}

              {layoutFamily === "magazine" && (
                <>
                  {featured && (
                    <RubricFeaturedCard
                      article={featured}
                      rubricSlug={detectedSlug}
                      rubricColor={config.color}
                      rubricTitle={config.title}
                    />
                  )}

                  <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                    {rest.slice(0, 2).map((a) => (
                      <Link key={a.listKey} href={a.slug ? `/article/${a.slug}` : "#"} className="rounded-xl border border-gray-200 p-4 hover:bg-gray-50 transition-colors">
                        <p className="text-[11px] uppercase tracking-[0.14em] mb-1" style={{ color: config.color }}>{a.subRubric === "Tout" ? t("rubrique.all") : (a.subRubric ?? config.title)}</p>
                        <h2 className="text-base font-black text-[#1D2939] leading-snug">{a.title}</h2>
                        <p className="text-xs text-[#667085] mt-1">{a.author} · {a.readTime}</p>
                      </Link>
                    ))}
                  </div>

                  <div className="mt-6 border-t border-gray-200 pt-6">
                    {rest.slice(2).length === 0 && (
                      <p className="text-center text-[#667085] py-10">{t("rubrique.noArticles")}</p>
                    )}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {rest.slice(2).map((a, idx) => (
                        <div key={a.listKey} className={idx % 4 === 0 ? "md:col-span-2" : "md:col-span-1"}>
                          <RubricGridCard
                            article={a}
                            rubricSlug={detectedSlug}
                            rubricColor={config.color}
                            rubricTitle={config.title}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}


              {/* Pagination */}
              {totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-1.5 flex-wrap">
                  <button
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="px-3 h-9 rounded-lg text-sm font-medium text-[#475467] hover:bg-gray-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {t("rubrique.pagination.prev")}
                  </button>

                  {visiblePages[0] > 1 && (
                    <>
                      <button
                        onClick={() => setCurrentPage(1)}
                        className="w-9 h-9 rounded-lg text-sm font-medium text-[#475467] hover:bg-gray-100 transition-colors"
                      >
                        1
                      </button>
                      {visiblePages[0] > 2 && <span className="px-1 text-[#667085]">...</span>}
                    </>
                  )}

                  {visiblePages.map((n) => (
                    <button
                      key={n}
                      onClick={() => setCurrentPage(n)}
                      className={`w-9 h-9 rounded-lg text-sm transition-colors ${n === currentPage ? "text-white font-bold" : "font-medium text-[#475467] hover:bg-gray-100"
                        }`}
                      style={n === currentPage ? { backgroundColor: config.color } : {}}
                    >
                      {n}
                    </button>
                  ))}

                  {visiblePages[visiblePages.length - 1] < totalPages && (
                    <>
                      {visiblePages[visiblePages.length - 1] < totalPages - 1 && (
                        <span className="px-1 text-[#667085]">...</span>
                      )}
                      <button
                        onClick={() => setCurrentPage(totalPages)}
                        className="w-9 h-9 rounded-lg text-sm font-medium text-[#475467] hover:bg-gray-100 transition-colors"
                      >
                        {totalPages}
                      </button>
                    </>
                  )}

                  <button
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="ml-1 px-3 h-9 rounded-lg text-sm font-medium text-[#475467] hover:bg-gray-100 transition-colors flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {t("rubrique.pagination.next")} <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            <aside className="lg:col-span-4">
              <div className="sticky top-20 space-y-8">
                {/* PDF Edition of the Day - PERSISTENT */}
                <DailyEditionWidget />


                    {layoutFamily === "magazine" && (
                  <div className="rounded-xl border border-gray-200 p-5">
                    <h3 className="text-sm font-black text-[#1D2939] uppercase tracking-wider mb-4 pb-3 border-b border-gray-200 flex items-center gap-2">
                      <Sparkles className="w-4 h-4" style={{ color: config.color }} />
                      {t("rubrique.dontMiss")}
                    </h3>
                    <div className="space-y-2">
                      {topArticlesBySlug.slice(0, 3).map((item) => (
                        <Link key={item.slug || item.title} href={item.slug ? `/article/${item.slug}` : "#"} className="block rounded-lg border border-gray-100 px-3 py-2 text-sm font-medium text-[#344054] hover:bg-gray-50 transition-colors">
                          {item.title}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {/* Newsletter */}
                <div className="rounded-xl p-5 border border-gray-100" style={{ backgroundColor: config.colorLight }}>
                  <h3 className="text-sm font-black text-[#1D2939] uppercase tracking-wider mb-2">{config.newsletterTitle}</h3>
                  <p className="text-xs text-[#475467] mb-4">{config.newsletterDesc}</p>
                  <form className="space-y-2" onSubmit={(e) => e.preventDefault()}>
                    <input type="email" placeholder={t("rubrique.newsletterPlaceholder")} className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2" style={{ "--tw-ring-color": config.color } as React.CSSProperties} />
                    <button type="submit" className="w-full py-2.5 text-white text-sm font-bold rounded-lg transition-colors hover:opacity-90" style={{ backgroundColor: config.color }}>
                      {t("rubrique.newsletterBtn")}
                    </button>
                  </form>
                </div>

                {/* Ad Space — Rubrique sidebar MREC (300×250). 
                    Utilise "rubrique-mrec" (si package dédié) ou compat "home-mrec"/"mrec" des packages existants
                    pour que les pubs enregistrées pour "Pavé MREC" apparaissent ici au lieu du cadre vide "Espace Publicitaire". */}
                <AdPlaceholder format="300×250" placement="rubrique-mrec" variant="box" className="w-full" />

                {/* Ad Space — Skyscraper Latéral (300x600) for the "Skyscraper Latéral" package */}
                <AdPlaceholder format="300×600" placement="sidebar-skyscraper" variant="vertical" className="w-full" />

                {/* Les plus lus */}
                <div className="bg-white rounded-xl border border-gray-200 p-5">
                  <h3 className="text-sm font-black text-[#1D2939] uppercase tracking-wider mb-4 pb-3 border-b border-gray-200 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4" style={{ color: config.color }} />
                    {t("rubrique.mostRead", { title: config.title })}
                  </h3>
                  <div className="space-y-4">
                    {topArticlesBySlug.map((item, i: number) => (
                      <Link key={item.slug || i} href={item.slug ? `/article/${item.slug}` : "#"} className="flex items-start gap-3 group">
                        <span className="text-2xl font-black leading-none w-7 flex-shrink-0 transition-colors" style={{ color: "#E4E7EC" }}
                          onMouseEnter={(e) => (e.currentTarget.style.color = config.color)}
                          onMouseLeave={(e) => (e.currentTarget.style.color = "#E4E7EC")}
                        >{i + 1}</span>
                        <p
                          className="text-sm font-medium text-[#1D2939] leading-snug transition-colors"
                          onMouseEnter={(e) => (e.currentTarget.style.color = config.color)}
                          onMouseLeave={(e) => (e.currentTarget.style.color = "#1D2939")}
                        >
                          {item.title}
                        </p>
                      </Link>
                    ))}
                  </div>
                </div>

                {/* Other Rubrics */}
                <div className="bg-white rounded-xl border border-gray-200 p-5">
                  <h3 className="text-sm font-black text-[#1D2939] uppercase tracking-wider mb-4 pb-3 border-b border-gray-200 flex items-center gap-2">
                    <Newspaper className="w-4 h-4 text-[#667085]" />
                    {t("rubrique.otherRubrics")}
                  </h3>
                  <div className="space-y-1.5">
                    {otherRubrics.length > 0
                      ? otherRubrics.map((r) => (
                        <Link key={r.slug} href={`/${r.slug}`} className="flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors group">
                          <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: r.color }} />
                          <span className="text-sm font-medium text-[#475467] group-hover:text-[#1D2939] transition-colors">{r.title}</span>
                          <ChevronRight className="w-3 h-3 text-gray-300 ml-auto" />
                        </Link>
                      ))
                      : Object.entries(RUBRIC_COLORS)
                          .filter(([slug]) => slug !== detectedSlug)
                          .map(([slug, colors]) => (
                        <Link key={slug} href={`/${slug}`} className="flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors group">
                          <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: colors.color }} />
                          <span className="text-sm font-medium text-[#475467] group-hover:text-[#1D2939] transition-colors capitalize">{slug}</span>
                          <ChevronRight className="w-3 h-3 text-gray-300 ml-auto" />
                        </Link>
                      ))
                    }
                  </div>
                </div>

                {/* Abonnement CTA */}
                <div className="rounded-xl p-5 text-white relative overflow-hidden" style={{ background: `linear-gradient(135deg, ${config.color}, #066833)` }}>
                  <div className="absolute top-0 right-0 w-24 h-24 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/3" />
                  <h3 className="font-bold text-lg mb-2 relative">{t("rubrique.premiumTitle")}</h3>
                  <p className="text-white/80 text-sm mb-4 relative">{t("rubrique.premiumDesc", { title: config.title })}</p>
                  <Link href={buildSubscriptionOffersUrl()} className="relative block text-center px-4 py-2.5 bg-[#F21F26] hover:bg-[#C9171D] text-white font-bold text-sm rounded-lg transition-colors">
                    {t("rubrique.premiumBtn", { price: "26 250" })}
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

function RubriqueLoading() {
  // Use a simple loading text, or we could use I18n but it's outside. We can keep it simple.
  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Header />
      <div className="flex-1 flex items-center justify-center py-24 text-[#667085]">Chargement…</div>
      <Footer />
    </div>
  );
}

export default function Rubrique(props: RubriquePageProps) {
  return (
    <Suspense fallback={<RubriqueLoading />}>
      <RubriqueContent {...props} />
    </Suspense>
  );
}
