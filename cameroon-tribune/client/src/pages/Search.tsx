import { useState, useMemo, useCallback } from "react";
import { Search as SearchIcon, X, Filter, ChevronDown, ChevronUp, Calendar, Clock, Crown, Lock, FileText, Video, Mic, Newspaper, BookOpen, Pen, SlidersHorizontal, ArrowUpDown, ChevronLeft, ChevronRight, TrendingUp, Grid3X3, List } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Link } from "wouter";

/**
 * PAGE RECHERCHE AVANCÉE — Cameroon Tribune
 * Design: Charte graphique CT (Vert #0A8A43, Rouge #F21F26, Bleu #1FA9E1)
 * Typographie: Inter (interface) + Merriweather (titres articles)
 * Fonctionnalités: Recherche textuelle, filtres rubrique/date/type, tri, pagination
 */

const HERO_IMG = "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/hero-politique-3dmpbJ6hUFSJYkDX7V5qA5.webp";
const ECO_IMG = "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/hero-economie-4nueLyZZJmfjdpjgdLiBzV.webp";
const SOCIETE_IMG = "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/hero-societe-YcFm6ghBBRafnyG5YPqUmX.webp";
const KIOSQUE_IMG = "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/kiosque-epaper-4bRRyzwxbSmgvnda4noJ85.webp";

/* ─── Données de démonstration ─── */
const RUBRIQUES = [
  { id: "all", label: "Toutes les rubriques", color: "#667085" },
  { id: "politique", label: "Politique", color: "#066833" },
  { id: "economie", label: "Économie", color: "#0A8A43" },
  { id: "societe", label: "Société", color: "#0A8A43" },
  { id: "regions", label: "Régions", color: "#0A8A43" },
  { id: "international", label: "International", color: "#1FA9E1" },
  { id: "sports", label: "Sports", color: "#0A8A43" },
  { id: "culture", label: "Culture", color: "#0A8A43" },
  { id: "presidentiel", label: "Présidentiel", color: "#066833" },
];

const PERIODES = [
  { id: "all", label: "Toute période" },
  { id: "today", label: "Aujourd'hui" },
  { id: "week", label: "Cette semaine" },
  { id: "month", label: "Ce mois" },
  { id: "quarter", label: "3 derniers mois" },
  { id: "year", label: "Cette année" },
  { id: "custom", label: "Période personnalisée" },
];

const TYPES_CONTENU = [
  { id: "all", label: "Tous les types", icon: Filter },
  { id: "article", label: "Articles", icon: FileText },
  { id: "editorial", label: "Éditoriaux", icon: Pen },
  { id: "tribune", label: "Tribunes & Opinions", icon: BookOpen },
  { id: "video", label: "Vidéos", icon: Video },
  { id: "podcast", label: "Podcasts", icon: Mic },
  { id: "pdf", label: "Éditions PDF", icon: Newspaper },
];

const TRIS = [
  { id: "relevance", label: "Pertinence" },
  { id: "date_desc", label: "Plus récents" },
  { id: "date_asc", label: "Plus anciens" },
  { id: "popularity", label: "Popularité" },
];

interface ArticleResult {
  id: number;
  title: string;
  excerpt: string;
  rubrique: string;
  rubriqueColor: string;
  type: string;
  date: string;
  author: string;
  readTime: string;
  image: string;
  premium: boolean;
  views: number;
}

