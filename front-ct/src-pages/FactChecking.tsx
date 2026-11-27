"use client";

import { useState, useMemo } from "react";
import { useFactChecks } from "@/lib/hooks";
import {
  Search, CheckCircle, XCircle, AlertCircle, AlertTriangle,
  HelpCircle, Calendar, ChevronRight, ShieldCheck, Info,
  Share2, Send, MessageSquare, Filter, X, ExternalLink
} from "lucide-react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { useI18n } from "@/i18n/client";

// ─── Types ───────────────────────────────────────────────────────────────────

type Verdict =
  | "Vrai"
  | "Faux"
  | "Trompeur"
  | "Incomplet"
  | "Impossible à vérifier";

interface Source {
  label: string;
  url?: string;
}

interface FactCheck {
  id: string;
  claim: string;
  verdict: Verdict;
  summary: string;
  explanation: string;
  date: string;
  tags: string[];
  image: string;
  sources: Source[];
}

// ─── Mapping depuis Strapi ────────────────────────────────────────────────────

const STRAPI_BASE =
  typeof window === "undefined"
    ? process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337"
    : (window as any).__NEXT_PUBLIC_STRAPI_URL ||
      process.env.NEXT_PUBLIC_STRAPI_URL ||
      "http://localhost:1337";

function resolveUrl(m: any): string {
  if (!m) return "";
  const url =
    m?.url || m?.attributes?.url || m?.data?.url || m?.data?.attributes?.url;
  if (!url) return "";
  return url.startsWith("http") ? url : `${STRAPI_BASE}${url}`;
}

const VERDICT_MAP: Record<string, Verdict> = {
  vrai: "Vrai",
  faux: "Faux",
  trompeur: "Trompeur",
  incomplet: "Incomplet",
  "impossible-a-verifier": "Impossible à vérifier",
  // rétrocompatibilité anciens enums
  "en-contexte": "Incomplet",
  "non-verifie": "Impossible à vérifier",
  imprecis: "Trompeur",
};

