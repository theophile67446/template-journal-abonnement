import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search, ChevronRight, TrendingUp, Users, Crown, Eye, ArrowRight,
  Building2, Landmark, Palette, Trophy, GraduationCap, Briefcase,
  Globe, Heart, Filter, X, Star, Clock, Flame, ChevronDown
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Link } from "wouter";
import { ScrollReveal, StaggerContainer, StaggerItem, AnimatedCounter } from "@/components/ScrollReveal";
import { ShareButtons } from "@/components/ShareButtons";
import PersonalityAvatar, { PersonalityAvatarCompact } from "@/components/PersonalityAvatar";

/**
 * PAGE PERSONNALITÉS — Produit digital interactif
 * 
 * Pas un simple annuaire : une base de référence nationale connectée à l'actualité.
 * - Hero avec personnalité mise en avant
 * - Recherche intelligente avec auto-complétion
 * - Filtres avancés (fonction, secteur, institution)
 * - Navigation par univers (gouvernement, entreprises, culture, etc.)
 * - Sections tendances (les plus consultées / actives dans l'actualité)
 * - Maillage interne avec les articles
 */

// ═══════════════════════════════════════
// DONNÉES MOCK — Personnalités camerounaises
// ═══════════════════════════════════════

const PERSONALITIES = [
  {
    id: "paul-biya",
    name: "Paul BIYA",
    function: "Président de la République du Cameroun",
    institution: "Présidence de la République",
    sector: "gouvernement",
    photo: "/images/personalities/paul-biya.jpg",
    badge: "Chef de l'État",
    badgeColor: "#066833",
    trending: true,
    views: 45200,
    articlesCount: 342,
    lastActivity: "Audience avec le Nonce apostolique en préparation de la visite du Pape Léon XIV",
    lastActivityDate: "24 Mar 2026",
    tags: ["Présidentiel", "Diplomatie", "Gouvernance"],
  },
  {
    id: "joseph-dion-ngute",
    name: "Joseph DION NGUTE",
    function: "Premier Ministre, Chef du Gouvernement",
    institution: "Primature",
    sector: "gouvernement",
    photo: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=400&fit=crop&crop=face",
    badge: "Premier Ministre",
    badgeColor: "#066833",
    trending: true,
    views: 28700,
    articlesCount: 187,
    lastActivity: "Conseil de cabinet sur les préparatifs de la MC14 de l'OMC",
    lastActivityDate: "23 Mar 2026",
    tags: ["Gouvernement", "Économie", "MC14"],
  },
  {
    id: "ferdinand-ngoh-ngoh",
    name: "Ferdinand NGOH NGOH",
    function: "Secrétaire Général de la Présidence de la République",
    institution: "Présidence de la République",
    sector: "gouvernement",
    photo: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400&h=400&fit=crop&crop=face",
    badge: "SG/PR",
    badgeColor: "#066833",
    trending: false,
    views: 18400,
    articlesCount: 124,
    lastActivity: "Coordination des préparatifs de la visite apostolique du Pape",
    lastActivityDate: "22 Mar 2026",
    tags: ["Présidentiel", "Administration"],
  },
  {
    id: "louis-paul-motaze",
    name: "Louis Paul MOTAZE",
    function: "Ministre des Finances",
    institution: "Ministère des Finances",
    sector: "gouvernement",
    photo: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=400&h=400&fit=crop&crop=face",
    badge: "Ministre",
    badgeColor: "#0A8A43",
    trending: true,
    views: 15800,
    articlesCount: 98,
    lastActivity: "Présentation du budget révisé 2026 devant l'Assemblée nationale",
    lastActivityDate: "21 Mar 2026",
    tags: ["Économie", "Budget", "Finances"],
  },
  {
    id: "samuel-etoo",
    name: "Samuel ETO'O",
    function: "Président de la FECAFOOT",
    institution: "FECAFOOT",
    sector: "sports",
    photo: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400&h=400&fit=crop&crop=face",
    badge: "Sports",
    badgeColor: "#0A8A43",
    trending: true,
    views: 52300,
    articlesCount: 215,
    lastActivity: "Annonce du nouveau sélectionneur des Lions Indomptables",
    lastActivityDate: "20 Mar 2026",
    tags: ["Sports", "Football", "FECAFOOT"],
  },
  {
    id: "celestin-tawamba",
    name: "Célestin TAWAMBA",
    function: "Président du GICAM",
    institution: "GICAM",
    sector: "entreprises",
    photo: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&h=400&fit=crop&crop=face",
    badge: "Patronat",
    badgeColor: "#1FA9E1",
    trending: false,
    views: 9800,
    articlesCount: 67,
    lastActivity: "Forum économique Cameroun-France : signature de 12 accords commerciaux",
    lastActivityDate: "19 Mar 2026",
    tags: ["Économie", "Entreprises", "GICAM"],
  },
  {
    id: "narcisse-mouelle-kombi",
    name: "Narcisse MOUELLE KOMBI",
    function: "Ministre des Arts et de la Culture",
    institution: "MINAC",
    sector: "culture",
    photo: "https://images.unsplash.com/photo-1531384441138-2736e62e0919?w=400&h=400&fit=crop&crop=face",
    badge: "Culture",
    badgeColor: "#E8C21A",
    trending: false,
    views: 7200,
    articlesCount: 45,
    lastActivity: "Inauguration du nouveau Musée National du Cameroun",
    lastActivityDate: "18 Mar 2026",
    tags: ["Culture", "Patrimoine", "Arts"],
  },
  {
    id: "fame-ndongo",
    name: "Jacques FAME NDONGO",
    function: "Ministre de l'Enseignement Supérieur",
    institution: "MINESUP",
    sector: "education",
    photo: "https://images.unsplash.com/photo-1552058544-f2b08422138a?w=400&h=400&fit=crop&crop=face",
    badge: "Éducation",
    badgeColor: "#0A8A43",
    trending: false,
    views: 11200,
    articlesCount: 89,
    lastActivity: "Rentrée académique 2026 : nouvelles mesures pour les universités d'État",
    lastActivityDate: "17 Mar 2026",
    tags: ["Éducation", "Universités", "Recherche"],
  },
  {
    id: "rene-sadi",
    name: "René Emmanuel SADI",
    function: "Ministre de la Communication",
    institution: "MINCOM",
    sector: "gouvernement",
    photo: "https://images.unsplash.com/photo-1566492031773-4f4e44671857?w=400&h=400&fit=crop&crop=face",
    badge: "Communication",
    badgeColor: "#066833",
    trending: false,
    views: 8900,
    articlesCount: 76,
    lastActivity: "Conférence de presse sur la régulation des médias numériques",
    lastActivityDate: "16 Mar 2026",
    tags: ["Communication", "Médias", "Régulation"],
  },
  {
    id: "dieudonne-ivaha-diboua",
    name: "Dieudonné IVAHA DIBOUA",
    function: "Gouverneur de la Région du Littoral",
    institution: "Gouvernorat du Littoral",
    sector: "gouvernement",
    photo: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=400&h=400&fit=crop&crop=face",
    badge: "Gouverneur",
    badgeColor: "#0A8A43",
    trending: false,
    views: 6500,
    articlesCount: 34,
    lastActivity: "Plan d'urgence contre les inondations à Douala",
    lastActivityDate: "15 Mar 2026",
    tags: ["Régions", "Littoral", "Douala"],
  },
  {
    id: "vera-songwe",
    name: "Vera SONGWE",
    function: "Économiste, Ancienne Secrétaire Exécutive de la CEA",
    institution: "Nations Unies / CEA",
    sector: "international",
    photo: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&h=400&fit=crop&crop=face",
    badge: "International",
    badgeColor: "#1FA9E1",
    trending: true,
    views: 13400,
    articlesCount: 56,
    lastActivity: "Keynote au Forum Économique Mondial sur la dette africaine",
    lastActivityDate: "14 Mar 2026",
    tags: ["International", "Économie", "ONU"],
  },
  {
    id: "blaise-djounang",
    name: "Blaise DJOUNANG",
    function: "Fondateur & CEO, Kiro'o Games",
    institution: "Kiro'o Games",
    sector: "entreprises",
    photo: "https://images.unsplash.com/photo-1507591064344-4c6ce005b128?w=400&h=400&fit=crop&crop=face",
    badge: "Tech",
    badgeColor: "#1FA9E1",
    trending: false,
    views: 8100,
    articlesCount: 23,
    lastActivity: "Levée de fonds de 5 milliards FCFA pour l'expansion en Afrique de l'Ouest",
    lastActivityDate: "12 Mar 2026",
    tags: ["Tech", "Startups", "Jeux vidéo"],
  },
];

