"use client";

import Link from "next/link";
import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { Search as SearchIcon, X, Filter, ChevronDown, ChevronUp, Calendar, Clock, Crown, Lock, FileText, Video, Mic, Newspaper, BookOpen, Pen, SlidersHorizontal, ArrowUpDown, ChevronLeft, ChevronRight, TrendingUp, Grid3X3, List, User, Briefcase, BookMarked, Loader2 } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useRubrics, useJobs, usePersonalitiesCT, useEditions, ABONNEMENT_BASE_URL } from "@/lib/hooks";
import { useI18n } from "@/i18n/client";

interface ArticleResult {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  excerpt: string;
  rubrique: string;
  rubriqueColor: string;
  rubricSlug: string;
  type: string;
  date: string;
  author: string;
  readTime: string;
  image: string;
  premium: boolean;
  isFeatured: boolean;
  views: number;
  tags: string[];
  contentSnippet: string;
}

function toSearchResult(raw: any): ArticleResult {
  return {
    id: raw.id || raw.documentId || "",
    slug: raw.slug || "",
    title: raw.title || "",
    subtitle: raw.subtitle || "",
    description: raw.description || "",
    excerpt: raw.subtitle || raw.contentSnippet?.slice(0, 200) || raw.description?.slice(0, 200) || "",
    rubrique: raw.rubric || "",
    rubriqueColor: raw.rubricColor || "#066833",
    rubricSlug: raw.rubricSlug || "",
    type: "article",
    date: raw.date || "",
    author: raw.author || "CT",
    readTime: raw.readTime || "",
    image: raw.image || "",
    premium: raw.isPremium || false,
    isFeatured: raw.isFeatured || false,
    views: raw.views || 0,
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    contentSnippet: raw.contentSnippet || raw.description || "",
  };
}

function articleHref(slug?: string) {
  return slug ? `/article/${slug}` : "#";
}

const SUGGESTIONS = [
  "Visite du pape au Cameroun",
  "MC14 OMC Cameroun",
  "Lions Indomptables CAN 2027",
  "Assemblée nationale 2026",
  "Port de Kribi",
  "Loi de finances 2026",
  "Autoroute Yaoundé-Douala",
  "Élections régionales",
];

const ITEMS_PER_PAGE = 8;