function mapFactCheck(item: any): FactCheck {
  const rawVerdict = (item.verdict || "").toLowerCase().trim();
  const verdict: Verdict = VERDICT_MAP[rawVerdict] ?? "Impossible à vérifier";

  const rawSources = Array.isArray(item.sources) ? item.sources : [];
  const sources: Source[] = rawSources.map((s: any) =>
    typeof s === "string"
      ? { label: s }
      : { label: s.label || s.name || String(s), url: s.url }
  );

  return {
    id: item.slug || String(item.id),
    claim: item.claim || "",
    verdict,
    summary: item.summary || "",
    explanation:
      typeof item.explanation === "string"
        ? item.explanation
        : item.explanation?.blocks
            ?.map((b: any) =>
              (b.children ?? []).map((c: any) => c.text ?? "").join("")
            )
            .join("\n\n") || "",
    date: item.publishedDate
      ? new Date(item.publishedDate).toLocaleDateString("fr-FR", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      : "",
    tags: Array.isArray(item.tags) ? item.tags : [],
    image: resolveUrl(item.image),
    sources,
  };
}

// ─── Verdict config ───────────────────────────────────────────────────────────

const VERDICT_CONFIG: Record<
  Verdict,
  {
    bg: string;
    text: string;
    border: string;
    dot: string;
    icon: React.ReactNode;
    shortLabel: string;
  }
> = {
  Vrai: {
    bg: "bg-green-50",
    text: "text-green-700",
    border: "border-green-200",
    dot: "bg-green-500",
    icon: <CheckCircle className="w-4 h-4" />,
    shortLabel: "Vrai",
  },
  Faux: {
    bg: "bg-red-50",
    text: "text-red-700",
    border: "border-red-200",
    dot: "bg-red-500",
    icon: <XCircle className="w-4 h-4" />,
    shortLabel: "Faux",
  },
  Trompeur: {
    bg: "bg-orange-50",
    text: "text-orange-700",
    border: "border-orange-200",
    dot: "bg-orange-500",
    icon: <AlertCircle className="w-4 h-4" />,
    shortLabel: "Trompeur",
  },
  Incomplet: {
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-200",
    dot: "bg-amber-400",
    icon: <AlertTriangle className="w-4 h-4" />,
    shortLabel: "Incomplet",
  },
  "Impossible à vérifier": {
    bg: "bg-gray-100",
    text: "text-gray-600",
    border: "border-gray-200",
    dot: "bg-gray-400",
    icon: <HelpCircle className="w-4 h-4" />,
    shortLabel: "Non vérifiable",
  },
};

// ─── Components ───────────────────────────────────────────────────────────────

function VerdictBadge({
  verdict,
  large = false,
}: {
  verdict: Verdict;
  large?: boolean;
}) {
  const { t } = useI18n();
  const cfg = VERDICT_CONFIG[verdict];
  
  const keyMap: Record<Verdict, string> = {
    "Vrai": "vrai",
    "Faux": "faux",
    "Trompeur": "trompeur",
    "Incomplet": "incomplet",
    "Impossible à vérifier": "impossible"
  };
  const shortKeyMap: Record<Verdict, string> = {
    ...keyMap,
    "Impossible à vérifier": "impossibleShort"
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 border font-black uppercase tracking-wider rounded-full shadow-sm
        ${large ? "px-5 py-2 text-sm" : "px-3 py-1 text-[10px]"}
        ${cfg.bg} ${cfg.text} ${cfg.border}`}
    >
      {cfg.icon}
      {large ? t(`factCheck.verdict.${keyMap[verdict]}` as any) : t(`factCheck.verdict.${shortKeyMap[verdict]}` as any)}
    </span>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

type FilterValue = Verdict | "All";

const FILTER_OPTIONS: { id: FilterValue; label: string }[] = [
  { id: "All", label: "Tous les dossiers" },
  { id: "Vrai", label: "Vérifié — Vrai" },
  { id: "Faux", label: "Vérifié — Faux" },
  { id: "Trompeur", label: "Trompeur" },
  { id: "Incomplet", label: "Incomplet" },
  { id: "Impossible à vérifier", label: "Non vérifiable" },
];

export default function FactChecking() {
  const { t } = useI18n();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterValue>("All");
  const [selectedFC, setSelectedFC] = useState<FactCheck | null>(null);
  const [isReporting, setIsReporting] = useState(false);
  const [reportSuccess, setReportSuccess] = useState(false);

  const { data: rawData } = useFactChecks();
  const factChecks: FactCheck[] = useMemo(
    () => (rawData || []).map(mapFactCheck),
    [rawData]
  );

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return factChecks.filter((fc) => {
      const matchesSearch =
        !search ||
        fc.claim.toLowerCase().includes(q) ||
        fc.summary.toLowerCase().includes(q) ||
        fc.tags.some((t) => t.toLowerCase().includes(q));
      const matchesFilter = filter === "All" || fc.verdict === filter;
      return matchesSearch && matchesFilter;
    });
  }, [factChecks, search, filter]);

  const countByVerdict = useMemo(() => {
    const counts: Partial<Record<Verdict, number>> = {};
    for (const fc of factChecks) {
      counts[fc.verdict] = (counts[fc.verdict] ?? 0) + 1;
    }
    return counts;
  }, [factChecks]);

  const handleReport = (e: React.FormEvent) => {
    e.preventDefault();
    setReportSuccess(true);
    setTimeout(() => {
      setReportSuccess(false);
      setIsReporting(false);
    }, 3000);
  };

  return (
    <div className="min-h-screen bg-[#F0F2F5]">
      <Header />

      {/* ── HERO ── */}
      <section className="bg-white border-b relative overflow-hidden pt-16 pb-24">
        <div className="absolute top-0 right-0 w-1/2 h-full bg-[#F21F26]/5 -skew-x-12 transform origin-top-right pointer-events-none" />
        <div className="max-w-[1280px] mx-auto px-4 lg:px-8 relative z-10">
          <div className="flex flex-col lg:flex-row items-center gap-12">
            <div className="lg:w-7/12">
              <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }}>
                <Link href="/" className="inline-flex items-center gap-2 px-4 py-1.5 bg-[#F21F26]/10 text-[#F21F26] rounded-full text-xs font-black mb-6 border border-[#F21F26]/20 shadow-sm hover:bg-[#F21F26]/20 transition-colors">
                  <ShieldCheck className="w-4 h-4" />
                  {t("factCheck.hero.service")}
                </Link>
                <h1 className="text-4xl md:text-6xl font-black text-[#1D2939] mb-6 leading-tight" style={{ fontFamily: "'Merriweather', serif" }}>
                  {t("factCheck.hero.titlePart1")}
                  <span className="text-[#0A8A43]">{t("factCheck.hero.titleVrai")}</span>{t("factCheck.hero.titlePart2")}
                  <span className="text-[#F21F26]">{t("factCheck.hero.titleFaux")}</span>{t("factCheck.hero.titlePart3")}
                </h1>
                <p className="text-xl text-[#475467] leading-relaxed mb-10 max-w-2xl">
                  {t("factCheck.hero.subtitle")}
                </p>

                {/* Statistiques dynamiques */}
                <div className="grid grid-cols-3 gap-6 max-w-lg mb-12">
                  <div>
                    <div className="text-2xl font-black text-[#F21F26]">
                      {factChecks.length}
                    </div>
                    <div className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">
                      {t("factCheck.hero.stat1")}
                    </div>
                  </div>
                  <div>
                    <div className="text-2xl font-black text-[#1D2939]">
                      {countByVerdict["Faux"] ?? 0}
                    </div>
                    <div className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">
                      {t("factCheck.hero.stat2")}
                    </div>
                  </div>
                  <div className="border-l pl-6 border-gray-100">
                    <div className="text-2xl font-black text-[#0A8A43]">
                      {countByVerdict["Vrai"] ?? 0}
                    </div>
                    <div className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">
                      {t("factCheck.hero.stat3")}
                    </div>
                  </div>
                </div>

                <div className="relative max-w-2xl shadow-xl rounded-2xl">
                  <Search className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    type="text"
                    className="w-full pl-14 pr-10 py-5 bg-white border-2 border-transparent rounded-2xl focus:border-[#F21F26] outline-none transition-all text-base placeholder:text-gray-400"
                    placeholder={t("factCheck.hero.searchPlaceholder")}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  {search && (
                    <button
                      onClick={() => setSearch("")}
                      className="absolute right-4 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center hover:bg-gray-200 transition-colors"
                    >
                      <X className="w-3.5 h-3.5 text-gray-500" />
                    </button>
                  )}
                </div>
              </motion.div>
            </div>

            {/* Carte latérale hero */}
            <div className="lg:w-5/12 hidden lg:block">
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white p-6 rounded-[2.5rem] shadow-2xl border border-gray-100"
              >
                <div className="space-y-3">
                  {(["Vrai", "Faux", "Trompeur", "Incomplet", "Impossible à vérifier"] as Verdict[]).map(
                    (v) => {
                      const cfg = VERDICT_CONFIG[v];
                      const count = countByVerdict[v] ?? 0;
                      return (
                        <div
                          key={v}
                          className={`flex items-center gap-3 p-4 rounded-2xl border ${cfg.bg} ${cfg.border}`}
                        >
                          <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${cfg.dot}`} />
                          <span className={`flex-1 text-sm font-bold ${cfg.text}`}>{t(`factCheck.verdict.${v === "Impossible à vérifier" ? "impossible" : v.toLowerCase()}` as any)}</span>
                          <span className={`text-xs font-black tabular-nums ${cfg.text}`}>{count}</span>
                        </div>
                      );
                    }
                  )}
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* ── MAIN ── */}
      <main className="max-w-[1280px] mx-auto px-4 lg:px-8 py-16">
        <div className="flex flex-col lg:flex-row gap-12">

          {/* ── SIDEBAR ── */}
          <aside className="lg:w-72 flex-shrink-0">
            <div className="sticky top-28 space-y-6">
              {/* Filtres */}
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
                <div className="flex items-center gap-3 mb-6">
                  <Filter className="w-4 h-4 text-[#F21F26]" />
                  <h3 className="font-black text-sm uppercase tracking-widest text-[#1D2939]">
                    {t("factCheck.filter.title")}
                  </h3>
                </div>
                <div className="space-y-1.5">
                  {FILTER_OPTIONS.map(({ id, label }) => {
                    const isActive = filter === id;
                    const count =
                      id === "All"
                        ? factChecks.length
                        : (countByVerdict[id as Verdict] ?? 0);
                    const cfg = id !== "All" ? VERDICT_CONFIG[id as Verdict] : null;
                    return (
                      <button
                        key={id}
                        onClick={() => setFilter(id)}
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold transition-all ${
                          isActive
                            ? "bg-[#1D2939] text-white shadow-lg"
                            : "text-gray-500 hover:bg-gray-50"
                        }`}
                      >
                        {cfg && !isActive && (
                          <div className={`w-2 h-2 rounded-full flex-shrink-0 ${cfg.dot}`} />
                        )}
                        <span className="flex-1 text-left">
                          {id === "All" ? t("factCheck.filter.all") : 
                           id === "Vrai" ? t("factCheck.filter.vrai") : 
                           id === "Faux" ? t("factCheck.filter.faux") : 
                           id === "Trompeur" ? t("factCheck.filter.trompeur") : 
                           id === "Incomplet" ? t("factCheck.filter.incomplet") : 
                           t("factCheck.filter.impossible")}
                        </span>
                        <span className={`text-xs tabular-nums font-black ${isActive ? "text-white/70" : "text-gray-400"}`}>
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Signalement */}
              <div className="bg-gradient-to-br from-[#1D2939] to-[#0A0C10] p-7 rounded-[2rem] text-white relative overflow-hidden">
                <div className="absolute -top-8 -right-8 w-28 h-28 bg-white/5 rounded-full blur-2xl" />
                <h4 className="text-xs font-black uppercase tracking-widest mb-3">
                  {t("factCheck.sidebar.reportTitle")}
                </h4>
                <p className="text-gray-400 text-xs leading-relaxed mb-6">
                  {t("factCheck.sidebar.reportDesc")}
                </p>
                <button
                  onClick={() => setIsReporting(true)}
                  className="w-full py-3.5 bg-[#F21F26] hover:bg-[#C9171D] text-white text-xs font-black rounded-xl transition-all flex items-center justify-center gap-2"
                >
                  {t("factCheck.sidebar.reportBtn")}
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Note éditoriale */}
              <div className="bg-amber-50 border border-amber-100 rounded-3xl p-5">
                <div className="flex items-start gap-3">
                  <Info className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-amber-800 leading-relaxed">
                    <strong>{t("factCheck.sidebar.ruleTitle")}</strong> — {t("factCheck.sidebar.ruleDesc")}
                  </p>
                </div>
              </div>
            </div>
          </aside>

          {/* ── FEED ── */}
          <div className="flex-grow min-w-0">
            <div className="flex items-center justify-between mb-8">
              <p className="text-sm font-bold text-[#667085]">
                {t("factCheck.feed.countText", { count: filtered.length })}{" "}
                {filter !== "All" ? `— ${t(`factCheck.filter.${filter === "Impossible à vérifier" ? "impossible" : filter.toLowerCase()}` as any)}` : ""}
              </p>
              {(search || filter !== "All") && (
                <button
                  onClick={() => { setSearch(""); setFilter("All"); }}
                  className="text-xs font-bold text-[#F21F26] hover:text-[#C9171D] flex items-center gap-1 transition-colors"
                >
                  <X className="w-3 h-3" /> {t("factCheck.feed.clearAll")}
                </button>
              )}
            </div>

            <div className="flex flex-col gap-8">
              <AnimatePresence mode="popLayout">
                {filtered.map((fc, idx) => (
                  <motion.article
                    layout
                    key={fc.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.35, delay: idx * 0.04 }}
                    className="bg-white rounded-[2.5rem] overflow-hidden border border-gray-100 shadow-sm hover:shadow-xl transition-all flex flex-col md:flex-row group"
                  >
                    {/* Image */}
                    <div className="md:w-5/12 lg:w-4/12 h-[260px] md:h-auto overflow-hidden relative flex-shrink-0">
                      {fc.image ? (
                        <img
                          src={fc.image}
                          alt=""
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                          onError={(e) =>
                            ((e.target as HTMLImageElement).style.display = "none")
                          }
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-[#1D2939] to-[#344054] flex items-center justify-center">
                          <ShieldCheck className="w-16 h-16 text-white/20" />
                        </div>
                      )}
                      {/* Verdict overlay sur l'image */}
                      <div className="absolute top-4 left-4">
                        <VerdictBadge verdict={fc.verdict} />
                      </div>
                    </div>

                    {/* Contenu */}
                    <div className="flex-1 p-8 lg:p-10 flex flex-col">
                      <div className="flex flex-wrap items-center gap-3 mb-5">
                        {fc.tags.slice(0, 2).map((tag) => (
                          <span
                            key={tag}
                            className="px-2.5 py-1 bg-gray-100 text-[#475467] text-[10px] font-black rounded-lg uppercase tracking-widest"
                          >
                            {tag}
                          </span>
                        ))}
                        <span className="flex items-center gap-1.5 text-xs font-bold text-gray-400 ml-auto">
                          <Calendar className="w-3.5 h-3.5" />
                          {fc.date}
                        </span>
                      </div>

                      {/* Affirmation en citation */}
                      <blockquote className="relative pl-5 border-l-4 border-[#F21F26]/30 mb-4">
                        <p className="italic text-[#1D2939] font-bold text-lg leading-snug line-clamp-2">
                          « {fc.claim} »
                        </p>
                      </blockquote>

                      <p className="text-[#667085] text-sm leading-relaxed line-clamp-3 mb-auto">
                        {fc.summary}
                      </p>

                      <div className="mt-6 pt-5 border-t border-gray-50 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <button
                            onClick={() => setSelectedFC(fc)}
                            className="flex items-center gap-2 px-6 py-2.5 bg-[#1D2939] hover:bg-[#F21F26] text-white text-xs font-black rounded-full transition-all"
                          >
                            {t("factCheck.feed.readFull")}
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                          {fc.sources.length > 0 && (
                            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">
                              {t("factCheck.feed.sources", { count: fc.sources.length })}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          <button className="text-gray-300 hover:text-[#1D2939] transition-colors">
                            <Share2 className="w-4 h-4" />
                          </button>
                          <button className="text-gray-300 hover:text-[#1D2939] transition-colors">
                            <MessageSquare className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.article>
                ))}
              </AnimatePresence>

              {filtered.length === 0 && (
                <div className="text-center py-28 bg-white rounded-[3rem] border-2 border-dashed border-gray-100">
                  <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-5">
                    <Search className="w-9 h-9 text-gray-300" />
                  </div>
                  <h3 className="text-xl font-black text-[#1D2939] mb-3">
                    {t("factCheck.feed.noResultsTitle")}
                  </h3>
                  <p className="text-[#667085] text-sm max-w-sm mx-auto">
                    {t("factCheck.feed.noResultsText")}
                  </p>
                  <button
                    onClick={() => setIsReporting(true)}
                    className="mt-6 px-6 py-3 bg-[#F21F26] text-white text-xs font-black rounded-full hover:bg-[#C9171D] transition-colors"
                  >
                    {t("factCheck.sidebar.reportBtn")}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* ── OVERLAY : DÉTAIL FACT-CHECK ── */}
      <AnimatePresence>
        {selectedFC && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedFC(null)}
              className="absolute inset-0 bg-[#1D2939]/80 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-4xl max-h-[90vh] bg-white rounded-[2.5rem] shadow-2xl overflow-y-auto"
            >
              <button
                onClick={() => setSelectedFC(null)}
                className="absolute top-6 right-6 w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center hover:bg-[#F21F26] hover:text-white transition-all z-10"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Header overlay */}
              <div className="relative h-64 lg:h-80">
                {selectedFC.image ? (
                  <img
                    src={selectedFC.image}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#1D2939] to-[#344054] flex items-center justify-center">
                    <ShieldCheck className="w-20 h-20 text-white/20" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-white via-white/30 to-transparent" />
                <div className="absolute bottom-8 left-10 right-20">
                  <div className="mb-4">
                    <VerdictBadge verdict={selectedFC.verdict} large />
                  </div>
                  <blockquote className="text-2xl lg:text-3xl font-black text-[#1D2939] leading-tight">
                    « {selectedFC.claim} »
                  </blockquote>
                </div>
              </div>

              {/* Contenu overlay */}
              <div className="p-10 lg:p-14">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                  {/* Analyse */}
                  <div className="lg:col-span-8">
                    <h4 className="flex items-center gap-2 font-black text-xs uppercase tracking-widest text-[#F21F26] mb-5">
                      <ShieldCheck className="w-4 h-4" />
                      {t("factCheck.overlay.analysis")}
                    </h4>
                    {selectedFC.summary && (
                      <p className="text-lg font-medium text-[#1D2939] leading-relaxed mb-6 pb-6 border-b border-gray-100">
                        {selectedFC.summary}
                      </p>
                    )}
                    {selectedFC.explanation && (
                      <div className="text-[#475467] leading-relaxed space-y-4 text-sm">
                        {selectedFC.explanation
                          .split(/\n+/)
                          .filter(Boolean)
                          .map((para, i) => (
                            <p key={i}>{para}</p>
                          ))}
                      </div>
                    )}

                    {/* Sources */}
                    {selectedFC.sources.length > 0 && (
                      <div className="mt-8 p-6 bg-gray-50 rounded-2xl">
                        <h5 className="text-xs font-black uppercase tracking-widest text-[#1D2939] mb-4">
                          {t("factCheck.overlay.sourcesTitle", { count: selectedFC.sources.length })}
                        </h5>
                        <ul className="space-y-2">
                          {selectedFC.sources.map((src, i) => (
                            <li key={i} className="flex items-center gap-3 text-sm">
                              <div className="w-5 h-5 rounded-full bg-[#0A8A43]/10 flex items-center justify-center flex-shrink-0 text-[10px] font-black text-[#0A8A43]">
                                {i + 1}
                              </div>
                              {src.url ? (
                                <a
                                  href={src.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[#0A8A43] font-medium hover:underline flex items-center gap-1"
                                >
                                  {src.label}
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              ) : (
                                <span className="text-[#475467]">{src.label}</span>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* Récapitulatif */}
                  <div className="lg:col-span-4 space-y-6">
                    <div className="bg-[#1D2939] p-7 rounded-3xl text-white">
                      <h5 className="font-black text-xs uppercase tracking-widest mb-5 border-b border-white/10 pb-4">
                        {t("factCheck.overlay.recapTitle")}
                      </h5>
                      <div className="space-y-5">
                        <div>
                          <div className="text-[10px] text-white/40 font-bold uppercase mb-1">
                            {t("factCheck.overlay.verdictLabel")}
                          </div>
                          <VerdictBadge verdict={selectedFC.verdict} />
                        </div>
                        <div>
                          <div className="text-[10px] text-white/40 font-bold uppercase mb-1">
                            {t("factCheck.overlay.publishedLabel")}
                          </div>
                          <div className="text-sm font-bold">{selectedFC.date}</div>
                        </div>
                        {selectedFC.tags.length > 0 && (
                          <div>
                            <div className="text-[10px] text-white/40 font-bold uppercase mb-1">
                              {t("factCheck.overlay.categoryLabel")}
                            </div>
                            <div className="text-sm font-bold capitalize">
                              {selectedFC.tags[0]}
                            </div>
                          </div>
                        )}
                        <div>
                          <div className="text-[10px] text-white/40 font-bold uppercase mb-1">
                            {t("factCheck.overlay.sourcesLabel")}
                          </div>
                          <div className="text-sm font-bold">
                            {selectedFC.sources.length > 0
                              ? t("factCheck.overlay.officialSources", { count: selectedFC.sources.length })
                              : "—"}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="p-6 border-2 border-gray-100 rounded-3xl flex flex-col items-center text-center">
                      <Share2 className="w-7 h-7 text-[#F21F26] mb-3" />
                      <h5 className="font-bold text-sm mb-4">
                        {t("factCheck.overlay.fightFakeNews")}
                      </h5>
                      <button className="w-full py-3 bg-[#F21F26] text-white rounded-xl text-xs font-black shadow-lg shadow-[#F21F26]/20 hover:bg-[#C9171D] transition-colors">
                        {t("factCheck.overlay.shareVerdict")}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── OVERLAY : SIGNALEMENT ── */}
      <AnimatePresence>
        {isReporting && (
          <div className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsReporting(false)}
              className="absolute inset-0 bg-[#0A0C10]/90 backdrop-blur-md"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              className="relative w-full max-w-xl bg-white rounded-t-[2.5rem] sm:rounded-[2.5rem] overflow-hidden shadow-2xl"
            >
              <div className="bg-[#F21F26] p-10 text-white relative">
                <button
                  onClick={() => setIsReporting(false)}
                  className="absolute top-6 right-6 text-white/60 hover:text-white"
                >
                  <X className="w-7 h-7" />
                </button>
                <h3 className="text-2xl font-black mb-1">{t("factCheck.reportModal.title")}</h3>
                <p className="text-white/80 text-sm">
                  {t("factCheck.reportModal.subtitle")}
                </p>
              </div>

              {reportSuccess ? (
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="p-16 text-center"
                >
                  <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-5">
                    <CheckCircle className="w-8 h-8 text-green-500" />
                  </div>
                  <h4 className="text-xl font-black text-[#1D2939] mb-3">
                    {t("factCheck.reportModal.successTitle")}
                  </h4>
                  <p className="text-[#667085] text-sm">
                    {t("factCheck.reportModal.successText")}
                  </p>
                </motion.div>
              ) : (
                <form onSubmit={handleReport} className="p-10 space-y-5">
                  <div>
                    <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2">
                      {t("factCheck.reportModal.subjectLabel")}
                    </label>
                    <input
                      required
                      type="text"
                      className="w-full px-5 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:border-[#F21F26] focus:bg-white outline-none transition-all"
                      placeholder={t("factCheck.reportModal.subjectPlaceholder")}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2">
                      {t("factCheck.reportModal.detailsLabel")}
                    </label>
                    <textarea
                      required
                      rows={4}
                      className="w-full px-5 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:border-[#F21F26] focus:bg-white outline-none transition-all resize-none"
                      placeholder={t("factCheck.reportModal.detailsPlaceholder")}
                    />
                  </div>
                  <div className="flex items-start gap-3 p-4 bg-amber-50 rounded-2xl text-amber-700 text-xs leading-relaxed">
                    <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span>
                      {t("factCheck.reportModal.anonymousNote")}
                    </span>
                  </div>
                  <button className="w-full py-4 bg-[#1D2939] hover:bg-[#F21F26] text-white font-black rounded-2xl transition-all shadow-xl">
                    {t("factCheck.reportModal.submitBtn")}
                  </button>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <Footer />
    </div>
  );
}
