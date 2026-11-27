import { useEffect, useMemo, useState } from "react";
import { 
  Calendar,
  Search,
  Filter,
  BookOpen,
  ArrowRight,
  Star,
  Clock,
  ChevronRight,
  ChevronLeft,
  X,
  CreditCard,
  ShieldCheck,
  Zap,
  Eye,
  Lock,
  Download,
  CalendarDays,
  History,
  TrendingUp,
  Archive,
  Menu
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Link } from "wouter";
import { EDITIONS, Edition } from "@/lib/kiosqueData";
import KiosqueReader from "@/components/KiosqueReader";
import { getPurchasedEditionIds, hasEditionAccess, subscribeToEditionAccess } from "@/lib/editionAccess";

export default function Kiosque() {
  const isSubscribed = false;
  const [activePub, setActivePub] = useState<Edition["publication"] | "Toutes">("Toutes");
  const [selectedEdition, setSelectedEdition] = useState<Edition | null>(null);
  const [isReaderOpen, setIsReaderOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [purchasedEditionIds, setPurchasedEditionIds] = useState<string[]>([]);

  const publications: (Edition["publication"] | "Toutes")[] = ["Toutes", "Cameroon Tribune", "Nyanga", "CT Weekend"];

  const filteredEditions = useMemo(() => {
    return EDITIONS.filter(ed => {
      const matchesPub = activePub === "Toutes" || ed.publication === activePub;
      const matchesSearch = ed.num.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           ed.date.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesPub && matchesSearch;
    });
  }, [activePub, searchQuery]);

  const latestEdition = EDITIONS[0];
  const latestEditionHasAccess =
    isSubscribed || purchasedEditionIds.includes(latestEdition.id) || hasEditionAccess(latestEdition.id);
  const selectedEditionHasAccess = selectedEdition
    ? isSubscribed || purchasedEditionIds.includes(selectedEdition.id) || hasEditionAccess(selectedEdition.id)
    : isSubscribed;

  useEffect(() => {
    const syncEditionAccess = () => {
      setPurchasedEditionIds(getPurchasedEditionIds());
    };

    syncEditionAccess();

    if (typeof window !== "undefined") {
      const queryParams = new URLSearchParams(window.location.search);
      const openEditionId = queryParams.get("openEdition");

      if (openEditionId && hasEditionAccess(openEditionId)) {
        const matchingEdition = EDITIONS.find((edition) => edition.id === openEditionId);

        if (matchingEdition) {
          setSelectedEdition(matchingEdition);
          setIsReaderOpen(true);
        }

        window.history.replaceState({}, "", "/kiosque");
      }
    }

    return subscribeToEditionAccess(syncEditionAccess);
  }, []);

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Header />

      <main className="flex-1">
        {/* Breadcrumb */}
        <div className="border-b border-gray-100">
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-3">
            <nav className="flex items-center gap-2 text-xs text-[#667085]">
              <Link href="/" className="hover:text-[#0A8A43] transition-colors">Accueil</Link>
              <ChevronRight className="w-3 h-3" />
              <span className="text-[#1D2939] font-medium">Kiosque numérique Premium</span>
            </nav>
          </div>
        </div>

        {/* ═══════════════════════════════════════
            UNE DU JOUR (IMMERSION TOTALE)
        ═══════════════════════════════════════ */}
        <section className="bg-[#121826] py-16 lg:py-24 relative overflow-hidden">
          {/* Background effects */}
          <div className="absolute top-0 right-0 w-[60%] h-full bg-[#0A8A43]/10 blur-[150px] pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-[40%] h-full bg-[#F21F26]/5 blur-[150px] pointer-events-none" />
          
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-20 items-center">
              {/* Cover Display */}
              <div className="lg:col-span-5 flex justify-center order-2 lg:order-1">
                <motion.div 
                  initial={{ opacity: 0, x: -50 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="relative group perspective-1000"
                >
                  <img
                    src={latestEdition.coverUrl}
                    alt="Édition du jour"
                    className="w-[320px] sm:w-[420px] rounded-lg shadow-[0_50px_100px_-20px_rgba(0,0,0,0.7)] transform group-hover:-translate-y-4 group-hover:rotate-1 transition-all duration-700"
                  />
                  {/* Digital overlay reflection */}
                  <div className="absolute inset-0 bg-gradient-to-tr from-white/10 via-transparent to-black/10 pointer-events-none rounded-lg" />
                  
                  <div className="absolute -top-4 -right-4 px-5 py-2.5 bg-[#F21F26] text-white text-[12px] font-black rounded-xl shadow-2xl tracking-[0.2em] flex items-center gap-2">
                    <span className="w-1.5 h-1.5 bg-white rounded-full animate-ping" />
                    DISPONIBLE
                  </div>

                  {/* Quick features overlay on hover */}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-[2px] rounded-lg flex items-center justify-center gap-4">
                    <button 
                      onClick={() => { setSelectedEdition(latestEdition); setIsReaderOpen(true); }}
                      className="w-14 h-14 bg-white text-[#1D2939] rounded-full flex items-center justify-center hover:scale-110 transition-all font-black"
                    >
                      <Eye className="w-6 h-6" />
                    </button>

                  </div>
                </motion.div>
              </div>

              {/* Edition Details */}
              <div className="lg:col-span-7 text-white order-1 lg:order-2">
                <motion.div
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                >
                  <div className="inline-flex items-center gap-3 px-4 py-1.5 bg-white/5 rounded-full text-[10px] font-black text-green-400 uppercase tracking-[0.2em] mb-8 border border-white/10">
                    <ShieldCheck className="w-4 h-4" /> Certification e-Paper Premium
                  </div>
                  
                  <h1 className="text-5xl lg:text-7xl font-black mb-6 font-serif leading-tight">
                    Cameroon <br/>
                    <span className="text-[#0A8A43]">Tribune</span>
                  </h1>
                  
                  <p className="text-white/60 text-lg mb-10 max-w-xl font-serif italic">
                    "Toute l'actualité institutionnelle et nationale du Cameroun dans un format numérique haute définition, enrichi pour une lecture mobile optimale."
                  </p>

                  <div className="flex flex-wrap items-center gap-8 mb-10 py-8 border-y border-white/10">
                    <div>
                      <p className="text-white/40 text-[9px] uppercase font-black tracking-[0.2em] mb-2">Référence</p>
                      <p className="text-2xl font-bold">{latestEdition.num}</p>
                    </div>
                    <div className="w-px h-12 bg-white/10 hidden sm:block" />
                    <div>
                      <p className="text-white/40 text-[9px] uppercase font-black tracking-[0.2em] mb-2">Parution</p>
                      <p className="text-2xl font-bold uppercase">{latestEdition.date}</p>
                    </div>
                    <div className="w-px h-12 bg-white/10 hidden sm:block" />
                    <div>
                      <p className="text-white/40 text-[9px] uppercase font-black tracking-[0.2em] mb-2">Qualité</p>
                      <p className="text-2xl font-bold">{latestEdition.pages} <span className="text-xs text-[#0A8A43] font-black">PAGES HD</span></p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-4 mb-10">
                    <button
                      onClick={() => { setSelectedEdition(latestEdition); setIsReaderOpen(true); }}
                      className="inline-flex items-center justify-center gap-3 px-10 py-5 bg-[#0A8A43] hover:bg-[#066833] text-white font-black text-xs tracking-[0.2em] rounded-2xl transition-all shadow-2xl shadow-[#0A8A43]/20 group"
                    >
                      <BookOpen className="w-5 h-5 group-hover:scale-110 transition-transform" /> 
                      OUVRIR LE KIOSQUE
                    </button>
                    {latestEditionHasAccess ? (
                      <button
                        onClick={() => { setSelectedEdition(latestEdition); setIsReaderOpen(true); }}
                        className="inline-flex items-center justify-center gap-3 px-10 py-5 bg-white/10 hover:bg-white/20 text-white font-black text-xs tracking-[0.2em] rounded-2xl transition-all border border-white/20"
                      >
                        <Eye className="w-5 h-5" /> OUVRIR MON EXEMPLAIRE
                      </button>
                    ) : (
                      <Link
                        href={`/subscription?unit=true&edition=${encodeURIComponent(latestEdition.id)}`}
                        className="inline-flex items-center justify-center gap-3 px-10 py-5 bg-white/10 hover:bg-white/20 text-white font-black text-xs tracking-[0.2em] rounded-2xl transition-all border border-white/20"
                      >
                        <CreditCard className="w-5 h-5" /> ACHAT UNITAIRE
                      </Link>
                    )}
                  </div>

                  <div className="flex items-center gap-4 text-xs text-white/40 font-bold uppercase tracking-wider">
                     <span className="flex items-center gap-2"><Lock className="w-4 h-4 text-orange-500" /> Accès sécurisé</span>
                     <span className="w-1 h-1 bg-white/20 rounded-full" />
                     <span className="flex items-center gap-2"><Zap className="w-4 h-4 text-yellow-400" /> Archives de 1974</span>
                  </div>
                </motion.div>
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════
            BROWSE & EXPLORE
        ═══════════════════════════════════════ */}
        <section className="bg-white py-12">
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8">
            
            {/* Toolbar & Filters */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-10">
              <div className="flex items-center gap-1 overflow-x-auto pb-2 lg:pb-0 scrollbar-hide">
                {publications.map((pub) => (
                  <button
                    key={pub}
                    onClick={() => setActivePub(pub)}
                    className={`px-5 py-2.5 rounded-full text-xs font-black transition-all whitespace-nowrap tracking-wider ${
                      activePub === pub
                        ? "bg-[#0A8A43] text-white shadow-lg"
                        : "text-[#667085] hover:bg-gray-100"
                    }`}
                  >
                    {pub === "Toutes" ? "TOUTES LES PARUTIONS" : pub.toUpperCase()}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 group">
                <div className="relative flex-1 lg:w-80">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#667085] group-focus-within:text-[#0A8A43]" />
                  <input
                    type="text"
                    placeholder="Chercher une édition, une date..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 bg-[#F8F8F5] border-2 border-transparent rounded-2xl text-sm focus:bg-white focus:border-[#0A8A43] transition-all outline-none"
                  />
                </div>
                <button 
                  onClick={() => setShowFilters(!showFilters)}
                  className={`p-3 rounded-2xl transition-all ${showFilters ? "bg-[#0A8A43] text-white" : "bg-[#F8F8F5] text-[#1D2939] hover:bg-gray-200"}`}
                >
                  <Filter className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Filter Drawer (Simulation) */}
            <AnimatePresence>
              {showFilters && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden mb-10"
                >
                  <div className="p-8 bg-[#F8F8F5] rounded-3xl grid grid-cols-1 md:grid-cols-3 gap-10">
                    <div>
                      <p className="text-[10px] font-black tracking-widest uppercase text-[#667085] mb-4 flex items-center gap-2">
                        <CalendarDays className="w-3 h-3" /> Période de parution
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                         <button className="px-4 py-2 bg-white rounded-xl text-xs font-bold border border-gray-100 hover:border-[#0A8A43]">2026 (Actuel)</button>
                         <button className="px-4 py-2 bg-white rounded-xl text-xs font-bold border border-gray-100 hover:border-[#0A8A43]">2025</button>
                         <button className="px-4 py-2 bg-white rounded-xl text-xs font-bold border border-gray-100 hover:border-[#0A8A43]">2024</button>
                         <button className="px-4 py-2 bg-white rounded-xl text-xs font-bold border border-gray-100 hover:border-[#0A8A43] text-[#1D2939] text-center">Accéder aux archives ➔</button>
                      </div>
                    </div>
                    <div>
                      <p className="text-[10px] font-black tracking-widest uppercase text-[#667085] mb-4 flex items-center gap-2">
                        <TrendingUp className="w-3 h-3" /> Type de contenu
                      </p>
                      <div className="space-y-2">
                        {["Quotidien", "Hors-série", "Dossier spécial", "Annonces Légales"].map(t => (
                          <label key={t} className="flex items-center gap-3 cursor-pointer group">
                             <div className="w-4 h-4 rounded border-2 border-gray-300 group-hover:border-[#0A8A43] transition-colors" />
                             <span className="text-sm font-medium text-[#475467]">{t}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                    <div className="flex flex-col justify-end">
                      <button className="w-full py-4 bg-[#1D2939] text-white font-black text-xs tracking-widest rounded-2xl hover:bg-black transition-colors">
                        APPLIQUER LES FILTRES
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Archives Grid */}
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl font-black text-[#1D2939] flex items-center gap-4">
                <span className="w-1.5 h-10 bg-[#0A8A43] rounded-full" />
                Exploration des Archives
              </h2>
              <div className="flex items-center gap-2">
                 <button className="w-10 h-10 rounded-full border border-gray-200 flex items-center justify-center hover:bg-gray-50 text-[#667085]">
                   <ChevronLeft className="w-5 h-5" />
                 </button>
                 <button className="w-10 h-10 rounded-full border border-gray-200 flex items-center justify-center hover:bg-gray-50 text-[#667085]">
                   <ChevronRight className="w-5 h-5" />
                 </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6">
              {filteredEditions.map((ed) => (
                <motion.div
                  key={ed.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  whileHover={{ y: -8 }}
                  className="group"
                >
                  <div className="relative aspect-[3/4.2] rounded-2xl overflow-hidden shadow-sm shadow-black/5 mb-3 border border-gray-100">
                    <img src={ed.coverUrl} alt={ed.num} className="w-full h-full object-cover grayscale-[30%] group-hover:grayscale-0 transition-all duration-500" />
                    
                    {/* Hover overlay */}
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-[2px] flex items-center justify-center">
                       <button 
                        onClick={() => { setSelectedEdition(ed); setIsReaderOpen(true); }}
                        className="p-4 bg-white text-[#1D2939] rounded-2xl transform translate-y-4 group-hover:translate-y-0 transition-all duration-300 font-black shadow-xl"
                       >
                         LIRE ➔
                       </button>
                    </div>

                    {/* Tag per pub */}
                    <div className="absolute bottom-3 left-3 flex flex-wrap gap-1">
                      <span className="px-2 py-0.5 bg-black/60 backdrop-blur rounded text-[8px] font-black text-white tracking-[0.1em] uppercase">
                        {ed.pages} P.
                      </span>
                    </div>
                  </div>
                  
                  <div className="px-1">
                    <p className="text-[10px] font-black text-[#0A8A43] uppercase tracking-widest mb-1">{ed.publication}</p>
                    <h3 className="text-sm font-bold text-[#1D2939] leading-tight mb-0.5 truncate">{ed.num}</h3>
                    <p className="text-[11px] text-[#667085]">{ed.date}</p>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Load More */}
            <div className="text-center mt-12">
               <button className="inline-flex px-10 py-4 border-2 border-[#EAECF0] hover:border-[#0A8A43] hover:text-[#0A8A43] text-[#475467] font-black text-xs tracking-widest rounded-2xl transition-all">
                  VOIR PLUS D'ARCHIVES
               </button>
            </div>
          </div>
        </section>

        {/* Benefits & Trust */}
        <section className="bg-[#F8F8F5] py-20">
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
              <div className="flex gap-5">
                 <div className="w-14 h-14 bg-white rounded-3xl flex items-center justify-center flex-shrink-0 shadow-lg border border-gray-100">
                   <Zap className="w-6 h-6 text-[#0A8A43]" />
                 </div>
                 <div>
                    <h3 className="font-bold text-[#1D2939] mb-2 uppercase tracking-tight">Accès immédiat</h3>
                    <p className="text-sm text-[#475467] leading-relaxed">Soyez le premier à lire l'édition du jour dès 6h du matin, avant même l'arrivée des kiosques physiques.</p>
                 </div>
              </div>
              <div className="flex gap-5">
                 <div className="w-14 h-14 bg-white rounded-3xl flex items-center justify-center flex-shrink-0 shadow-lg border border-gray-100">
                   <Archive className="w-6 h-6 text-[#1FA9E1]" />
                 </div>
                 <div>
                    <h3 className="font-bold text-[#1D2939] mb-2 uppercase tracking-tight">Archives complètes</h3>
                    <p className="text-sm text-[#475467] leading-relaxed">Remontez le temps et consultez les archives historiques de Cameroon Tribune depuis 1974.</p>
                 </div>
              </div>
              <div className="flex gap-5">
                 <div className="w-14 h-14 bg-white rounded-3xl flex items-center justify-center flex-shrink-0 shadow-lg border border-gray-100">
                   <Smartphone className="w-6 h-6 text-[#F21F26]" />
                 </div>
                 <div>
                    <h3 className="font-bold text-[#1D2939] mb-2 uppercase tracking-tight">Multi-appareils</h3>
                    <p className="text-sm text-[#475467] leading-relaxed">Lisez confortablement sur tablette, smartphone ou ordinateur. Votre abonnement vous suit partout.</p>
                 </div>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Banner Professional */}
        <section className="bg-[#1D2939] py-16 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-[#066833]/20 to-transparent" />
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 relative z-10 flex flex-col md:flex-row items-center justify-between gap-10">
            <div className="max-w-2xl">
               <h2 className="text-3xl font-black text-white mb-4">Abonnement Corporat & Institutions</h2>
               <p className="text-green-100/70 text-lg leading-relaxed">
                  Offrez à vos collaborateurs un accès illimité à l'archive nationale. Solutions sur-mesure pour ministères, entreprises et bibliothèques.
               </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
               <Link href="/subscription" className="px-8 py-4 bg-[#E8C21A] text-[#1D2939] font-black text-xs tracking-widest rounded-2xl hover:scale-105 transition-all text-center">
                  VOIR LES OFFRES EQUIPE
               </Link>
               <Link href="/contact" className="px-8 py-4 bg-white/10 text-white border border-white/20 font-black text-xs tracking-widest rounded-2xl hover:bg-white/20 transition-all text-center">
                  DEMANDER UN DEVIS
               </Link>
            </div>
          </div>
        </section>

      </main>

      <Footer />

      {/* reader modal */}
      {isReaderOpen && selectedEdition && (
        <KiosqueReader 
          edition={selectedEdition} 
          onClose={() => setIsReaderOpen(false)} 
          isSubscribed={selectedEditionHasAccess}
        />
      )}
    </div>
  );
}

// Minimal icon as lucide doesn't have it under common name
function Smartphone({ className }: { className?: string }) {
  return (
    <svg 
      className={className} 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round"
    >
      <rect width="14" height="20" x="5" y="2" rx="2" ry="2" />
      <path d="M12 18h.01" />
    </svg>
  );
}