function PremiumBadge() {
  return (
    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-[#E8C21A]/15 text-[#B8960A] text-[9px] font-bold tracking-wider rounded">
      <Crown className="w-2.5 h-2.5" /> PREMIUM
    </span>
  );
}

function TypeIcon({ type }: { type: string }) {
  const iconMap: Record<string, typeof FileText> = {
    article: FileText,
    editorial: Pen,
    tribune: BookOpen,
    video: Video,
    podcast: Mic,
    pdf: Newspaper,
  };
  const Icon = iconMap[type] || FileText;
  return <Icon className="w-3.5 h-3.5" />;
}

export default function SearchPage() {
  const { t } = useI18n();
  const searchParams = useSearchParams();
  const { data: strapiRubrics } = useRubrics();
  const { data: jobsData } = useJobs();
  const { data: personalitiesData } = usePersonalitiesCT();
  const { data: editionsData } = useEditions();

  const PERIODES = useMemo(() => [
    { id: "all", label: t("search.filters.periodOptions.all", { defaultValue: "Toute période" }) },
    { id: "today", label: t("search.filters.periodOptions.today", { defaultValue: "Aujourd'hui" }) },
    { id: "week", label: t("search.filters.periodOptions.week", { defaultValue: "Cette semaine" }) },
    { id: "month", label: t("search.filters.periodOptions.month", { defaultValue: "Ce mois" }) },
    { id: "quarter", label: t("search.filters.periodOptions.quarter", { defaultValue: "3 derniers mois" }) },
    { id: "year", label: t("search.filters.periodOptions.year", { defaultValue: "Cette année" }) },
    { id: "custom", label: t("search.filters.periodOptions.custom", { defaultValue: "Période personnalisée" }) },
  ], [t]);

  const TYPES_CONTENU = useMemo(() => [
    { id: "all", label: t("search.filters.contentTypeOptions.all", { defaultValue: "Tous les types" }), icon: Filter },
    { id: "article", label: t("search.filters.contentTypeOptions.article", { defaultValue: "Articles" }), icon: FileText },
    { id: "editorial", label: t("search.filters.contentTypeOptions.editorial", { defaultValue: "Éditoriaux" }), icon: Pen },
    { id: "tribune", label: t("search.filters.contentTypeOptions.tribune", { defaultValue: "Tribunes & Opinions" }), icon: BookOpen },
    { id: "video", label: t("search.filters.contentTypeOptions.video", { defaultValue: "Vidéos" }), icon: Video },
    { id: "podcast", label: t("search.filters.contentTypeOptions.podcast", { defaultValue: "Podcasts" }), icon: Mic },
    { id: "pdf", label: t("search.filters.contentTypeOptions.pdf", { defaultValue: "Éditions PDF" }), icon: Newspaper },
  ], [t]);

  const TRIS = useMemo(() => [
    { id: "relevance", label: t("search.filters.sortOptions.relevance", { defaultValue: "Pertinence" }) },
    { id: "date_desc", label: t("search.filters.sortOptions.date_desc", { defaultValue: "Plus récents" }) },
    { id: "date_asc", label: t("search.filters.sortOptions.date_asc", { defaultValue: "Plus anciens" }) },
    { id: "popularity", label: t("search.filters.sortOptions.popularity", { defaultValue: "Popularité" }) },
  ], [t]);

  const AUTEURS = useMemo(() => [
    { id: "all", label: t("search.filters.authorOptions.all", { defaultValue: "Tous les auteurs" }) },
    { id: "jean-francis", label: "Jean Francis Belibi" },
    { id: "eulalia", label: "Eulalia Amabo" },
    { id: "marie-claire", label: "Marie Claire Nnana" },
    { id: "paul-essomba", label: "Paul Essomba" },
    { id: "jean-pierre", label: "Jean-Pierre Amougou" },
    { id: "redaction", label: t("search.filters.authorOptions.redaction", { defaultValue: "Rédaction" }) },
  ], [t]);

  // Résultats venant de l'API /api/recherche
  const [searchResults, setSearchResults] = useState<ArticleResult[]>([]);
  const [searchTotal, setSearchTotal] = useState(0);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");

  // searchTrigger remplace searchExecuted — s'incrémente à chaque nouvelle recherche
  const [searchTrigger, setSearchTrigger] = useState(0);
  const apiPageRef = useRef(1);
  const abortRef = useRef<AbortController | null>(null);

  // Autocomplete / suggestions temps réel
  const [autoSuggestions, setAutoSuggestions] = useState<ArticleResult[]>([]);
  const [autoLoading, setAutoLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoAbortRef = useRef<AbortController | null>(null);

  // Build rubric filter options from Strapi rubrics
  const RUBRIQUES = useMemo(() => [
    { id: "all", label: t("search.filters.allRubrics", { defaultValue: "Toutes les rubriques" }), color: "#667085" },
    ...(strapiRubrics ?? []).map((r) => ({ id: r.slug, label: t(`rubrics.${r.slug}`, { defaultValue: r.title }), color: r.color })),
  ], [strapiRubrics, t]);

  const [query, setQuery] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedRubrique, setSelectedRubrique] = useState("all");
  const [selectedPeriode, setSelectedPeriode] = useState("all");
  const [selectedType, setSelectedType] = useState("all");
  const [selectedTri, setSelectedTri] = useState("relevance");
  const [showFilters, setShowFilters] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedAuteur, setSelectedAuteur] = useState("all");
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");

  // Détection desktop pour afficher les filtres en sidebar automatiquement
  const [isDesktop, setIsDesktop] = useState(false);
  useEffect(() => {
    const check = () => setIsDesktop(window.innerWidth >= 1024);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // ─── Calcul dates pour période ──────────────────────────────────────
  useEffect(() => {
    if (selectedPeriode === "all" || selectedPeriode === "custom") return;
    const now = new Date();
    let from: Date | null = null;
    let to: Date | null = null;
    if (selectedPeriode === "today") {
      from = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      to = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    } else if (selectedPeriode === "week") {
      const day = now.getDay();
      from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - day);
      to = new Date(now);
    } else if (selectedPeriode === "month") {
      from = new Date(now.getFullYear(), now.getMonth(), 1);
      to = new Date(now);
    } else if (selectedPeriode === "quarter") {
      const q = Math.floor(now.getMonth() / 3);
      from = new Date(now.getFullYear(), q * 3, 1);
      to = new Date(now);
    } else if (selectedPeriode === "year") {
      from = new Date(now.getFullYear(), 0, 1);
      to = new Date(now);
    }
    if (from && to) {
      setDateFrom(from.toISOString().slice(0, 10));
      setDateTo(to.toISOString().slice(0, 10));
    }
  }, [selectedPeriode]);

  // Préremplir depuis ?q= URL param
  useEffect(() => {
    const q = searchParams?.get("q");
    if (q && q.trim()) {
      setQuery(q.trim());
      setSearchTrigger((n) => n + 1);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ─── Autocomplete en temps réel (debounced 350ms) ───────────────────
  useEffect(() => {
    if (!query.trim() || query.trim().length < 2) {
      setAutoSuggestions([]);
      return;
    }

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      if (autoAbortRef.current) autoAbortRef.current.abort();
      autoAbortRef.current = new AbortController();

      setAutoLoading(true);
      try {
        const p = new URLSearchParams();
        p.set("q", query.trim());
        p.set("limit", "5");
        const res = await fetch(`/api/recherche?${p.toString()}`, {
          signal: autoAbortRef.current.signal,
        });
        if (!res.ok) { setAutoSuggestions([]); return; }
        const json = await res.json();
        setAutoSuggestions((json.data ?? []).map(toSearchResult));
      } catch (err: any) {
        if (err.name !== "AbortError") setAutoSuggestions([]);
      } finally {
        setAutoLoading(false);
      }
    }, 350);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query]);

  // ─── API search params & fetch ──────────────────────────────────────
  const buildSearchParams = useCallback(() => {
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    params.set("limit", "30");
    params.set("page", String(apiPageRef.current));
    if (selectedRubrique !== "all") params.set("rubric", selectedRubrique);
    if (selectedAuteur !== "all") params.set("author", mapAuteurName(selectedAuteur));
    if (dateFrom) params.set("dateFrom", dateFrom);
    if (dateTo) params.set("dateTo", dateTo);
    return params;
  }, [query, selectedRubrique, selectedAuteur, dateFrom, dateTo]);

  const fetchSearchResults = useCallback(async () => {
    if (abortRef.current) abortRef.current.abort();
    abortRef.current = new AbortController();

    const params = buildSearchParams();
    if (!params.get("q") && !params.get("rubric") && !params.get("dateFrom")) {
      setSearchResults([]);
      setSearchTotal(0);
      return;
    }

    setSearchLoading(true);
    setSearchError("");
    try {
      const res = await fetch(`/api/recherche?${params.toString()}`, {
        signal: abortRef.current.signal,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const articles = (json.data ?? []).map(toSearchResult);
      setSearchResults(articles);
      setSearchTotal(json.meta?.total ?? articles.length);
    } catch (err: any) {
      if (err.name !== "AbortError") {
        setSearchError(err.message || "Erreur recherche");
        setSearchResults([]);
        setSearchTotal(0);
      }
    } finally {
      setSearchLoading(false);
    }
  }, [buildSearchParams]);

  // Déclencher la recherche sur chaque searchTrigger ou changement de filtre
  useEffect(() => {
    if (searchTrigger > 0) {
      apiPageRef.current = 1;
      fetchSearchResults();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTrigger, selectedRubrique, selectedAuteur, dateFrom, dateTo]);

  // Pagination
  useEffect(() => {
    if (searchTrigger > 0 && currentPage > 1) {
      apiPageRef.current = currentPage;
      fetchSearchResults();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage]);

  // ─── Utilitaire mapping auteur ───────────────────────────────────────
  function mapAuteurName(auteurId: string): string {
    const map: Record<string, string> = {
      "jean-francis": "Jean Francis",
      "eulalia": "Eulalia",
      "marie-claire": "Marie Claire",
      "paul-essomba": "Paul",
      "jean-pierre": "Jean-Pierre",
      "redaction": "Rédaction",
    };
    return map[auteurId] || "";
  }

  // ─── Filtres multi-sources ──────────────────────────────────────────
  const filteredPersonalities = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    return (personalitiesData ?? []).filter((p: any) =>
      p.name?.toLowerCase().includes(q) ||
      p.function?.toLowerCase().includes(q) ||
      p.sector?.toLowerCase().includes(q)
    ).slice(0, 5);
  }, [query, personalitiesData]);

  const filteredJobs = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    return (jobsData ?? []).filter((j: any) =>
      j.title?.toLowerCase().includes(q) ||
      j.company?.toLowerCase().includes(q) ||
      j.sector?.toLowerCase().includes(q)
    ).slice(0, 4);
  }, [query, jobsData]);

  const filteredEditions = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    return (editionsData ?? []).filter((e: any) =>
      String(e.num ?? "").includes(q) ||
      e.date?.toLowerCase().includes(q) ||
      e.publication?.toLowerCase().includes(q)
    ).slice(0, 3);
  }, [query, editionsData]);

  const hasAnyResult =
    searchResults.length > 0 ||
    filteredPersonalities.length > 0 ||
    filteredJobs.length > 0 ||
    filteredEditions.length > 0;

  const totalPages = Math.ceil(searchResults.length / ITEMS_PER_PAGE);
  const paginatedResults = searchResults.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const filteredSuggestions = useMemo(() => {
    if (!query.trim()) return SUGGESTIONS.slice(0, 5);
    return SUGGESTIONS.filter((s) =>
      s.toLowerCase().includes(query.toLowerCase())
    ).slice(0, 5);
  }, [query]);

  const handleSearch = useCallback((e?: React.FormEvent) => {
    e?.preventDefault();
    setSearchTrigger((n) => n + 1);
    setShowSuggestions(false);
    setCurrentPage(1);
  }, []);

  const handleSuggestionClick = useCallback((suggestion: string) => {
    setQuery(suggestion);
    setSearchTrigger((n) => n + 1);
    setShowSuggestions(false);
    setCurrentPage(1);
  }, []);

  const handleAutoSuggestionClick = useCallback((item: ArticleResult) => {
    setQuery(item.title);
    setSearchTrigger((n) => n + 1);
    setShowSuggestions(false);
    setAutoSuggestions([]);
    setCurrentPage(1);
  }, []);

  const clearFilters = useCallback(() => {
    setSelectedRubrique("all");
    setSelectedPeriode("all");
    setSelectedType("all");
    setSelectedAuteur("all");
    setSelectedTri("relevance");
    setDateFrom("");
    setDateTo("");
    setCurrentPage(1);
  }, []);

  const activeFilterCount = [
    selectedRubrique !== "all",
    selectedPeriode !== "all",
    selectedType !== "all",
    selectedAuteur !== "all",
  ].filter(Boolean).length;

  // Appliquer un filtre → fermer le dropdown mobile
  const applyFilter = useCallback((setter: (v: string) => void, value: string) => {
    setter(value);
    setCurrentPage(1);
    // Fermer le dropdown sur mobile après le clic
    if (!isDesktop) setShowFilters(false);
  }, [isDesktop]);

  function highlightText(text: string, searchQuery: string) {
    if (!searchQuery.trim()) return text;
    const regex = new RegExp(`(${searchQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
    const parts = text.split(regex);
    return parts.map((part, i) =>
      regex.test(part) ? (
        <mark key={i} className="bg-[#E8C21A]/30 text-[#1D2939] px-0.5 rounded">
          {part}
        </mark>
      ) : (
        part
      )
    );
  }

  // ─── Rendu des filtres (réutilisé desktop sidebar + dropdown mobile) ───
  const FiltersPanel = (
    <div className="bg-[#F8F8F5] rounded-xl p-5 border border-gray-100">
      {/* Filtre par rubrique */}
      <div className="mb-6">
        <h3 className="text-xs font-black text-[#1D2939] uppercase tracking-wider mb-3 flex items-center gap-2">
          <span className="w-1 h-4 bg-[#0A8A43] rounded-full" /> {t("search.filters.rubrique")}
        </h3>
        <div className="space-y-1">
          {RUBRIQUES.map((r) => (
            <button
              key={r.id}
              onClick={() => applyFilter(setSelectedRubrique, r.id)}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors flex items-center gap-2 ${selectedRubrique === r.id
                  ? "bg-[#0A8A43] text-white font-bold"
                  : "text-[#475467] hover:bg-white hover:text-[#1D2939]"
                }`}
            >
              {selectedRubrique !== r.id && (
                <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: r.color }} />
              )}
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* Filtre par période */}
      <div className="mb-6">
        <h3 className="text-xs font-black text-[#1D2939] uppercase tracking-wider mb-3 flex items-center gap-2">
          <span className="w-1 h-4 bg-[#1FA9E1] rounded-full" /> {t("search.filters.period")}
        </h3>
        <div className="space-y-1">
          {PERIODES.map((p) => (
            <button
              key={p.id}
              onClick={() => applyFilter(setSelectedPeriode, p.id)}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors flex items-center gap-2 ${selectedPeriode === p.id
                  ? "bg-[#1FA9E1] text-white font-bold"
                  : "text-[#475467] hover:bg-white hover:text-[#1D2939]"
                }`}
            >
              {selectedPeriode !== p.id && <Calendar className="w-3.5 h-3.5 text-[#98A2B3]" />}
              {p.label}
            </button>
          ))}
        </div>
        {selectedPeriode === "custom" && (
          <div className="mt-3 space-y-2 bg-white rounded-lg p-3 border border-gray-200">
            <div>
              <label className="text-[10px] text-[#667085] uppercase tracking-wider font-bold">{t("search.filters.from")}</label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full mt-1 px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0A8A43]/20 focus:border-[#0A8A43]"
              />
            </div>
            <div>
              <label className="text-[10px] text-[#667085] uppercase tracking-wider font-bold">{t("search.filters.to")}</label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full mt-1 px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0A8A43]/20 focus:border-[#0A8A43]"
              />
            </div>
          </div>
        )}
      </div>

      {/* Filtre par type de contenu */}
      <div className="mb-6">
        <h3 className="text-xs font-black text-[#1D2939] uppercase tracking-wider mb-3 flex items-center gap-2">
          <span className="w-1 h-4 bg-[#E8C21A] rounded-full" /> {t("search.filters.contentType")}
        </h3>
        <div className="space-y-1">
          {TYPES_CONTENU.map((tc) => {
            const Icon = tc.icon;
            return (
              <button
                key={tc.id}
                onClick={() => applyFilter(setSelectedType, tc.id)}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors flex items-center gap-2 ${selectedType === tc.id
                    ? "bg-[#E8C21A] text-[#1D2939] font-bold"
                    : "text-[#475467] hover:bg-white hover:text-[#1D2939]"
                  }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tc.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Filtre par auteur */}
      <div>
        <h3 className="text-xs font-black text-[#1D2939] uppercase tracking-wider mb-3 flex items-center gap-2">
          <span className="w-1 h-4 bg-[#F21F26] rounded-full" /> {t("search.filters.author")}
        </h3>
        <div className="space-y-1">
          {AUTEURS.map((a) => (
            <button
              key={a.id}
              onClick={() => applyFilter(setSelectedAuteur, a.id)}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors flex items-center gap-2 ${selectedAuteur === a.id
                  ? "bg-[#F21F26] text-white font-bold"
                  : "text-[#475467] hover:bg-white hover:text-[#1D2939]"
                }`}
            >
              {selectedAuteur !== a.id && (
                <span className="w-2 h-2 rounded-full bg-[#F21F26] flex-shrink-0" />
              )}
              {a.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Header />

      {/* HERO RECHERCHE — Barre de recherche principale */}
      <section className={`bg-[#066833] relative ${showSuggestions ? "overflow-visible" : "overflow-hidden"}`}>
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0" style={{
            backgroundImage: "radial-gradient(circle at 20% 50%, rgba(255,255,255,0.1) 0%, transparent 50%), radial-gradient(circle at 80% 50%, rgba(255,255,255,0.05) 0%, transparent 50%)"
          }} />
        </div>
        <div className="max-w-[900px] mx-auto px-4 lg:px-8 py-10 lg:py-14 relative z-10">
          <h1 className="text-white text-2xl lg:text-3xl font-bold text-center mb-2">
            {t("search.hero.title")}
          </h1>
          <p className="text-green-100 text-sm text-center mb-8">
            {t("search.hero.subtitle")}
          </p>

          {/* Barre de recherche */}
          <form onSubmit={handleSearch} className="relative">
            <div className="flex bg-white rounded-lg shadow-xl overflow-hidden">
              <div className="relative flex-1">
                <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#667085]" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setShowSuggestions(true);
                    setCurrentPage(1);
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                  placeholder={t("search.placeholder")}
                  className="w-full pl-12 pr-10 py-4 text-[15px] text-[#1D2939] placeholder-[#98A2B3] focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => { setQuery(""); setSearchTrigger(0); }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors"
                  >
                    <X className="w-4 h-4 text-[#667085]" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                className="px-8 bg-[#0A8A43] hover:bg-[#066833] text-white font-bold text-sm transition-colors flex items-center gap-2"
              >
                <SearchIcon className="w-4 h-4" />
                <span className="hidden sm:inline">{t("search.button")}</span>
              </button>
            </div>

            {/* Suggestions dropdown — mélange suggestions statiques + autocomplete dynamique */}
            {showSuggestions && (autoSuggestions.length > 0 || filteredSuggestions.length > 0) && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-lg shadow-xl border border-gray-100 z-50 overflow-hidden">
                {autoSuggestions.length > 0 && (
                  <>
                    <div className="px-4 py-2 border-b border-gray-50">
                      <span className="text-[10px] text-[#667085] uppercase tracking-wider font-bold">
                        {t("search.suggestions")}
                      </span>
                    </div>
                    {autoSuggestions.map((item, i) => (
                      <button
                        key={i}
                        type="button"
                        onMouseDown={() => handleAutoSuggestionClick(item)}
                        className="w-full text-left px-4 py-3 hover:bg-[#F2F4F0] transition-colors flex items-start gap-3"
                      >
                        <SearchIcon className="w-4 h-4 text-[#98A2B3] flex-shrink-0 mt-0.5" />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-[#1D2939] truncate">{item.title}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] font-bold tracking-wider uppercase" style={{ color: item.rubriqueColor }}>
                              {item.rubrique}
                            </span>
                            {item.date && (
                              <span className="text-[10px] text-[#98A2B3] flex items-center gap-1">
                                <Calendar className="w-3 h-3" /> {item.date}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    ))}
                  </>
                )}
                {autoSuggestions.length === 0 && filteredSuggestions.length > 0 && (
                  <>
                    <div className="px-4 py-2 border-b border-gray-50">
                      <span className="text-[10px] text-[#667085] uppercase tracking-wider font-bold">
                        {query.trim() ? t("search.suggestions") : t("search.popularSearches")}
                      </span>
                    </div>
                    {filteredSuggestions.map((s, i) => (
                      <button
                        key={i}
                        type="button"
                        onMouseDown={() => handleSuggestionClick(s)}
                        className="w-full text-left px-4 py-2.5 hover:bg-[#F2F4F0] transition-colors flex items-center gap-3"
                      >
                        {query.trim() ? (
                          <SearchIcon className="w-4 h-4 text-[#98A2B3] flex-shrink-0" />
                        ) : (
                          <TrendingUp className="w-4 h-4 text-[#F21F26] flex-shrink-0" />
                        )}
                        <span className="text-sm text-[#1D2939]">{s}</span>
                      </button>
                    ))}
                  </>
                )}
                {autoLoading && autoSuggestions.length === 0 && (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 size={16} className="animate-spin text-[#0A8A43]" />
                  </div>
                )}
              </div>
            )}
          </form>

          {/* Tags rapides */}
          <div className="flex flex-wrap gap-2 mt-5 justify-center">
            {["Visite papale", "MC14 OMC", "CAN 2027", "Loi de finances", "Assemblée nationale"].map((tag) => (
              <button
                key={tag}
                onClick={() => { setQuery(tag); handleSearch(); }}
                className="px-3 py-1.5 bg-white/10 border border-white/20 text-white text-xs font-medium rounded-full hover:bg-white/20 transition-colors"
              >
                {t(`search.tags.${tag.replace(/\s+/g, '')}`, { defaultValue: tag })}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* CONTENU PRINCIPAL — Filtres + Résultats */}
      <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-8 flex-1 w-full">

        {/* Barre d'actions : toggle filtres + tri + compteur */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-lg border transition-colors ${showFilters
                  ? "bg-[#0A8A43] text-white border-[#0A8A43]"
                  : "bg-white text-[#1D2939] border-gray-200 hover:border-[#0A8A43]"
                }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              {t("search.filters.title")}
              {activeFilterCount > 0 && (
                <span className="w-5 h-5 bg-[#F21F26] text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  {activeFilterCount}
                </span>
              )}
              {showFilters ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
            {activeFilterCount > 0 && (
              <button
                onClick={clearFilters}
                className="text-sm text-[#F21F26] font-medium hover:underline"
              >
                {t("search.resetFilters")}
              </button>
            )}
          </div>

          <div className="flex items-center gap-4">
            {query.trim() && searchTrigger > 0 && (
              <p className="text-sm text-[#667085] hidden sm:block">
                {t("search.results", { count: searchTotal, query })}
              </p>
            )}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 px-3 py-1.5 bg-[#F8F8F5] rounded-lg border border-gray-200">
                <ArrowUpDown className="w-4 h-4 text-[#667085]" />
                <select
                  value={selectedTri}
                  onChange={(e) => { setSelectedTri(e.target.value); setCurrentPage(1); }}
                  className="text-sm text-[#1D2939] font-medium bg-transparent border-none focus:outline-none cursor-pointer"
                >
                  {TRIS.map((t) => (
                    <option key={t.id} value={t.id}>{t.label}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex items-center gap-1 border border-gray-200 rounded-lg p-1">
              <button
                onClick={() => setViewMode("list")}
                className={`p-1.5 rounded transition-colors ${viewMode === "list"
                    ? "bg-[#0A8A43] text-white"
                    : "text-[#667085] hover:text-[#1D2939]"
                  }`}
                title="Vue liste"
              >
                <List className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode("grid")}
                className={`p-1.5 rounded transition-colors ${viewMode === "grid"
                    ? "bg-[#0A8A43] text-white"
                    : "text-[#667085] hover:text-[#1D2939]"
                  }`}
                title="Vue grille"
              >
                <Grid3X3 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-8">

          {/* ─── PANNEAU FILTRES ───
               Desktop : sidebar à gauche (toujours visible, on peut toggle)
               Mobile/tablette : dropdown dépliable
          */}
          {isDesktop ? (
            // Desktop : sidebar classique
            showFilters && (
              <aside className="w-full lg:w-[280px] flex-shrink-0">
                <div className="sticky top-24">
                  {FiltersPanel}
                </div>
              </aside>
            )
          ) : (
            // Mobile/tablette : dropdown dépliable
            showFilters && (
              <div className="w-full animate-in slide-in-from-top-2 duration-200">
                {FiltersPanel}
              </div>
            )
          )}

          {/* ─── RÉSULTATS ─── */}
          <div className={`flex-1 ${isDesktop && showFilters ? "" : ""}`}>

            {/* État initial : pas encore de recherche */}
            {!query.trim() && searchTrigger === 0 && (
              <div className="text-center py-16">
                <div className="w-20 h-20 bg-[#F2F4F0] rounded-2xl flex items-center justify-center mx-auto mb-5">
                  <SearchIcon className="w-10 h-10 text-[#0A8A43]" />
                </div>
                <h2 className="text-xl font-bold text-[#1D2939] mb-2">{t("search.initial.title")}</h2>
                <p className="text-sm text-[#667085] max-w-md mx-auto mb-8">
                  {t("search.initial.subtitle")}
                </p>

                {/* Recherches tendances */}
                <div className="max-w-lg mx-auto">
                  <h3 className="text-xs font-black text-[#667085] uppercase tracking-wider mb-4 flex items-center justify-center gap-2">
                    <TrendingUp className="w-4 h-4 text-[#F21F26]" /> {t("search.trending")}
                  </h3>
                  <div className="space-y-2">
                    {SUGGESTIONS.slice(0, 5).map((s, i) => (
                      <button
                        key={i}
                        onClick={() => handleSuggestionClick(s)}
                        className="w-full text-left px-4 py-3 bg-[#F8F8F5] rounded-lg hover:bg-[#F2F4F0] transition-colors flex items-center gap-3 group"
                      >
                        <span className="w-6 h-6 bg-[#F21F26]/10 text-[#F21F26] text-xs font-bold rounded flex items-center justify-center flex-shrink-0">
                          {i + 1}
                        </span>
                        <span className="text-sm text-[#1D2939] group-hover:text-[#0A8A43] transition-colors font-medium">{s}</span>
                        <ChevronRight className="w-4 h-4 text-[#98A2B3] ml-auto" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Résultats affichés */}
            {searchLoading && (
              <div className="flex items-center justify-center py-16">
                <Loader2 size={28} className="animate-spin text-[#0A8A43]" />
              </div>
            )}

            {!searchLoading && searchError && (
              <div className="text-center py-16">
                <p className="text-[#F21F26] font-medium mb-3">{searchError}</p>
                <button
                  onClick={() => fetchSearchResults()}
                  className="px-5 py-2.5 bg-[#0A8A43] text-white font-bold text-sm rounded-lg hover:bg-[#066833] transition-colors"
                >
                  {t("common.retry")}
                </button>
              </div>
            )}

            {query.trim() && !searchLoading && searchTrigger > 0 && !hasAnyResult && (
              <div className="text-center py-16">
                <div className="w-20 h-20 bg-[#F8F8F5] rounded-2xl flex items-center justify-center mx-auto mb-5">
                  <SearchIcon className="w-10 h-10 text-[#98A2B3]" />
                </div>
                <h2 className="text-xl font-bold text-[#1D2939] mb-2">{t("search.noResults.title")}</h2>
                <p className="text-sm text-[#667085] max-w-md mx-auto mb-6">
                  {t("search.noResults.subtitle", { query: query.trim() })}
                  {activeFilterCount > 0 ? ` ${t("search.noResults.withFilters")}` : ""}
                </p>
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  {activeFilterCount > 0 && (
                    <button
                      onClick={clearFilters}
                      className="px-5 py-2.5 border border-gray-200 text-[#1D2939] font-bold text-sm rounded-lg hover:border-[#0A8A43] transition-colors"
                    >
                      {t("search.resetFilters")}
                    </button>
                  )}
                  <button
                    onClick={() => { setQuery(""); setSearchTrigger(0); }}
                    className="px-5 py-2.5 bg-[#0A8A43] text-white font-bold text-sm rounded-lg hover:bg-[#066833] transition-colors"
                  >
                    {t("search.newSearch")}
                  </button>
                </div>
              </div>
            )}

            {query.trim() && hasAnyResult && (
              <>
                {/* Résultats en vue liste */}
                {viewMode === "list" && (
                  <div className="space-y-2.5">
                    {paginatedResults.map((article) => (
                      <Link
                        href={articleHref(article.slug)}
                        key={article.id}
                        className="group flex gap-4 p-4 bg-white rounded-xl border border-gray-100 hover:border-[#0A8A43]/30 hover:shadow-md transition-all"
                      >
                        {article.image && (
                          <div className="relative w-[130px] h-[88px] flex-shrink-0 rounded-lg overflow-hidden bg-gray-100 hidden sm:block">
                            <img
                              src={article.image}
                              alt=""
                              className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
                            />
                            {article.type === "video" && (
                              <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                                <div className="w-8 h-8 bg-[#F21F26] rounded-full flex items-center justify-center">
                                  <Video className="w-3.5 h-3.5 text-white fill-white" />
                                </div>
                              </div>
                            )}
                            {article.type === "pdf" && (
                              <div className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 bg-[#066833] text-white text-[8px] font-bold rounded">
                                PDF
                              </div>
                            )}
                            {article.premium && (
                              <div className="absolute top-1.5 right-1.5 w-5 h-5 bg-[#E8C21A]/90 rounded-full flex items-center justify-center">
                                <Lock className="w-2.5 h-2.5 text-white" />
                              </div>
                            )}
                          </div>
                        )}

                        <div className="flex-1 min-w-0 flex flex-col justify-between gap-1">
                          <div>
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                              <span
                                className="text-[10px] font-bold tracking-wider uppercase"
                                style={{ color: article.rubriqueColor }}
                              >
                                {article.rubrique}
                              </span>
                              <span className="inline-flex items-center gap-1 text-[10px] text-[#98A2B3]">
                                <TypeIcon type={article.type} />
                                {TYPES_CONTENU.find((tc) => tc.id === article.type)?.label || "Article"}
                              </span>
                              {article.premium && <PremiumBadge />}
                            </div>

                            <h3 className="text-[15px] font-bold text-[#1D2939] leading-snug mb-1 group-hover:text-[#0A8A43] transition-colors line-clamp-2">
                              {highlightText(article.title, query)}
                            </h3>

                            {article.excerpt && (
                              <p className="text-xs text-[#667085] leading-relaxed line-clamp-2">
                                {highlightText(article.excerpt, query)}
                              </p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#98A2B3] mt-1">
                            <span className="font-medium text-[#475467]">{article.author}</span>
                            <span className="text-gray-300">·</span>
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" /> {article.date}
                            </span>
                            {article.readTime && (
                              <>
                                <span className="text-gray-300">·</span>
                                <span className="flex items-center gap-1">
                                  <Clock className="w-3 h-3" /> {article.readTime}
                                </span>
                              </>
                            )}
                            {article.views > 5000 && (
                              <>
                                <span className="text-gray-300">·</span>
                                <span className="flex items-center gap-1 text-[#F21F26]">
                                  <TrendingUp className="w-3 h-3" /> {(article.views / 1000).toFixed(1)}k vues
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}

                {/* Résultats en vue grille */}
                {viewMode === "grid" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {paginatedResults.map((article) => (
                      <Link href={articleHref(article.slug)} key={article.id} className="group">
                        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden hover:border-[#0A8A43] hover:shadow-lg transition-all h-full flex flex-col">
                          {article.image && (
                            <div className="relative w-full h-[200px] bg-gray-100 overflow-hidden">
                              <img
                                src={article.image}
                                alt=""
                                className="w-full h-full object-cover group-hover:scale-[1.05] transition-transform duration-500"
                              />
                              {article.premium && (
                                <div className="absolute top-2 right-2">
                                  <div className="w-6 h-6 bg-[#E8C21A]/90 rounded-full flex items-center justify-center">
                                    <Lock className="w-3 h-3 text-white" />
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                          <div className="p-4 flex-1 flex flex-col">
                            <div className="flex items-center gap-2 mb-2">
                              <span
                                className="text-[9px] font-bold tracking-wider uppercase"
                                style={{ color: article.rubriqueColor }}
                              >
                                {article.rubrique}
                              </span>
                              {article.premium && <PremiumBadge />}
                            </div>
                            <h3 className="text-sm font-bold text-[#1D2939] leading-snug mb-2 group-hover:text-[#0A8A43] transition-colors line-clamp-2 font-serif">
                              {highlightText(article.title, query)}
                            </h3>
                            <p className="text-xs text-[#667085] leading-relaxed mb-3 line-clamp-2 flex-1">
                              {highlightText(article.excerpt, query)}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 text-[10px] text-[#98A2B3] border-t border-gray-100 pt-3">
                              <span className="font-medium text-[#475467]">{article.author}</span>
                              <span>|</span>
                              <span>{article.date}</span>
                            </div>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}

                {/* ─── Pagination ─── */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 mt-8 pt-6 border-t border-gray-100">
                    <button
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="w-9 h-9 flex items-center justify-center rounded-lg border border-gray-200 text-[#667085] hover:border-[#0A8A43] hover:text-[#0A8A43] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                      <button
                        key={page}
                        onClick={() => setCurrentPage(page)}
                        className={`w-9 h-9 flex items-center justify-center rounded-lg text-sm font-bold transition-colors ${currentPage === page
                            ? "bg-[#0A8A43] text-white"
                            : "border border-gray-200 text-[#667085] hover:border-[#0A8A43] hover:text-[#0A8A43]"
                          }`}
                      >
                        {page}
                      </button>
                    ))}
                    <button
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      className="w-9 h-9 flex items-center justify-center rounded-lg border border-gray-200 text-[#667085] hover:border-[#0A8A43] hover:text-[#0A8A43] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </>
            )}

            {/* ─── Section : Personnalités ─── */}
            {query.trim() && filteredPersonalities.length > 0 && (
              <div className="mt-10 pt-8 border-t border-gray-100">
                <h3 className="text-xs font-black text-[#1D2939] uppercase tracking-wider mb-4 flex items-center gap-2">
                  <User className="w-4 h-4 text-[#E8C21A]" />
                  {t("search.sections.personalities", { count: filteredPersonalities.length })}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {filteredPersonalities.map((p: any) => (
                    <Link
                      key={p.slug || p.id}
                      href={`/personnalites/${p.slug || p.id}`}
                      className="flex items-center gap-4 px-4 py-3 bg-[#F8F8F5] rounded-xl hover:bg-[#F2F4F0] hover:border-[#0A8A43] border border-transparent transition-all group"
                    >
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#066833] to-[#0A8A43] flex items-center justify-center text-white font-black text-sm flex-shrink-0">
                        {(p.name || "?")[0].toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-[#1D2939] group-hover:text-[#0A8A43] transition-colors truncate">
                          {highlightText(p.name || "", query)}
                        </p>
                        {p.function && (
                          <p className="text-xs text-[#667085] truncate">{p.function}</p>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* ─── Section : Emplois ─── */}
            {query.trim() && filteredJobs.length > 0 && (
              <div className="mt-10 pt-8 border-t border-gray-100">
                <h3 className="text-xs font-black text-[#1D2939] uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-[#1FA9E1]" />
                  {t("search.sections.jobs", { count: filteredJobs.length })}
                </h3>
                <div className="space-y-2">
                  {filteredJobs.map((j: any) => (
                    <Link
                      key={j.id}
                      href={`/emplois/${j.id}`}
                      className="flex items-center justify-between px-4 py-3 bg-[#F8F8F5] rounded-xl hover:bg-[#F2F4F0] border border-transparent hover:border-[#1FA9E1]/30 transition-all group"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-[#1D2939] group-hover:text-[#1FA9E1] transition-colors truncate">
                          {highlightText(j.title || "", query)}
                        </p>
                        <p className="text-xs text-[#667085]">
                          {j.company} {j.location ? `· ${j.location}` : ""}
                        </p>
                      </div>
                      <span className="text-[10px] font-black px-2 py-1 bg-[#1FA9E1]/10 text-[#1FA9E1] rounded uppercase tracking-widest flex-shrink-0 ml-3">
                        {j.type}
                      </span>
                    </Link>
                  ))}
                </div>
                <Link href={`/emplois?q=${encodeURIComponent(query)}`} className="inline-flex items-center gap-1 mt-3 text-xs font-bold text-[#1FA9E1] hover:underline">
                  {t("search.sections.viewAllJobs")} <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}

            {/* ─── Section : Éditions kiosque ─── */}
            {query.trim() && filteredEditions.length > 0 && (
              <div className="mt-10 pt-8 border-t border-gray-100">
                <h3 className="text-xs font-black text-[#1D2939] uppercase tracking-wider mb-4 flex items-center gap-2">
                  <BookMarked className="w-4 h-4 text-[#F21F26]" />
                  {t("search.sections.editions", { count: filteredEditions.length })}
                </h3>
                <div className="flex flex-wrap gap-3">
                  {filteredEditions.map((e: any) => (
                    <Link
                      key={e.id}
                      href={`${ABONNEMENT_BASE_URL}/espace-abonne/lecture/${encodeURIComponent(e.id)}`}
                      className="flex items-center gap-3 px-4 py-3 bg-[#F8F8F5] rounded-xl hover:bg-[#F2F4F0] border border-transparent hover:border-[#F21F26]/20 transition-all group"
                    >
                      {e.coverUrl && (
                        <img src={e.coverUrl} alt="" className="w-10 h-14 object-cover rounded shadow flex-shrink-0" />
                      )}
                      <div>
                        <p className="font-bold text-sm text-[#1D2939] group-hover:text-[#F21F26] transition-colors">
                          Nº {e.num}
                        </p>
                        <p className="text-xs text-[#667085]">{e.date}</p>
                        {e.publication && e.publication !== "Cameroon Tribune" && (
                          <p className="text-[10px] text-[#98A2B3] font-bold uppercase">{e.publication}</p>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