const SECTORS = [
  { id: "all", label: "Tous", icon: Users, count: PERSONALITIES.length },
  { id: "gouvernement", label: "Gouvernement", icon: Landmark, count: 6 },
  { id: "entreprises", label: "Entreprises", icon: Briefcase, count: 2 },
  { id: "sports", label: "Sports", icon: Trophy, count: 1 },
  { id: "culture", label: "Culture", icon: Palette, count: 1 },
  { id: "education", label: "Éducation", icon: GraduationCap, count: 1 },
  { id: "international", label: "International", icon: Globe, count: 1 },
];

const SEARCH_SUGGESTIONS = [
  "Paul Biya", "Samuel Eto'o", "Premier Ministre", "FECAFOOT",
  "Ministre des Finances", "GICAM", "Gouverneur", "MC14",
];

export default function Personalities() {
  const [searchQuery, setSearchQuery] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeSector, setActiveSector] = useState("all");
  const [sortBy, setSortBy] = useState<"trending" | "views" | "recent">("trending");
  const [showFilters, setShowFilters] = useState(false);

  // Personnalité mise en avant (Hero)
  const featured = PERSONALITIES[0];

  // Filtrage et tri
  const filteredPersonalities = useMemo(() => {
    let result = PERSONALITIES.filter((p) => p.id !== featured.id);

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.function.toLowerCase().includes(q) ||
          p.institution.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
      );
    }

    if (activeSector !== "all") {
      result = result.filter((p) => p.sector === activeSector);
    }

    if (sortBy === "trending") {
      result.sort((a, b) => (b.trending ? 1 : 0) - (a.trending ? 1 : 0) || b.views - a.views);
    } else if (sortBy === "views") {
      result.sort((a, b) => b.views - a.views);
    } else {
      result.sort((a, b) => b.articlesCount - a.articlesCount);
    }

    return result;
  }, [searchQuery, activeSector, sortBy]);

  const trendingPersonalities = PERSONALITIES.filter((p) => p.trending).slice(0, 5);

  const suggestions = searchQuery.length > 0
    ? SEARCH_SUGGESTIONS.filter((s) => s.toLowerCase().includes(searchQuery.toLowerCase()))
    : SEARCH_SUGGESTIONS.slice(0, 5);

  return (
    <div className="min-h-screen bg-[#F8F8F5]">
      <Header />

      {/* ═══════════════════════════════════════
          HERO — Personnalité mise en avant
      ═══════════════════════════════════════ */}
      <section className="bg-gradient-to-br from-[#066833] via-[#0A8A43] to-[#066833] relative overflow-hidden">
        {/* Subtle pattern overlay */}
        <div className="absolute inset-0 opacity-5" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }} />

        <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-12 lg:py-16 relative z-10">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-2 text-xs text-green-200 mb-8">
            <Link href="/" className="hover:text-white transition-colors">Accueil</Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-white font-medium">Personnalités</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left: Content */}
            <div className="lg:col-span-7">
              <div className="flex items-center gap-2 mb-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/15 text-white text-xs font-bold tracking-wider rounded-full backdrop-blur-sm">
                  <Star className="w-3 h-3 text-[#E8C21A]" /> PERSONNALITÉ À LA UNE
                </span>
              </div>
              <h1 className="text-4xl lg:text-5xl font-bold text-white mb-3 leading-tight">
                {featured.name}
              </h1>
              <p className="text-lg text-green-100 mb-2 font-medium">{featured.function}</p>
              <p className="text-sm text-green-200 mb-6">{featured.institution}</p>

              {/* Last activity */}
              <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 mb-6 border border-white/10">
                <div className="flex items-center gap-2 mb-2">
                  <Flame className="w-4 h-4 text-[#E8C21A]" />
                  <span className="text-xs font-bold text-[#E8C21A] uppercase tracking-wider">En ce moment</span>
                  <span className="text-xs text-green-200 ml-auto">{featured.lastActivityDate}</span>
                </div>
                <p className="text-sm text-white leading-relaxed">{featured.lastActivity}</p>
              </div>

              <div className="flex items-center gap-6 mb-6">
                <div className="text-center">
                  <p className="text-2xl font-bold text-white">{featured.articlesCount}</p>
                  <p className="text-[10px] text-green-200 uppercase tracking-wider">Articles</p>
                </div>
                <div className="w-px h-10 bg-white/20" />
                <div className="text-center">
                  <p className="text-2xl font-bold text-white">{(featured.views / 1000).toFixed(1)}k</p>
                  <p className="text-[10px] text-green-200 uppercase tracking-wider">Consultations</p>
                </div>
                <div className="w-px h-10 bg-white/20" />
                <div className="flex gap-1">
                  {featured.tags.map((tag) => (
                    <span key={tag} className="px-2 py-0.5 bg-white/10 text-green-100 text-[10px] font-medium rounded">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <Link
                href={`/personnalite/${featured.id}`}
                className="inline-flex items-center gap-2 px-6 py-3 bg-white text-[#066833] font-bold text-sm rounded-lg hover:bg-green-50 transition-colors shadow-lg"
              >
                Voir le profil complet <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Right: Photo */}
            <div className="lg:col-span-5 flex justify-center lg:justify-end">
              <div className="relative">
                <div className="w-64 h-64 lg:w-80 lg:h-80 rounded-2xl overflow-hidden border-4 border-white/20 shadow-2xl">
                  <img
                    src={featured.photo}
                    alt={featured.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                {/* Badge */}
                <div
                  className="absolute -bottom-3 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full text-white text-xs font-bold shadow-lg"
                  style={{ backgroundColor: featured.badgeColor }}
                >
                  {featured.badge}
                </div>
                {/* Trending indicator */}
                <div className="absolute -top-2 -right-2 w-10 h-10 bg-[#E8C21A] rounded-full flex items-center justify-center shadow-lg">
                  <TrendingUp className="w-5 h-5 text-white" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════
          RECHERCHE & FILTRES (STATIQUE)
      ═══════════════════════════════════════ */}
      <section className="bg-white border-b border-gray-200 py-4 shadow-sm">
        <div className="max-w-[1280px] mx-auto px-4 lg:px-8">
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
            {/* Search bar */}
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#667085]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                placeholder="Rechercher une personnalité (nom, fonction, institution...)"
                className="w-full pl-12 pr-4 py-3 bg-[#F8F8F5] border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43]/30 focus:border-[#0A8A43] transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center hover:bg-gray-300 transition-colors"
                >
                  <X className="w-3 h-3 text-[#475467]" />
                </button>
              )}

              {/* Suggestions dropdown */}
              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-xl z-50 overflow-hidden">
                  <div className="px-3 py-2 bg-[#F8F8F5] border-b border-gray-100">
                    <span className="text-[10px] font-bold text-[#667085] uppercase tracking-wider">
                      {searchQuery ? "Suggestions" : "Recherches populaires"}
                    </span>
                  </div>
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      onMouseDown={() => {
                        setSearchQuery(s);
                        setShowSuggestions(false);
                      }}
                      className="w-full text-left px-4 py-2.5 text-sm text-[#1D2939] hover:bg-[#F8F8F5] transition-colors flex items-center gap-2"
                    >
                      <Search className="w-3.5 h-3.5 text-[#667085]" />
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Sort & Filters */}
            <div className="flex items-center gap-2">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as "trending" | "views" | "recent")}
                className="px-3 py-3 bg-[#F8F8F5] border border-gray-200 rounded-lg text-sm text-[#1D2939] focus:outline-none focus:ring-2 focus:ring-[#0A8A43]/30"
              >
                <option value="trending">Tendances</option>
                <option value="views">Plus consultées</option>
                <option value="recent">Plus actives</option>
              </select>

              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`flex items-center gap-1.5 px-3 py-3 border rounded-lg text-sm font-medium transition-colors ${
                  showFilters
                    ? "bg-[#0A8A43] text-white border-[#0A8A43]"
                    : "bg-[#F8F8F5] text-[#475467] border-gray-200 hover:border-[#0A8A43]"
                }`}
              >
                <Filter className="w-4 h-4" />
                <span className="hidden sm:inline">Filtres</span>
              </button>
            </div>
          </div>

          {/* Sector filters (expanded) */}
          {showFilters && (
            <div className="mt-3 pt-3 border-t border-gray-100">
              <div className="flex flex-wrap gap-2">
                {SECTORS.map(({ id, label, icon: Icon, count }) => (
                  <button
                    key={id}
                    onClick={() => setActiveSector(id)}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-all ${
                      activeSector === id
                        ? "bg-[#0A8A43] text-white shadow-sm"
                        : "bg-[#F8F8F5] text-[#475467] hover:bg-gray-200"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {label}
                    <span className={`ml-1 px-1.5 py-0.5 rounded text-[10px] ${
                      activeSector === id ? "bg-white/20" : "bg-gray-200"
                    }`}>
                      {count}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ═══════════════════════════════════════
          NAVIGATION PAR UNIVERS
      ═══════════════════════════════════════ */}
      <ScrollReveal variant="fadeUp">
        <section className="max-w-[1280px] mx-auto px-4 lg:px-8 py-10">
          <h2 className="text-xl font-bold text-[#1D2939] mb-6 flex items-center gap-2">
            <div className="w-1 h-6 bg-[#0A8A43] rounded-full" />
            Explorer par univers
          </h2>
          <StaggerContainer className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: "Gouvernement", icon: Landmark, color: "#066833", count: 6, sector: "gouvernement" },
              { label: "Entreprises", icon: Briefcase, color: "#1FA9E1", count: 2, sector: "entreprises" },
              { label: "Sports", icon: Trophy, color: "#0A8A43", count: 1, sector: "sports" },
              { label: "Culture", icon: Palette, color: "#E8C21A", count: 1, sector: "culture" },
              { label: "Éducation", icon: GraduationCap, color: "#066833", count: 1, sector: "education" },
              { label: "International", icon: Globe, color: "#1FA9E1", count: 1, sector: "international" },
            ].map(({ label, icon: Icon, color, count, sector }) => (
              <StaggerItem key={label} variant="scaleIn">
                <button
                  onClick={() => {
                    setActiveSector(sector);
                    setShowFilters(true);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="w-full bg-white rounded-xl p-5 border border-gray-100 hover:border-gray-300 hover:shadow-md transition-all text-center group"
                >
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform"
                    style={{ backgroundColor: `${color}15` }}
                  >
                    <Icon className="w-6 h-6" style={{ color }} />
                  </div>
                  <p className="text-sm font-bold text-[#1D2939] mb-0.5">{label}</p>
                  <p className="text-xs text-[#667085]">{count} profils</p>
                </button>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </section>
      </ScrollReveal>

      {/* ═══════════════════════════════════════
          PERSONNALITÉS TENDANCES
      ═══════════════════════════════════════ */}
      <ScrollReveal variant="fadeUp">
        <section className="bg-white border-y border-gray-100">
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-10">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-[#1D2939] flex items-center gap-2">
                <div className="w-1 h-6 bg-[#F21F26] rounded-full" />
                <TrendingUp className="w-5 h-5 text-[#F21F26]" />
                Personnalités tendances
              </h2>
              <span className="text-xs text-[#667085]">Basé sur l'actualité récente</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {trendingPersonalities.map((p, index) => (
                <Link
                  key={p.id}
                  href={`/personnalite/${p.id}`}
                  className="group bg-[#F8F8F5] rounded-xl p-4 hover:bg-white hover:shadow-lg hover:border-[#0A8A43] border border-transparent transition-all"
                >
                  <div className="flex items-start gap-3 mb-3">
                    <span className="text-2xl font-bold text-[#0A8A43]/20 leading-none">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div className="flex-shrink-0">
                      <PersonalityAvatarCompact
                        name={p.name}
                        category={p.sector as any}
                        imageUrl={p.photo}
                        enableRealImages={p.id === 'paul-biya'}
                      />
                    </div>
                  </div>
                  <h3 className="text-sm font-bold text-[#1D2939] group-hover:text-[#0A8A43] transition-colors mb-0.5">
                    {p.name}
                  </h3>
                  <p className="text-[11px] text-[#667085] line-clamp-1 mb-2">{p.function}</p>
                  <div className="flex items-center gap-2 text-[10px] text-[#667085]">
                    <span className="flex items-center gap-0.5">
                      <Eye className="w-3 h-3" /> {(p.views / 1000).toFixed(1)}k
                    </span>
                    <span className="flex items-center gap-0.5">
                      <Flame className="w-3 h-3 text-[#F21F26]" /> Tendance
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* ═══════════════════════════════════════
          CHIFFRES CLÉS
      ═══════════════════════════════════════ */}
      <ScrollReveal variant="fadeUp">
        <section className="bg-[#066833] py-10">
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 text-center">
              {[
                { value: 250, suffix: "+", label: "Personnalités référencées" },
                { value: 12, suffix: "", label: "Secteurs couverts" },
                { value: 4500, suffix: "+", label: "Articles liés" },
                { value: 180, suffix: "k", label: "Consultations / mois" },
              ].map(({ value, suffix, label }) => (
                <div key={label}>
                  <p className="text-3xl lg:text-4xl font-bold text-white mb-1">
                    <AnimatedCounter target={value} suffix={suffix} />
                  </p>
                  <p className="text-xs text-green-200 uppercase tracking-wider">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* ═══════════════════════════════════════
          ANNUAIRE PRINCIPAL — Grille de personnalités
      ═══════════════════════════════════════ */}
      <section className="max-w-[1280px] mx-auto px-4 lg:px-8 py-10">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-[#1D2939] flex items-center gap-2">
            <div className="w-1 h-6 bg-[#0A8A43] rounded-full" />
            {activeSector === "all" ? "Toutes les personnalités" : SECTORS.find((s) => s.id === activeSector)?.label}
            <span className="text-sm font-normal text-[#667085] ml-2">
              ({filteredPersonalities.length} résultat{filteredPersonalities.length > 1 ? "s" : ""})
            </span>
          </h2>
        </div>

        {filteredPersonalities.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl border border-gray-100">
            <Users className="w-12 h-12 text-[#667085] mx-auto mb-4 opacity-40" />
            <p className="text-lg font-bold text-[#1D2939] mb-2">Aucun résultat trouvé</p>
            <p className="text-sm text-[#667085] mb-4">Essayez de modifier vos critères de recherche ou de filtrage.</p>
            <button
              onClick={() => { setSearchQuery(""); setActiveSector("all"); }}
              className="px-4 py-2 bg-[#0A8A43] text-white text-sm font-bold rounded-lg hover:bg-[#066833] transition-colors"
            >
              Réinitialiser les filtres
            </button>
          </div>
        ) : (
          <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredPersonalities.map((p) => (
              <StaggerItem key={p.id} variant="fadeUp">
                <Link
                  href={`/personnalite/${p.id}`}
                  className="group bg-white rounded-xl border border-gray-100 overflow-hidden hover:shadow-lg hover:border-[#0A8A43]/30 transition-all block"
                >
                  {/* Card Header */}
                  <div className="p-5 pb-4">
                    <div className="flex items-start gap-4">
                      <div className="relative flex-shrink-0">
                        <div>
                        <PersonalityAvatar
                          name={p.name}
                          category={p.sector as any}
                          imageUrl={p.photo}
                          size="md"
                          enableRealImages={p.id === 'paul-biya'}
                          className="w-16 h-16"
                        />
                      </div>
                        {p.trending && (
                          <div className="absolute -top-1 -right-1 w-5 h-5 bg-[#F21F26] rounded-full flex items-center justify-center">
                            <TrendingUp className="w-3 h-3 text-white" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="text-base font-bold text-[#1D2939] group-hover:text-[#0A8A43] transition-colors truncate">
                            {p.name}
                          </h3>
                        </div>
                        <p className="text-xs text-[#475467] line-clamp-1 mb-1">{p.function}</p>
                        <span
                          className="inline-flex items-center px-2 py-0.5 text-white text-[9px] font-bold tracking-wider rounded"
                          style={{ backgroundColor: p.badgeColor }}
                        >
                          {p.badge}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Last Activity */}
                  <div className="mx-5 mb-4 p-3 bg-[#F8F8F5] rounded-lg border border-gray-50">
                    <div className="flex items-center gap-1.5 mb-1">
                      <Clock className="w-3 h-3 text-[#0A8A43]" />
                      <span className="text-[10px] font-bold text-[#0A8A43] uppercase tracking-wider">Dernière activité</span>
                    </div>
                    <p className="text-xs text-[#475467] leading-relaxed line-clamp-2">{p.lastActivity}</p>
                    <p className="text-[10px] text-[#667085] mt-1">{p.lastActivityDate}</p>
                  </div>

                  {/* Card Footer */}
                  <div className="px-5 pb-4 flex items-center justify-between">
                    <div className="flex items-center gap-3 text-[10px] text-[#667085]">
                      <span className="flex items-center gap-0.5">
                        <Eye className="w-3 h-3" /> {(p.views / 1000).toFixed(1)}k vues
                      </span>
                      <span>{p.articlesCount} articles</span>
                    </div>
                    <div className="flex gap-1">
                      {p.tags.slice(0, 2).map((tag) => (
                        <span key={tag} className="px-1.5 py-0.5 bg-gray-100 text-[#667085] text-[9px] font-medium rounded">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </Link>
              </StaggerItem>
            ))}
          </StaggerContainer>
        )}

        {/* Load more */}
        {filteredPersonalities.length > 0 && (
          <div className="text-center mt-8">
            <button className="px-8 py-3 bg-white border-2 border-[#0A8A43] text-[#0A8A43] font-bold text-sm rounded-lg hover:bg-[#0A8A43] hover:text-white transition-colors">
              Voir plus de personnalités
            </button>
          </div>
        )}
      </section>

      {/* ═══════════════════════════════════════
          PERSONNALITÉS À LA UNE (liées à l'actualité)
      ═══════════════════════════════════════ */}
      <ScrollReveal variant="fadeUp">
        <section className="bg-white border-y border-gray-100">
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-10">
            <h2 className="text-xl font-bold text-[#1D2939] mb-6 flex items-center gap-2">
              <div className="w-1 h-6 bg-[#1FA9E1] rounded-full" />
              Dans l'actualité cette semaine
            </h2>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {PERSONALITIES.slice(0, 4).map((p) => (
                <Link
                  key={p.id}
                  href={`/personnalite/${p.id}`}
                  className="group flex gap-4 bg-[#F8F8F5] rounded-xl p-4 hover:bg-white hover:shadow-md border border-transparent hover:border-gray-200 transition-all"
                >
                  <div className="flex-shrink-0">
                    <PersonalityAvatar
                      name={p.name}
                      category={p.sector as any}
                      imageUrl={p.photo}
                      size="md"
                      enableRealImages={p.id === 'paul-biya'}
                      className="w-20 h-20 rounded-xl"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-sm font-bold text-[#1D2939] group-hover:text-[#0A8A43] transition-colors">
                        {p.name}
                      </h3>
                      <span
                        className="px-1.5 py-0.5 text-white text-[8px] font-bold tracking-wider rounded"
                        style={{ backgroundColor: p.badgeColor }}
                      >
                        {p.badge}
                      </span>
                    </div>
                    <p className="text-xs text-[#667085] mb-2">{p.function}</p>
                    <p className="text-xs text-[#475467] leading-relaxed line-clamp-2">
                      <span className="font-bold text-[#0A8A43]">→</span> {p.lastActivity}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* ═══════════════════════════════════════
          CTA ABONNEMENT
      ═══════════════════════════════════════ */}
      <ScrollReveal variant="fadeUp">
        <section className="max-w-[1280px] mx-auto px-4 lg:px-8 py-10">
          <div className="bg-gradient-to-r from-[#066833] to-[#0A8A43] rounded-2xl p-8 lg:p-12 text-center relative overflow-hidden">
            <div className="absolute inset-0 opacity-5" style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23ffffff' fill-opacity='1' fill-rule='evenodd'%3E%3Cpath d='M0 38.59l2.83-2.83 1.41 1.41L1.41 40H0v-1.41zM0 1.4l2.83 2.83 1.41-1.41L1.41 0H0v1.41zM38.59 40l-2.83-2.83 1.41-1.41L40 38.59V40h-1.41zM40 1.41l-2.83 2.83-1.41-1.41L38.59 0H40v1.41zM20 18.6l2.83-2.83 1.41 1.41L21.41 20l2.83 2.83-1.41 1.41L20 21.41l-2.83 2.83-1.41-1.41L18.59 20l-2.83-2.83 1.41-1.41L20 18.59z'/%3E%3C/g%3E%3C/svg%3E")`,
            }} />
            <div className="relative z-10">
              <Crown className="w-10 h-10 text-[#E8C21A] mx-auto mb-4" />
              <h2 className="text-2xl lg:text-3xl font-bold text-white mb-3">
                Accédez à l'intégralité des profils
              </h2>
              <p className="text-green-100 max-w-lg mx-auto mb-6">
                Abonnez-vous pour consulter les biographies complètes, les timelines de carrière, les documents officiels et les réseaux de relations.
              </p>
              <Link
                href="/subscription"
                className="inline-flex items-center gap-2 px-8 py-3 bg-[#E8C21A] text-[#1D2939] font-bold rounded-lg hover:bg-[#d4af18] transition-colors shadow-lg"
              >
                S'abonner maintenant <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>
      </ScrollReveal>

      <Footer />
    </div>
  );
}
