"use client";

import { useState, useEffect, useCallback } from "react";
import { useI18n } from "@/i18n/client";
import type { Locale } from "@/i18n/config";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Zap, Clock, ChevronDown, RefreshCw, ArrowLeft } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL ?? "";
const PAGE_SIZE  = 20;

// ── Helpers ────────────────────────────────────────────────────────────────────

function formatHHMM(dateStr?: string | null, locale: Locale = "fr"): string {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "—";
  if (locale === "en") {
    const h = d.getHours();
    const m = String(d.getMinutes()).padStart(2, "0");
    return `${h % 12 || 12}:${m} ${h >= 12 ? "PM" : "AM"}`;
  }
  return `${String(d.getHours()).padStart(2, "0")}h${String(d.getMinutes()).padStart(2, "0")}`;
}

function formatDayLabel(dateStr?: string | null): string {
  if (!dateStr) return "Non daté";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "Non daté";
  const today     = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  // Note: ces labels seront traduits via t() dans le composant, ici on retourne la clé de date
  if (d.toDateString() === today.toDateString())     return "__TODAY__";
  if (d.toDateString() === yesterday.toDateString()) return "__YESTERDAY__";
  return d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

function getDayKey(dateStr?: string | null): string {
  if (!dateStr) return "unknown";
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? "unknown" : d.toDateString();
}

// ── Types ──────────────────────────────────────────────────────────────────────

interface RawArticle {
  id:            number;
  documentId:    string;
  slug:          string;
  title:         string;
  subtitle?:     string;
  publishedDate?: string;
  isBreaking?:   boolean;
  isPremium?:    boolean;
  rubric?:       { title?: string; name?: string };
}

// ── Fetch ──────────────────────────────────────────────────────────────────────

async function fetchArticles(page: number): Promise<{ data: RawArticle[]; total: number }> {
  try {
    const res = await fetch(
      `${STRAPI_URL}/api/articles` +
      `?filters[$or][0][isArchived][$null]=true&filters[$or][1][isArchived][$eq]=false` +
      `&sort[0]=publishedDate:desc` +
      `&pagination[page]=${page}` +
      `&pagination[pageSize]=${PAGE_SIZE}` +
      `&populate[0]=rubric` +
      `&fields[0]=slug&fields[1]=title&fields[2]=subtitle` +
      `&fields[3]=publishedDate&fields[4]=isBreaking&fields[5]=isPremium`
    );
    if (!res.ok) return { data: [], total: 0 };
    const json = await res.json();
    return { data: json.data ?? [], total: json.meta?.pagination?.total ?? 0 };
  } catch {
    return { data: [], total: 0 };
  }
}

// ── Composant principal ────────────────────────────────────────────────────────

export default function EnContinu() {
  const { t, locale } = useI18n();
  const router = useRouter();

  const [articles,     setArticles]     = useState<RawArticle[]>([]);
  const [page,         setPage]         = useState(1);
  const [total,        setTotal]        = useState(0);
  const [loading,      setLoading]      = useState(true);
  const [loadingMore,  setLoadingMore]  = useState(false);
  const [lastRefresh,  setLastRefresh]  = useState(new Date());

  // Chargement initial
  useEffect(() => {
    setLoading(true);
    fetchArticles(1).then(({ data, total }) => {
      setArticles(data);
      setTotal(total);
      setPage(1);
      setLoading(false);
    });
  }, []);

  // Auto-refresh page 1 toutes les 60s — insère les nouveaux en tête
  useEffect(() => {
    const id = setInterval(async () => {
      const { data, total: newTotal } = await fetchArticles(1);
      setArticles(prev => {
        const existingIds = new Set(prev.map(a => a.documentId));
        const newItems    = data.filter(a => !existingIds.has(a.documentId));
        return newItems.length > 0 ? [...newItems, ...prev] : prev;
      });
      setTotal(newTotal);
      setLastRefresh(new Date());
    }, 60_000);
    return () => clearInterval(id);
  }, []);

  // Charger plus
  const loadMore = useCallback(async () => {
    const nextPage = page + 1;
    setLoadingMore(true);
    const { data } = await fetchArticles(nextPage);
    setArticles(prev => [...prev, ...data]);
    setPage(nextPage);
    setLoadingMore(false);
  }, [page]);

  // Regroupement par jour
  const grouped = articles.reduce<Record<string, { label: string; items: RawArticle[] }>>((acc, a) => {
    const key   = getDayKey(a.publishedDate);
    const label = formatDayLabel(a.publishedDate);
    if (!acc[key]) acc[key] = { label, items: [] };
    acc[key].items.push(a);
    return acc;
  }, {});

  const hasMore = articles.length < total;

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      {/* En-tête de page */}
      <section className="bg-white border-b border-gray-100 pt-8 pb-6">
        <div className="max-w-[800px] mx-auto px-4 lg:px-8">
          <Link href="/" className="inline-flex items-center gap-1.5 text-[12px] text-gray-400 hover:text-[#0A8A43] mb-5 transition-colors">
            <ArrowLeft size={13} /> {t("nav.home")}
          </Link>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-2.5 h-2.5 bg-[#F21F26] rounded-full animate-pulse flex-shrink-0" />
            <h1 className="text-2xl font-black text-[#1D2939] uppercase tracking-wider">{t("enContinu.title")}</h1>
            <div className="flex-1 h-px bg-gray-200" />
            <div className="flex items-center gap-1.5 text-[11px] text-gray-400 flex-shrink-0">
              <RefreshCw size={11} />
              <span>
                {lastRefresh.toLocaleDateString("fr-FR") === new Date().toLocaleDateString("fr-FR")
                  ? t("enContinu.updatedAt", { time: formatHHMM(lastRefresh.toISOString(), locale) })
                  : t("enContinu.autoRefresh")}
              </span>
            </div>
          </div>
          <p className="text-sm text-gray-500">
            {t("enContinu.subtitle")}
          </p>
        </div>
      </section>

      {/* Fil d'articles */}
      <main className="max-w-[800px] mx-auto px-4 lg:px-8 py-8">
        {loading ? (
          <div className="space-y-1">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="animate-pulse flex gap-4 py-4 border-b border-gray-100 bg-white px-5 rounded-xl mb-1">
                <div className="w-9 h-4 bg-gray-200 rounded flex-shrink-0 mt-1" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 bg-gray-200 rounded w-1/4" />
                  <div className="h-4 bg-gray-200 rounded w-3/4" />
                </div>
              </div>
            ))}
          </div>
        ) : articles.length === 0 ? (
          <div className="text-center py-20 text-gray-400">
            <Zap size={32} className="mx-auto mb-4 opacity-30" />
            <p className="text-sm">{t("enContinu.noArticles")}</p>
          </div>
        ) : (
          <div className="space-y-8">
            {Object.entries(grouped).map(([key, { label, items }]) => (
              <div key={key}>
                {/* Header du groupe jour */}
                <div className="flex items-center gap-3 mb-3 sticky top-[60px] bg-gray-50 py-2 z-10">
                  <div className="flex items-center gap-2">
                    <Clock size={13} className="text-[#0A8A43] flex-shrink-0" />
                    <h2 className="text-[11px] font-black text-[#1D2939] uppercase tracking-widest capitalize">
                      {label === "__TODAY__" ? t("enContinu.today") : label === "__YESTERDAY__" ? t("enContinu.yesterday") : label}
                    </h2>
                  </div>
                  <div className="flex-1 h-px bg-gray-200" />
                  <span className="text-[10px] text-gray-400 flex-shrink-0">
                    {t("enContinu.articleCount", { count: items.length })}
                  </span>
                </div>

                {/* Articles du jour */}
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                  {items.map((article, i) => {
                    const rubricName = (article.rubric?.title || article.rubric?.name || "").toUpperCase();
                    return (
                      <Link
                        key={article.documentId}
                        href={`/article/${article.slug}`}
                        className={`group flex items-start gap-4 px-5 py-4 hover:bg-gray-50 transition-colors ${
                          i < items.length - 1 ? "border-b border-gray-50" : ""
                        }`}
                      >
                        {/* Heure */}
                        <time
                          dateTime={article.publishedDate ?? ""}
                          className="text-[12px] font-black text-[#F21F26] tabular-nums flex-shrink-0 w-10 mt-0.5"
                        >
                          {formatHHMM(article.publishedDate, locale)}
                        </time>

                        {/* Contenu */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                            {rubricName && (
                              <span className="text-[10px] font-black text-[#667085] uppercase tracking-wider">
                                {rubricName}
                              </span>
                            )}
                            {article.isBreaking && (
                              <span
                                className="px-1.5 py-0 bg-[#F21F26] text-white text-[8px] font-black rounded uppercase tracking-wider"
                                aria-label="Breaking news"
                              >
                                {t("hero.breaking")}
                              </span>
                            )}
                            {article.isPremium && (
                              <span className="px-1.5 py-0 bg-amber-400 text-amber-900 text-[8px] font-black rounded uppercase tracking-wider">
                                {t("hero.premium")}
                              </span>
                            )}
                          </div>
                          <h3 className="text-[14px] font-semibold text-[#1D2939] leading-snug group-hover:text-[#0A8A43] transition-colors line-clamp-2">
                            {article.title}
                          </h3>
                          {article.subtitle && (
                            <p className="text-[12px] text-[#667085] mt-0.5 line-clamp-1 hidden sm:block">
                              {article.subtitle}
                            </p>
                          )}
                        </div>

                        <Zap size={13} className="text-gray-200 group-hover:text-[#0A8A43] transition-colors flex-shrink-0 mt-1" />
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* Charger plus */}
            {hasMore && (
              <div className="text-center pt-2 pb-4">
                <button
                  type="button"
                  onClick={loadMore}
                  disabled={loadingMore}
                  className="inline-flex items-center gap-2 px-8 py-3 bg-white border border-gray-200 text-[#1D2939] font-bold text-sm rounded-xl hover:border-[#0A8A43] hover:text-[#0A8A43] transition-colors disabled:opacity-50"
                >
                  {loadingMore
                    ? <><RefreshCw size={14} className="animate-spin" /> {t("enContinu.loading")}</>
                    : <><ChevronDown size={14} /> {t("enContinu.loadMore", { count: PAGE_SIZE })}</>}
                </button>
                <p className="text-[11px] text-gray-400 mt-2">
                  {t("enContinu.displayed", { shown: articles.length, total })}
                </p>
              </div>
            )}

            {!hasMore && articles.length > 0 && (
              <p className="text-center text-[12px] text-gray-400 py-4 border-t border-gray-100">
                {t("enContinu.allLoaded")}
              </p>
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