const MOCK_RESULTS: ArticleResult[] = [
  {
    id: 1,
    title: "Cameroun - Vatican : Le pape Léon XIV attendu à Yaoundé du 15 au 18 avril 2026",
    excerpt: "Le souverain pontife répondra à l'invitation du Président de la République, Paul Biya. Une visite apostolique historique qui marquera le renforcement des liens entre le Saint-Siège et l'État du Cameroun.",
    rubrique: "Présidentiel",
    rubriqueColor: "#066833",
    type: "article",
    date: "25 Mars 2026",
    author: "Jean Francis Belibi",
    readTime: "8 min",
    image: HERO_IMG,
    premium: true,
    views: 12450,
  },
  {
    id: 2,
    title: "MC14 : Le Cameroun prêt à accueillir les délégués de l'OMC",
    excerpt: "Le pays finalise les derniers ajustements pour accueillir la 14ème Conférence ministérielle de l'Organisation mondiale du commerce. Les infrastructures sont prêtes.",
    rubrique: "Économie",
    rubriqueColor: "#0A8A43",
    type: "article",
    date: "24 Mars 2026",
    author: "Eulalia Amabo",
    readTime: "6 min",
    image: ECO_IMG,
    premium: true,
    views: 8920,
  },
  {
    id: 3,
    title: "Assemblée nationale : Théodore Datouo élu président du bureau permanent",
    excerpt: "Élu le 17 mars 2026 pour diriger le bureau permanent avec 133 votes en sa faveur. Une élection qui marque un tournant dans la vie parlementaire camerounaise.",
    rubrique: "Politique",
    rubriqueColor: "#066833",
    type: "article",
    date: "23 Mars 2026",
    author: "Rédaction",
    readTime: "5 min",
    image: HERO_IMG,
    premium: false,
    views: 15300,
  },
  {
    id: 4,
    title: "Pari gagnant sur la jeunesse — Éditorial du jour",
    excerpt: "Le crachin qui nappe les rues de Yaoundé d'une fine gelée en ce matin, n'a pas refroidi l'ardeur de notre jeunesse. Les récents investissements dans la formation professionnelle prouvent que la nation mise sur son atout le plus précieux.",
    rubrique: "Éditorial",
    rubriqueColor: "#C9171D",
    type: "editorial",
    date: "25 Mars 2026",
    author: "Marie Claire Nnana",
    readTime: "4 min",
    image: "",
    premium: true,
    views: 6780,
  },
  {
    id: 5,
    title: "Campagne nationale de vaccination : Bilan positif dans le Septentrion",
    excerpt: "Les autorités sanitaires dressent un bilan encourageant de la campagne de vaccination menée dans les régions septentrionales. Le taux de couverture atteint 87%.",
    rubrique: "Société",
    rubriqueColor: "#0A8A43",
    type: "article",
    date: "22 Mars 2026",
    author: "Paul Essomba",
    readTime: "5 min",
    image: SOCIETE_IMG,
    premium: false,
    views: 4560,
  },
  {
    id: 6,
    title: "Les Lions Indomptables se préparent pour la CAN 2027",
    excerpt: "L'équipe nationale de football intensifie ses préparatifs en vue de la prochaine Coupe d'Afrique des Nations. Le sélectionneur a dévoilé une liste élargie de 35 joueurs.",
    rubrique: "Sports",
    rubriqueColor: "#0A8A43",
    type: "article",
    date: "24 Mars 2026",
    author: "Rédaction Sports",
    readTime: "4 min",
    image: "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=600&h=340&fit=crop",
    premium: false,
    views: 9870,
  },
  {
    id: 7,
    title: "Port de Kribi : De nouveaux terminaux pour booster la compétitivité",
    excerpt: "Le port en eau profonde de Kribi voit sa capacité augmenter avec l'inauguration de deux nouveaux terminaux. Un investissement stratégique pour le commerce extérieur.",
    rubrique: "Économie",
    rubriqueColor: "#0A8A43",
    type: "article",
    date: "21 Mars 2026",
    author: "Rédaction Économie",
    readTime: "7 min",
    image: ECO_IMG,
    premium: true,
    views: 5430,
  },
  {
    id: 8,
    title: "Sommet UA : Le Cameroun plaide pour la réforme du Conseil de sécurité",
    excerpt: "Lors du dernier sommet de l'Union Africaine, la délégation camerounaise a réitéré l'appel pour une représentation équitable de l'Afrique au Conseil de sécurité des Nations Unies.",
    rubrique: "International",
    rubriqueColor: "#1FA9E1",
    type: "article",
    date: "20 Mars 2026",
    author: "Jean-Pierre Amougou",
    readTime: "6 min",
    image: HERO_IMG,
    premium: true,
    views: 7650,
  },
  {
    id: 9,
    title: "Littérature : Le prix Renaudot décerné à un auteur camerounais",
    excerpt: "Un moment historique pour la littérature camerounaise. L'écrivain a été récompensé pour son roman qui explore les thèmes de l'identité et de la mémoire collective.",
    rubrique: "Culture",
    rubriqueColor: "#0A8A43",
    type: "article",
    date: "19 Mars 2026",
    author: "Rédaction Culture",
    readTime: "5 min",
    image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&h=340&fit=crop",
    premium: true,
    views: 11200,
  },
  {
    id: 10,
    title: "Investiture du nouveau bureau de l'Assemblée Nationale",
    excerpt: "Revivez en vidéo la cérémonie solennelle d'investiture du nouveau bureau de l'Assemblée Nationale du Cameroun, en présence des plus hautes autorités de l'État.",
    rubrique: "Politique",
    rubriqueColor: "#066833",
    type: "video",
    date: "18 Mars 2026",
    author: "CT Multimédia",
    readTime: "12:34",
    image: HERO_IMG,
    premium: false,
    views: 18900,
  },
  {
    id: 11,
    title: "L'intégration numérique, moteur de la ZLECAf",
    excerpt: "La Zone de libre-échange continentale africaine ne pourra atteindre son plein potentiel sans une transformation digitale profonde des économies du continent.",
    rubrique: "Tribune",
    rubriqueColor: "#C9171D",
    type: "tribune",
    date: "17 Mars 2026",
    author: "Dr. Etoa, Économiste",
    readTime: "6 min",
    image: "",
    premium: true,
    views: 3450,
  },
  {
    id: 12,
    title: "Édition du 25 Mars 2026 — N° 12.845",
    excerpt: "Retrouvez l'édition complète du jour en version numérique. Lisez le journal comme si vous l'aviez entre les mains.",
    rubrique: "Kiosque",
    rubriqueColor: "#066833",
    type: "pdf",
    date: "25 Mars 2026",
    author: "SOPECAM",
    readTime: "—",
    image: KIOSQUE_IMG,
    premium: true,
    views: 2100,
  },
  {
    id: 13,
    title: "Douala : Le nouveau terminal de l'aéroport inauguré",
    excerpt: "Le terminal flambant neuf de l'aéroport international de Douala a été inauguré en présence du ministre des Transports. Une infrastructure moderne qui va transformer l'expérience des voyageurs.",
    rubrique: "Régions",
    rubriqueColor: "#0A8A43",
    type: "article",
    date: "22 Mars 2026",
    author: "Correspondant Littoral",
    readTime: "4 min",
    image: ECO_IMG,
    premium: false,
    views: 6320,
  },
  {
    id: 14,
    title: "Gouvernance locale : Nouveaux préfets installés dans la région de l'Est",
    excerpt: "Le ministre de l'Administration territoriale a procédé à l'installation de trois nouveaux préfets dans la région de l'Est, dans le cadre du mouvement administratif annoncé.",
    rubrique: "Politique",
    rubriqueColor: "#066833",
    type: "article",
    date: "16 Mars 2026",
    author: "Rédaction",
    readTime: "3 min",
    image: HERO_IMG,
    premium: false,
    views: 4100,
  },
  {
    id: 15,
    title: "Filière Cacao : Les producteurs bénéficient d'une prime de qualité exceptionnelle",
    excerpt: "Les producteurs de cacao du Cameroun ont reçu une prime de qualité record cette saison, récompensant les efforts de certification et de traçabilité mis en place.",
    rubrique: "Économie",
    rubriqueColor: "#0A8A43",
    type: "article",
    date: "15 Mars 2026",
    author: "Rédaction Économie",
    readTime: "5 min",
    image: ECO_IMG,
    premium: true,
    views: 3890,
  },
];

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

