"use client";

import Link from "next/link";
import { useState, useMemo } from "react";
import { Trash2, Clock, Crown, ChevronRight, Bookmark, BookmarkCheck, Folder, BarChart3, TrendingUp, Grid3X3, List, Search, X, Share2, Download } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useFavorites } from "@/hooks/useFavorites";
import { ScrollReveal } from "@/components/ScrollReveal";
import { useI18n } from "@/i18n/client";

/**
 * PAGE MES FAVORIS � Design Premium
 * 
 * Sections :
 * 1. Hero avec statistiques rapides
 * 2. Barre de contr�le (recherche, filtres, tri, actions group�es)
 * 3. Grille/Liste des favoris avec cartes enrichies
 * 4. Collections par rubrique (vue alternative)
 * 5. �tat vide avec suggestions
 */

export default function Favorites() {
  const {
    favorites,
    count,
    premiumCount,
    freeCount,
    removeFavorite,
    clearAllFavorites,
    getFavoritesByDate,
    getFavoritesByRubric,
  } = useFavorites();

  const [sortBy, setSortBy] = useState<"date" | "rubric">("date");
  const [filterRubric, setFilterRubric] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<"all" | "premium" | "free">("all");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [viewMode, setViewMode] = useState<"grid" | "list" | "collections">("grid");
  const [searchQuery, setSearchQuery] = useState("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Obtenir les favoris tri�s
  const sortedFavorites = sortBy === "date" ? getFavoritesByDate() : getFavoritesByRubric();

  // Appliquer le filtre par rubrique
  const rubricFiltered = filterRubric
    ? sortedFavorites.filter((fav) => fav.rubric.toLowerCase() === filterRubric.toLowerCase())
    : sortedFavorites;

  // Appliquer le filtre par type (premium / gratuit)
  const typeFiltered =
    filterType === "premium"
      ? rubricFiltered.filter((fav) => fav.isPremium)
      : filterType === "free"
      ? rubricFiltered.filter((fav) => !fav.isPremium)
      : rubricFiltered;

  // Appliquer la recherche
  const filteredFavorites = searchQuery.trim()
    ? typeFiltered.filter(
        (fav) =>
          fav.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          fav.author.toLowerCase().includes(searchQuery.toLowerCase()) ||
          fav.excerpt.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : typeFiltered;

  // Obtenir les rubriques uniques avec comptage
  const rubricStats = useMemo(() => {
    const stats: Record<string, { count: number; color: string }> = {};
    favorites.forEach((fav) => {
      if (!stats[fav.rubric]) {
        stats[fav.rubric] = { count: 0, color: fav.rubricColor };
      }
      stats[fav.rubric].count++;
    });
    return stats;
  }, [favorites]);

  const uniqueRubrics = Object.keys(rubricStats).sort();

  // Collections group�es par rubrique
  const collections = useMemo(() => {
    const groups: Record<string, typeof favorites> = {};
    favorites.forEach((fav) => {
      if (!groups[fav.rubric]) groups[fav.rubric] = [];
      groups[fav.rubric].push(fav);
    });
    // Trier chaque groupe par date
    Object.values(groups).forEach((g) => g.sort((a, b) => b.savedAt - a.savedAt));
    return groups;
  }, [favorites]);

  // S�lection
  const toggleSelection = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) newSelected.delete(id);
    else newSelected.add(id);
    setSelectedIds(newSelected);
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredFavorites.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredFavorites.map((fav) => fav.id)));
    }
  };

  const deleteSelected = () => {
    selectedIds.forEach((id) => removeFavorite(id));
    setSelectedIds(new Set());
  };

  // Temps de lecture estim� total
  const totalReadTime = count * 5; // ~5 min par article

  // Date du dernier favori
  const lastSavedDate = favorites.length > 0
    ? new Date(Math.max(...favorites.map((f) => f.savedAt))).toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : null;

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Header />

      <main className="flex-1">
        {/* --------------------------------------- */}
        {/* HERO SECTION */}
        {/* --------------------------------------- */}
        <ScrollReveal variant="fadeUp">
          <div className="bg-gradient-to-br from-[#0A8A43] via-[#066833] to-[#044D24] relative overflow-hidden">
            {/* Motif de fond */}
            <div className="absolute inset-0 opacity-5">
              <div className="absolute top-10 left-10 w-40 h-40 border border-white rounded-full" />
              <div className="absolute top-20 right-20 w-60 h-60 border border-white rounded-full" />
              <div className="absolute bottom-5 left-1/3 w-32 h-32 border border-white rounded-full" />
            </div>

            <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-12 sm:py-16 relative z-10">
              <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8">
                {/* Titre */}
                <div>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 bg-white/10 backdrop-blur-sm rounded-xl flex items-center justify-center">
                      <BookmarkCheck className="w-6 h-6 text-[#E8C21A]" />
                    </div>
                    <span className="text-[11px] font-bold tracking-widest text-green-200 uppercase">Ma biblioth�que</span>
                  </div>
                  <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-3" style={{ fontFamily: "'Merriweather', serif" }}>
                    Mes articles favoris
                  </h1>
                  <p className="text-green-100 text-lg max-w-xl">
                    {count === 0
                      ? "Vous n'avez pas encore sauvegard� d'articles. Parcourez nos rubriques et marquez vos articles pr�f�r�s."
                      : `Retrouvez vos ${count} article${count > 1 ? "s" : ""} sauvegard�${count > 1 ? "s" : ""}, organis�${count > 1 ? "s" : ""} par rubrique et par date.`}
                  </p>
                </div>

                {/* Statistiques rapides */}
                {count > 0 && (
                  <div className="flex gap-4 sm:gap-6">
                    <div className="bg-white/10 backdrop-blur-sm rounded-xl px-5 py-4 text-center min-w-[100px]">
                      <div className="text-2xl sm:text-3xl font-bold text-white">{count}</div>
                      <div className="text-[11px] text-green-200 font-medium mt-1">Articles</div>
                    </div>
                    <div className="bg-white/10 backdrop-blur-sm rounded-xl px-5 py-4 text-center min-w-[100px]">
                      <div className="text-2xl sm:text-3xl font-bold text-[#E8C21A]">{premiumCount}</div>
                      <div className="text-[11px] text-green-200 font-medium mt-1">Premium</div>
                    </div>
                    <div className="bg-white/10 backdrop-blur-sm rounded-xl px-5 py-4 text-center min-w-[100px]">
                      <div className="text-2xl sm:text-3xl font-bold text-white">{uniqueRubrics.length}</div>
                      <div className="text-[11px] text-green-200 font-medium mt-1">Rubriques</div>
                    </div>
                    <div className="hidden sm:block bg-white/10 backdrop-blur-sm rounded-xl px-5 py-4 text-center min-w-[100px]">
                      <div className="text-2xl sm:text-3xl font-bold text-white">~{totalReadTime}<span className="text-lg">min</span></div>
                      <div className="text-[11px] text-green-200 font-medium mt-1">Lecture</div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </ScrollReveal>

        <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-8">
          {count === 0 ? (
            /* --------------------------------------- */
            /* EMPTY STATE */
            /* --------------------------------------- */
            <ScrollReveal variant="fadeUp">
              <div className="text-center py-20">
                <div className="w-24 h-24 bg-gradient-to-br from-[#E8C21A]/20 to-[#0A8A43]/10 rounded-2xl flex items-center justify-center mx-auto mb-8 rotate-6">
                  <Bookmark className="w-12 h-12 text-[#E8C21A] -rotate-6" />
                </div>
                <h2 className="text-2xl font-bold text-[#1D2939] mb-3" style={{ fontFamily: "'Merriweather', serif" }}>
                  Votre biblioth�que est vide
                </h2>
                <p className="text-[#667085] mb-10 max-w-md mx-auto leading-relaxed">
                  Sauvegardez des articles en cliquant sur l'ic�ne <Bookmark className="w-4 h-4 inline text-[#E8C21A]" /> pour les retrouver ici � tout moment.
                </p>

                {/* Suggestions de rubriques */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl mx-auto mb-10">
                  {[
                    { label: "Politique", href: "/politique", color: "#066833" },
                    { label: "�conomie", href: "/economie", color: "#0A8A43" },
                    { label: "International", href: "/international", color: "#1FA9E1" },
                    { label: "Sports", href: "/sports", color: "#0A8A43" },
                  ].map((r) => (
                    <Link
                      key={r.label}
                      href={r.href}
                      className="px-4 py-3 rounded-xl border border-gray-200 hover:border-gray-300 hover:shadow-sm transition-all text-sm font-bold text-[#1D2939] text-center group"
                    >
                      <span className="inline-block w-2 h-2 rounded-full mr-2" style={{ backgroundColor: r.color }} />
                      {r.label}
                    </Link>
                  ))}
                </div>

                <Link
                  href="/"
                  className="inline-flex items-center gap-2 px-8 py-3.5 bg-[#0A8A43] hover:bg-[#066833] text-white font-bold rounded-xl transition-colors shadow-lg shadow-green-900/20"
                >
                  D�couvrir nos articles <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            </ScrollReveal>
          ) : (
            <>
              {/* --------------------------------------- */}
              {/* RUBRIC PILLS (filtres rapides) */}
              {/* --------------------------------------- */}
              <ScrollReveal variant="fadeUp">
                <div className="flex flex-wrap gap-2 mb-6">
                  <button
                    onClick={() => setFilterRubric(null)}
                    className={`px-4 py-2 rounded-full text-sm font-bold transition-all ${
                      !filterRubric
                        ? "bg-[#0A8A43] text-white shadow-md"
                        : "bg-gray-100 text-[#475467] hover:bg-gray-200"
                    }`}
                  >
                    Tout ({count})
                  </button>
                  {uniqueRubrics.map((rubric) => (
                    <button
                      key={rubric}
                      onClick={() => setFilterRubric(filterRubric === rubric ? null : rubric)}
                      className={`px-4 py-2 rounded-full text-sm font-bold transition-all flex items-center gap-1.5 ${
                        filterRubric === rubric
                          ? "text-white shadow-md"
                          : "bg-gray-100 text-[#475467] hover:bg-gray-200"
                      }`}
                      style={filterRubric === rubric ? { backgroundColor: rubricStats[rubric].color } : {}}
                    >
                      <span
                        className="w-2 h-2 rounded-full flex-shrink-0"
                        style={{ backgroundColor: rubricStats[rubric].color }}
                      />
                      {rubric} ({rubricStats[rubric].count})
                    </button>
                  ))}
                </div>
              </ScrollReveal>

              {/* --------------------------------------- */}
              {/* TYPE FILTER (premium / gratuit) */}
              {/* --------------------------------------- */}
              {(premiumCount > 0 && freeCount > 0) && (
                <ScrollReveal variant="fadeUp">
                  <div className="flex items-center gap-2 mb-6">
                    <span className="text-xs font-bold text-[#667085] uppercase tracking-wider mr-1">Type :</span>
                    {([
                      { id: "all",     label: "Tous",     count: count },
                      { id: "premium", label: "Premium",  count: premiumCount },
                      { id: "free",    label: "Gratuits", count: freeCount },
                    ] as const).map(({ id, label, count: c }) => (
                      <button
                        key={id}
                        onClick={() => setFilterType(id)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all border ${
                          filterType === id
                            ? id === "premium"
                              ? "bg-[#E8C21A] text-[#1D2939] border-[#E8C21A]"
                              : "bg-[#0A8A43] text-white border-[#0A8A43]"
                            : "bg-white text-[#475467] border-gray-200 hover:border-gray-300"
                        }`}
                      >
                        {label} ({c})
                      </button>
                    ))}
                  </div>
                </ScrollReveal>
              )}

              {/* --------------------------------------- */}
              {/* CONTROLS BAR */}
              {/* --------------------------------------- */}
              <ScrollReveal variant="fadeUp">
                <div className="mb-8 flex flex-col sm:flex-row items-start sm:items-center gap-4 justify-between bg-[#F8F8F5] rounded-xl p-4">
                  <div className="flex items-center gap-4">
                    {/* Checkbox tout s�lectionner */}
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedIds.size === filteredFavorites.length && filteredFavorites.length > 0}
                        onChange={toggleSelectAll}
                        className="w-4 h-4 rounded border-2 border-gray-300 cursor-pointer accent-[#0A8A43]"
                      />
                      <span className="text-sm text-[#667085]">
                        {selectedIds.size > 0 ? `${selectedIds.size} s�lectionn�${selectedIds.size > 1 ? "s" : ""}` : "Tout"}
                      </span>
                    </label>

                    {/* Recherche */}
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#98A2B3]" />
                      <input
                        type="text"
                        placeholder="Rechercher..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-9 pr-8 py-2 w-48 sm:w-56 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43]/30 focus:border-[#0A8A43] bg-white"
                      />
                      {searchQuery && (
                        <button
                          onClick={() => setSearchQuery("")}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-[#98A2B3] hover:text-[#475467]"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {/* Actions group�es */}
                    {selectedIds.size > 0 && (
                      <button
                        onClick={deleteSelected}
                        className="px-3 py-2 bg-[#F21F26] hover:bg-[#C9171D] text-white font-bold rounded-lg transition-colors flex items-center gap-1.5 text-sm"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Supprimer ({selectedIds.size})
                      </button>
                    )}

                    {/* Tri */}
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as "date" | "rubric")}
                      className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43]/30 bg-white"
                    >
                      <option value="date">Plus r�cent</option>
                      <option value="rubric">Par rubrique</option>
                    </select>

                    {/* Vue */}
                    <div className="flex bg-white border border-gray-200 rounded-lg overflow-hidden">
                      <button
                        onClick={() => setViewMode("grid")}
                        className={`p-2 transition-colors ${viewMode === "grid" ? "bg-[#0A8A43] text-white" : "text-[#667085] hover:bg-gray-50"}`}
                        title="Grille"
                      >
                        <Grid3X3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setViewMode("list")}
                        className={`p-2 transition-colors ${viewMode === "list" ? "bg-[#0A8A43] text-white" : "text-[#667085] hover:bg-gray-50"}`}
                        title="Liste"
                      >
                        <List className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setViewMode("collections")}
                        className={`p-2 transition-colors ${viewMode === "collections" ? "bg-[#0A8A43] text-white" : "text-[#667085] hover:bg-gray-50"}`}
                        title="Collections"
                      >
                        <Folder className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </ScrollReveal>

              {/* R�sultat de recherche */}
              {searchQuery && (
                <p className="text-sm text-[#667085] mb-4">
                  {filteredFavorites.length} r�sultat{filteredFavorites.length !== 1 ? "s" : ""} pour "{searchQuery}"
                </p>
              )}

              {/* --------------------------------------- */}
              {/* COLLECTIONS VIEW */}
              {/* --------------------------------------- */}
              {viewMode === "collections" ? (
                <ScrollReveal variant="fadeUp">
                  <div className="space-y-10">
                    {Object.entries(collections).sort(([a], [b]) => a.localeCompare(b)).map(([rubric, articles]) => (
                      <div key={rubric}>
                        {/* Collection Header */}
                        <div className="flex items-center gap-3 mb-4 pb-3 border-b border-gray-200">
                          <span
                            className="w-3 h-3 rounded-full flex-shrink-0"
                            style={{ backgroundColor: rubricStats[rubric]?.color || "#667085" }}
                          />
                          <h2 className="text-lg font-bold text-[#1D2939]">{rubric}</h2>
                          <span className="text-sm text-[#667085]">({articles.length})</span>
                        </div>

                        {/* Collection Articles */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                          {articles.map((fav) => (
                            <div key={fav.id} className="group relative bg-white border border-gray-100 rounded-xl overflow-hidden hover:shadow-lg hover:border-gray-200 transition-all">
                              {/* Image */}
                              <div className="relative h-40 bg-gray-100 overflow-hidden">
                                {fav.imageUrl ? (
                                  <img src={fav.imageUrl} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200">
                                    <Bookmark className="w-8 h-8 text-gray-300" />
                                  </div>
                                )}
                                {fav.isPremium && (
                                  <div className="absolute top-2 right-2 inline-flex items-center gap-1 px-2 py-0.5 bg-[#E8C21A]/90 text-[#1D2939] text-[9px] font-bold rounded">
                                    <Crown className="w-2.5 h-2.5" /> PREMIUM
                                  </div>
                                )}
                                {/* Delete button overlay */}
                                <button
                                  onClick={(e) => { e.preventDefault(); removeFavorite(fav.id); }}
                                  className="absolute top-2 left-2 p-1.5 bg-black/30 hover:bg-[#F21F26] text-white rounded-full opacity-0 group-hover:opacity-100 transition-all"
                                  title="Retirer des favoris"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>

                              {/* Content */}
                              <Link href={fav.slug ? `/article/${fav.slug}` : "#"} className="block p-4">
                                <h3 className="font-bold text-[#1D2939] text-sm mb-1.5 line-clamp-2 group-hover:text-[#0A8A43] transition-colors" style={{ fontFamily: "'Merriweather', serif" }}>
                                  {fav.title}
                                </h3>
                                <p className="text-xs text-[#667085] line-clamp-2 mb-2">{fav.excerpt}</p>
                                <div className="flex items-center justify-between text-[10px] text-[#98A2B3]">
                                  <span>{fav.author}</span>
                                  <span className="flex items-center gap-1">
                                    <Clock className="w-3 h-3" />
                                    {new Date(fav.savedAt).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}
                                  </span>
                                </div>
                              </Link>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollReveal>
              ) : viewMode === "grid" ? (
                /* --------------------------------------- */
                /* GRID VIEW */
                /* --------------------------------------- */
                <ScrollReveal variant="fadeUp">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredFavorites.map((fav) => (
                      <div
                        key={fav.id}
                        className="group relative bg-white border border-gray-100 rounded-xl overflow-hidden hover:shadow-lg hover:border-gray-200 transition-all"
                      >
                        {/* Checkbox */}
                        <div className="absolute top-3 left-3 z-10">
                          <input
                            type="checkbox"
                            checked={selectedIds.has(fav.id)}
                            onChange={() => toggleSelection(fav.id)}
                            className="w-4 h-4 rounded border-2 border-white/80 cursor-pointer accent-[#0A8A43] shadow-sm"
                          />
                        </div>

                        {/* Image */}
                        <div className="relative h-48 bg-gray-100 overflow-hidden">
                          {fav.imageUrl ? (
                            <img src={fav.imageUrl} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200">
                              <Bookmark className="w-10 h-10 text-gray-300" />
                            </div>
                          )}
                          {fav.isPremium && (
                            <div className="absolute top-3 right-3 inline-flex items-center gap-1 px-2 py-0.5 bg-[#E8C21A]/90 text-[#1D2939] text-[9px] font-bold rounded">
                              <Crown className="w-2.5 h-2.5" /> PREMIUM
                            </div>
                          )}
                          {/* Delete overlay */}
                          <button
                            onClick={(e) => { e.preventDefault(); removeFavorite(fav.id); }}
                            className="absolute bottom-3 right-3 p-2 bg-black/40 hover:bg-[#F21F26] text-white rounded-lg opacity-0 group-hover:opacity-100 transition-all backdrop-blur-sm"
                            title="Retirer des favoris"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Content */}
                        <Link href={fav.slug ? `/article/${fav.slug}` : "#"} className="block p-4">
                          {/* Rubric badge */}
                          <div className="flex items-center gap-2 mb-2">
                            <span
                              className="inline-block px-2.5 py-0.5 text-white text-[9px] font-bold tracking-wider rounded"
                              style={{ backgroundColor: fav.rubricColor }}
                            >
                              {fav.rubric}
                            </span>
                            <span className="text-[10px] text-[#98A2B3] flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              Sauv� le {new Date(fav.savedAt).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}
                            </span>
                          </div>

                          {/* Title */}
                          <h3 className="font-bold text-[#1D2939] mb-2 line-clamp-2 group-hover:text-[#0A8A43] transition-colors" style={{ fontFamily: "'Merriweather', serif" }}>
                            {fav.title}
                          </h3>

                          {/* Excerpt */}
                          <p className="text-sm text-[#667085] mb-3 line-clamp-2">{fav.excerpt}</p>

                          {/* Meta */}
                          <div className="flex items-center justify-between text-xs text-[#98A2B3]">
                            <span>Par {fav.author}</span>
                            <span>{fav.date}</span>
                          </div>
                        </Link>
                      </div>
                    ))}
                  </div>
                </ScrollReveal>
              ) : (
                /* --------------------------------------- */
                /* LIST VIEW */
                /* --------------------------------------- */
                <ScrollReveal variant="fadeUp">
                  <div className="divide-y divide-gray-100">
                    {filteredFavorites.map((fav) => (
                      <div key={fav.id} className="group flex gap-4 py-4 first:pt-0">
                        {/* Checkbox */}
                        <div className="flex items-start pt-1">
                          <input
                            type="checkbox"
                            checked={selectedIds.has(fav.id)}
                            onChange={() => toggleSelection(fav.id)}
                            className="w-4 h-4 rounded border-2 border-gray-300 cursor-pointer accent-[#0A8A43]"
                          />
                        </div>

                        {/* Image */}
                        {fav.imageUrl && (
                          <div className="flex-shrink-0 w-36 h-24 overflow-hidden rounded-lg bg-gray-100 relative">
                            <img src={fav.imageUrl} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                            {fav.isPremium && (
                              <span className="absolute top-1 right-1 flex items-center gap-0.5 px-1 py-0.5 bg-[#E8C21A] text-[#1D2939] text-[7px] font-bold rounded">
                                <Crown className="w-2 h-2" />
                              </span>
                            )}
                          </div>
                        )}

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span
                              className="inline-block px-2 py-0.5 text-white text-[9px] font-bold tracking-wider rounded"
                              style={{ backgroundColor: fav.rubricColor }}
                            >
                              {fav.rubric}
                            </span>
                            <span className="text-[10px] text-[#98A2B3]">
                              Sauv� le {new Date(fav.savedAt).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}
                            </span>
                          </div>
                          <Link href={fav.slug ? `/article/${fav.slug}` : "#"}>
                            <h3 className="text-[15px] font-bold text-[#1D2939] leading-snug mb-1 group-hover:text-[#0A8A43] transition-colors line-clamp-1" style={{ fontFamily: "'Merriweather', serif" }}>
                              {fav.title}
                            </h3>
                          </Link>
                          <p className="text-sm text-[#475467] line-clamp-1 mb-1.5">{fav.excerpt}</p>
                          <div className="flex items-center gap-3 text-xs text-[#98A2B3]">
                            <span>{fav.author}</span>
                            <span>{fav.date}</span>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <Link
                            href={fav.slug ? `/article/${fav.slug}` : "#"}
                            className="px-3 py-1.5 bg-[#F0FFF4] text-[#0A8A43] font-bold text-xs rounded-lg hover:bg-[#0A8A43] hover:text-white transition-colors"
                          >
                            Lire
                          </Link>
                          <button
                            onClick={() => removeFavorite(fav.id)}
                            className="p-1.5 text-[#98A2B3] hover:text-[#F21F26] transition-colors rounded-lg hover:bg-red-50"
                            title="Supprimer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollReveal>
              )}

              {/* R�sultats vides apr�s filtrage */}
              {filteredFavorites.length === 0 && count > 0 && (
                <div className="text-center py-16">
                  <Search className="w-10 h-10 text-gray-300 mx-auto mb-4" />
                  <p className="text-[#667085] mb-2">Aucun r�sultat trouv�</p>
                  <button
                    onClick={() => { setSearchQuery(""); setFilterRubric(null); setFilterType("all"); }}
                    className="text-sm text-[#0A8A43] hover:underline font-bold"
                  >
                    R�initialiser les filtres
                  </button>
                </div>
              )}

              {/* --------------------------------------- */}
              {/* FOOTER ACTIONS */}
              {/* --------------------------------------- */}
              {count > 0 && (
                <ScrollReveal variant="fadeUp">
                  <div className="mt-12 pt-8 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="text-sm text-[#667085]">
                      {lastSavedDate && (
                        <span>Dernier ajout : {lastSavedDate}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-4">
                      {/* Supprimer tout */}
                      {showDeleteConfirm ? (
                        <div className="flex items-center gap-2 bg-red-50 px-4 py-2 rounded-lg border border-red-200">
                          <span className="text-sm text-[#F21F26] font-bold">Confirmer la suppression ?</span>
                          <button
                            onClick={() => { clearAllFavorites(); setSelectedIds(new Set()); setShowDeleteConfirm(false); }}
                            className="px-3 py-1 bg-[#F21F26] text-white text-sm font-bold rounded-md hover:bg-[#C9171D] transition-colors"
                          >
                            Oui
                          </button>
                          <button
                            onClick={() => setShowDeleteConfirm(false)}
                            className="px-3 py-1 bg-white text-[#667085] text-sm font-bold rounded-md border border-gray-200 hover:bg-gray-50 transition-colors"
                          >
                            Non
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setShowDeleteConfirm(true)}
                          className="text-sm text-[#F21F26] hover:underline font-bold flex items-center gap-1.5"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Vider la biblioth�que
                        </button>
                      )}
                    </div>
                  </div>
                </ScrollReveal>
              )}
            </>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