const AUTEURS = [
  { id: "all", label: "Tous les auteurs" },
  { id: "jean-francis", label: "Jean Francis Belibi" },
  { id: "eulalia", label: "Eulalia Amabo" },
  { id: "marie-claire", label: "Marie Claire Nnana" },
  { id: "paul-essomba", label: "Paul Essomba" },
  { id: "jean-pierre", label: "Jean-Pierre Amougou" },
  { id: "redaction", label: "Rédaction" },
];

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
  const [query, setQuery] = useState("");
  const [searchExecuted, setSearchExecuted] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedRubrique, setSelectedRubrique] = useState("all");
  const [selectedPeriode, setSelectedPeriode] = useState("all");
  const [selectedType, setSelectedType] = useState("all");
  const [selectedTri, setSelectedTri] = useState("relevance");
  const [showFilters, setShowFilters] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedAuteur, setSelectedAuteur] = useState("all");
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");

  // Nouvelle logique de filtrage optimisée pour archives et backend-ready
  const filteredResults = useMemo(() => {
    let results = [...MOCK_RESULTS];

    // Filtre par rubrique
    if (selectedRubrique !== "all") {
      results = results.filter(
        (r) => r.rubrique.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "") === selectedRubrique
      );
    }

    // Filtre par type
    if (selectedType !== "all") {
      results = results.filter((r) => r.type === selectedType);
    }

    // Filtre par auteur
    if (selectedAuteur !== "all") {
      results = results.filter((r) => {
        const authorMap: Record<string, string> = {
          "jean-francis": "Jean Francis",
          "eulalia": "Eulalia",
          "marie-claire": "Marie Claire",
          "paul-essomba": "Paul",
          "jean-pierre": "Jean-Pierre",
          "redaction": "Rédaction",
        };
        return r.author.includes(authorMap[selectedAuteur] || "");
      });
    }

    // Filtre par période/date
    if (selectedPeriode !== "all") {
      const now = new Date();
      let from: Date | null = null;
      let to: Date | null = null;
      if (selectedPeriode === "today") {
        from = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        to = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      } else if (selectedPeriode === "week") {
        const day = now.getDay();
        from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - day);
        to = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      } else if (selectedPeriode === "month") {
        from = new Date(now.getFullYear(), now.getMonth(), 1);
        to = new Date(now.getFullYear(), now.getMonth() + 1, 1);
      } else if (selectedPeriode === "quarter") {
        const quarter = Math.floor(now.getMonth() / 3);
        from = new Date(now.getFullYear(), quarter * 3, 1);
        to = new Date(now.getFullYear(), quarter * 3 + 3, 1);
      } else if (selectedPeriode === "year") {
        from = new Date(now.getFullYear(), 0, 1);
        to = new Date(now.getFullYear() + 1, 0, 1);
      } else if (selectedPeriode === "custom" && dateFrom && dateTo) {
        from = new Date(dateFrom);
        to = new Date(dateTo);
      }
      if (from && to) {
        results = results.filter((r) => {
          // On suppose que r.date est au format "DD MMM YYYY" ou "DD Month YYYY"
          const dateParts = r.date.split(" ");
          if (dateParts.length < 3) return true;
          const months: Record<string, number> = {
            "Janvier": 0, "Février": 1, "Mars": 2, "Avril": 3, "Mai": 4, "Juin": 5,
            "Juillet": 6, "Août": 7, "Septembre": 8, "Octobre": 9, "Novembre": 10, "Décembre": 11,
            "January": 0, "February": 1, "March": 2, "April": 3, "May": 4, "June": 5,
            "July": 6, "August": 7, "September": 8, "October": 9, "November": 10, "December": 11
          };
          const day = parseInt(dateParts[0], 10);
          const month = months[dateParts[1]] ?? 0;
          const year = parseInt(dateParts[2], 10);
          const d = new Date(year, month, day);
          return d >= from! && d < to!;
        });
      }
    }

    // Filtre par recherche textuelle
    if (query.trim()) {
      const q = query.toLowerCase();
      results = results.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.excerpt.toLowerCase().includes(q) ||
          r.author.toLowerCase().includes(q) ||
          r.rubrique.toLowerCase().includes(q)
      );
    }

    // Tri
    switch (selectedTri) {
      case "date_desc":
        results.sort((a, b) => b.id - a.id);
        break;
      case "date_asc":
        results.sort((a, b) => a.id - b.id);
        break;
      case "popularity":
        results.sort((a, b) => b.views - a.views);
        break;
      case "relevance":
      default:
        // Tri par pertinence : score basé sur la correspondance du texte
        if (query.trim()) {
          const q = query.toLowerCase();
          results.sort((a, b) => {
            // Score de pertinence pour a
            let scoreA = 0;
            if (a.title.toLowerCase().includes(q)) scoreA += 10;
            if (a.title.toLowerCase().startsWith(q)) scoreA += 5;
            if (a.excerpt.toLowerCase().includes(q)) scoreA += 3;
            if (a.author.toLowerCase().includes(q)) scoreA += 2;
            scoreA += (a.views / 10000); // Bonus de popularité
            // Score de pertinence pour b
            let scoreB = 0;
            if (b.title.toLowerCase().includes(q)) scoreB += 10;
            if (b.title.toLowerCase().startsWith(q)) scoreB += 5;
            if (b.excerpt.toLowerCase().includes(q)) scoreB += 3;
            if (b.author.toLowerCase().includes(q)) scoreB += 2;
            scoreB += (b.views / 10000); // Bonus de popularité
            return scoreB - scoreA;
          });
        } else {
          // Si pas de requête, tri par popularité par défaut
          results.sort((a, b) => b.views - a.views);
        }
        break;
    }

    return results;
  }, [query, selectedRubrique, selectedType, selectedTri, selectedPeriode, dateFrom, dateTo, selectedAuteur]);

  const totalPages = Math.ceil(filteredResults.length / ITEMS_PER_PAGE);
  const paginatedResults = filteredResults.slice(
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
    setSearchExecuted(true);
    setShowSuggestions(false);
    setCurrentPage(1);
  }, []);

  const handleSuggestionClick = useCallback((suggestion: string) => {
    setQuery(suggestion);
    setSearchExecuted(true);
    setShowSuggestions(false);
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

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Header />

      {/* ═══════════════════════════════════════════════════════
          HERO RECHERCHE — Barre de recherche principale
      ═══════════════════════════════════════════════════════ */}
      <section className="bg-[#066833] relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0" style={{
            backgroundImage: "radial-gradient(circle at 20% 50%, rgba(255,255,255,0.1) 0%, transparent 50%), radial-gradient(circle at 80% 50%, rgba(255,255,255,0.05) 0%, transparent 50%)"
          }} />
        </div>
        <div className="max-w-[900px] mx-auto px-4 lg:px-8 py-10 lg:py-14 relative z-10">
          <h1 className="text-white text-2xl lg:text-3xl font-bold text-center mb-2">
            Rechercher dans Cameroon Tribune
          </h1>
          <p className="text-green-100 text-sm text-center mb-8">
            Explorez plus de 50 ans d'archives et d'actualités camerounaises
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
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                  placeholder="Rechercher un article, un sujet, un auteur..."
                  className="w-full pl-12 pr-10 py-4 text-[15px] text-[#1D2939] placeholder-[#98A2B3] focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => { setQuery(""); setSearchExecuted(false); }}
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
                <span className="hidden sm:inline">Rechercher</span>
              </button>
            </div>

            {/* Suggestions dropdown */}
            {showSuggestions && filteredSuggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-lg shadow-xl border border-gray-100 z-50 overflow-hidden">
                <div className="px-4 py-2 border-b border-gray-50">
                  <span className="text-[10px] text-[#667085] uppercase tracking-wider font-bold">
                    {query.trim() ? "Suggestions" : "Recherches populaires"}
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
                {tag}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════
          CONTENU PRINCIPAL — Filtres + Résultats
      ═══════════════════════════════════════════════════════ */}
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
              Filtres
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
                Réinitialiser
              </button>
            )}
          </div>

          <div className="flex items-center gap-4">
            {searchExecuted && (
              <p className="text-sm text-[#667085]">
                <strong className="text-[#1D2939]">{filteredResults.length}</strong> résultat{filteredResults.length !== 1 ? "s" : ""}
                {query.trim() && (
                  <> pour « <strong className="text-[#0A8A43]">{query}</strong> »</>
                )}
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

          {/* ─── PANNEAU FILTRES (sidebar gauche) ─── */}
          {showFilters && (
            <aside className="w-full lg:w-[280px] flex-shrink-0">
              <div className="bg-[#F8F8F5] rounded-xl p-5 border border-gray-100 sticky top-24">

                {/* Filtre par rubrique */}
                <div className="mb-6">
                  <h3 className="text-xs font-black text-[#1D2939] uppercase tracking-wider mb-3 flex items-center gap-2">
                    <span className="w-1 h-4 bg-[#0A8A43] rounded-full" /> Rubrique
                  </h3>
                  <div className="space-y-1">
                    {RUBRIQUES.map((r) => (
                      <button
                        key={r.id}
                        onClick={() => { setSelectedRubrique(r.id); setCurrentPage(1); }}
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
                    <span className="w-1 h-4 bg-[#1FA9E1] rounded-full" /> Période
                  </h3>
                  <div className="space-y-1">
                    {PERIODES.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => { setSelectedPeriode(p.id); setCurrentPage(1); }}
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
                  {/* Dates personnalisées */}
                  {selectedPeriode === "custom" && (
                    <div className="mt-3 space-y-2 bg-white rounded-lg p-3 border border-gray-200">
                      <div>
                        <label className="text-[10px] text-[#667085] uppercase tracking-wider font-bold">Du</label>
                        <input
                          type="date"
                          value={dateFrom}
                          onChange={(e) => setDateFrom(e.target.value)}
                          className="w-full mt-1 px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0A8A43]/20 focus:border-[#0A8A43]"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-[#667085] uppercase tracking-wider font-bold">Au</label>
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
                    <span className="w-1 h-4 bg-[#E8C21A] rounded-full" /> Type de contenu
                  </h3>
                  <div className="space-y-1">
                    {TYPES_CONTENU.map((t) => {
                      const Icon = t.icon;
                      return (
                        <button
                          key={t.id}
                          onClick={() => { setSelectedType(t.id); setCurrentPage(1); }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors flex items-center gap-2 ${selectedType === t.id
                              ? "bg-[#E8C21A] text-[#1D2939] font-bold"
                              : "text-[#475467] hover:bg-white hover:text-[#1D2939]"
                            }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          {t.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Filtre par auteur */}
                <div>
                  <h3 className="text-xs font-black text-[#1D2939] uppercase tracking-wider mb-3 flex items-center gap-2">
                    <span className="w-1 h-4 bg-[#F21F26] rounded-full" /> Auteur
                  </h3>
                  <div className="space-y-1">
                    {AUTEURS.map((a) => (
                      <button
                        key={a.id}
                        onClick={() => { setSelectedAuteur(a.id); setCurrentPage(1); }}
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
            </aside>
          )}

          {/* ─── RÉSULTATS ─── */}
          <div className="flex-1">

            {/* État initial : pas encore de recherche */}
            {!searchExecuted && (
              <div className="text-center py-16">
                <div className="w-20 h-20 bg-[#F2F4F0] rounded-2xl flex items-center justify-center mx-auto mb-5">
                  <SearchIcon className="w-10 h-10 text-[#0A8A43]" />
                </div>
                <h2 className="text-xl font-bold text-[#1D2939] mb-2">Lancez une recherche</h2>
                <p className="text-sm text-[#667085] max-w-md mx-auto mb-8">
                  Tapez un mot-clé, un sujet ou le nom d'un auteur dans la barre de recherche ci-dessus, ou utilisez les filtres pour explorer nos archives.
                </p>

                {/* Recherches tendances */}
                <div className="max-w-lg mx-auto">
                  <h3 className="text-xs font-black text-[#667085] uppercase tracking-wider mb-4 flex items-center justify-center gap-2">
                    <TrendingUp className="w-4 h-4 text-[#F21F26]" /> Tendances du moment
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
            {searchExecuted && filteredResults.length === 0 && (
              <div className="text-center py-16">
                <div className="w-20 h-20 bg-[#F8F8F5] rounded-2xl flex items-center justify-center mx-auto mb-5">
                  <SearchIcon className="w-10 h-10 text-[#98A2B3]" />
                </div>
                <h2 className="text-xl font-bold text-[#1D2939] mb-2">Aucun résultat trouvé</h2>
                <p className="text-sm text-[#667085] max-w-md mx-auto mb-6">
                  Aucun contenu ne correspond à votre recherche
                  {query.trim() && <> « <strong>{query}</strong> »</>}
                  {activeFilterCount > 0 && " avec les filtres sélectionnés"}.
                </p>
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  {activeFilterCount > 0 && (
                    <button
                      onClick={clearFilters}
                      className="px-5 py-2.5 border border-gray-200 text-[#1D2939] font-bold text-sm rounded-lg hover:border-[#0A8A43] transition-colors"
                    >
                      Réinitialiser les filtres
                    </button>
                  )}
                  <button
                    onClick={() => { setQuery(""); setSearchExecuted(false); }}
                    className="px-5 py-2.5 bg-[#0A8A43] text-white font-bold text-sm rounded-lg hover:bg-[#066833] transition-colors"
                  >
                    Nouvelle recherche
                  </button>
                </div>
              </div>
            )}

            {searchExecuted && filteredResults.length > 0 && (
              <>
                {/* Résultats en vue liste */}
                {viewMode === "list" && (
                  <div className="space-y-0 divide-y divide-gray-100">
                    {paginatedResults.map((article) => (
                      <Link href="/article" key={article.id} className="group block py-5 first:pt-0">
                        <div className="flex gap-5">
                          {/* Image (si disponible) */}
                          {article.image && (
                            <div className="relative w-[180px] h-[120px] flex-shrink-0 rounded-lg overflow-hidden bg-gray-100 hidden sm:block">
                              <img
                                src={article.image}
                                alt=""
                                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                              />
                              {article.type === "video" && (
                                <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                                  <div className="w-10 h-10 bg-[#F21F26] rounded-full flex items-center justify-center">
                                    <Video className="w-4 h-4 text-white fill-white" />
                                  </div>
                                </div>
                              )}
                              {article.type === "pdf" && (
                                <div className="absolute bottom-1.5 right-1.5 px-2 py-0.5 bg-[#066833] text-white text-[9px] font-bold rounded">
                                  PDF
                                </div>
                              )}
                              {article.premium && (
                                <div className="absolute top-1.5 right-1.5">
                                  <div className="w-6 h-6 bg-[#E8C21A]/90 rounded-full flex items-center justify-center">
                                    <Lock className="w-3 h-3 text-white" />
                                  </div>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Contenu */}
                          <div className="flex-1 min-w-0">
                            {/* Métadonnées */}
                            <div className="flex flex-wrap items-center gap-2 mb-1.5">
                              <span
                                className="text-[10px] font-bold tracking-wider uppercase"
                                style={{ color: article.rubriqueColor }}
                              >
                                {article.rubrique}
                              </span>
                              <span className="inline-flex items-center gap-1 text-[10px] text-[#98A2B3] font-medium">
                                <TypeIcon type={article.type} />
                                {TYPES_CONTENU.find((t) => t.id === article.type)?.label || "Article"}
                              </span>
                              {article.premium && <PremiumBadge />}
                            </div>

                            {/* Titre */}
                            <h3 className="text-base lg:text-lg font-bold text-[#1D2939] leading-snug mb-1.5 group-hover:text-[#0A8A43] transition-colors font-serif">
                              {highlightText(article.title, query)}
                            </h3>

                            {/* Extrait */}
                            <p className="text-sm text-[#667085] leading-relaxed mb-2 line-clamp-2">
                              {highlightText(article.excerpt, query)}
                            </p>

                            {/* Infos bas */}
                            <div className="flex flex-wrap items-center gap-3 text-xs text-[#98A2B3]">
                              <span className="font-medium text-[#475467]">{article.author}</span>
                              <span>|</span>
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3 h-3" /> {article.date}
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" /> {article.readTime}
                              </span>
                              {article.views > 5000 && (
                                <span className="flex items-center gap-1 text-[#F21F26]">
                                  <TrendingUp className="w-3 h-3" /> {(article.views / 1000).toFixed(1)}k vues
                                </span>
                              )}
                            </div>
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
                      <Link href="/article" key={article.id} className="group">
                        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden hover:border-[#0A8A43] hover:shadow-lg transition-all h-full flex flex-col">
                          {/* Image */}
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
                            {/* Métadonnées */}
                            <div className="flex items-center gap-2 mb-2">
                              <span
                                className="text-[9px] font-bold tracking-wider uppercase"
                                style={{ color: article.rubriqueColor }}
                              >
                                {article.rubrique}
                              </span>
                              {article.premium && <PremiumBadge />}
                            </div>
                            {/* Titre */}
                            <h3 className="text-sm font-bold text-[#1D2939] leading-snug mb-2 group-hover:text-[#0A8A43] transition-colors line-clamp-2 font-serif">
                              {highlightText(article.title, query)}
                            </h3>
                            {/* Extrait */}
                            <p className="text-xs text-[#667085] leading-relaxed mb-3 line-clamp-2 flex-1">
                              {highlightText(article.excerpt, query)}
                            </p>
                            {/* Infos bas */}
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
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
