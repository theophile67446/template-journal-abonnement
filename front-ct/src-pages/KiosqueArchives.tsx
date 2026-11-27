"use client";

import Link from "next/link";
import { useState, useMemo } from "react";
import { 
  ChevronRight, 
  ChevronLeft, 
  Download, 
  Eye, 
  Calendar, 
  Lock, 
  Grid3x3, 
  List, 
  Newspaper, 
  Award, 
  Building2, 
  ArrowRight,
  Search,
  Filter,
  History as HistoryIcon,
  Archive as ArchiveIcon,
  Layers,
  Star,
  Zap,
  BookOpen
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { motion, AnimatePresence } from "framer-motion";
import { Edition } from "@/lib/kiosqueData";
import { useEditions, ABONNEMENT_BASE_URL } from "@/lib/hooks";
import KiosqueReader from "@/components/KiosqueReader";
import { useI18n } from "@/i18n/client";

export default function KiosqueArchives() {
  const { t } = useI18n();
  const isSubscribed = true;
  const { data: fetched } = useEditions();
  const EDITIONS: Edition[] = fetched || [];
  const [selectedMonth, setSelectedMonth] = useState(new Date(2026, 2)); // Mar 2026
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState("");
  const [isReaderOpen, setIsReaderOpen] = useState(false);
  const [selectedEdition, setSelectedEdition] = useState<Edition | null>(null);

  // Filter based on month and search query
  const filteredEditions = useMemo(() => {
    return EDITIONS.filter(ed => {
      const editionDate = new Date(ed.fullDate);
      const matchesMonth = editionDate.getMonth() === selectedMonth.getMonth() &&
                          editionDate.getFullYear() === selectedMonth.getFullYear();
      const matchesSearch = ed.num.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           ed.date.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesMonth && matchesSearch;
    });
  }, [selectedMonth, searchQuery]);

  const monthName = selectedMonth.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });

  // Calendar logic
  const daysInMonth = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth(), 1).getDay();
  const calendarDays = Array(firstDayOfMonth).fill(null).concat(Array.from({ length: daysInMonth }, (_, i) => i + 1));

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Header />

      <main className="flex-1">
        {/* Breadcrumb Premium */}
        <div className="bg-[#F8F9FA] border-b border-[#EAECF0]">
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-3">
            <nav className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-[#667085]">
              <Link href="/" className="hover:text-[#0A8A43]">{t("nav.home")}</Link>
              <ChevronRight className="w-3 h-3" />
              <Link href={`${ABONNEMENT_BASE_URL}/espace-abonne/kiosque`} className="hover:text-[#0A8A43]">{t("kiosqueArchives.nav.kiosque")}</Link>
              <ChevronRight className="w-3 h-3" />
              <span className="text-[#1D2939]">{t("kiosqueArchives.nav.archives")}</span>
            </nav>
          </div>
        </div>

        {/* Hero Section Immersive */}
        <section className="bg-[#1D2939] py-16 lg:py-24 relative overflow-hidden">
           <div className="absolute inset-0 bg-gradient-to-br from-[#066833]/20 via-transparent to-transparent pointer-events-none" />
           <div className="absolute top-0 right-0 w-[40%] h-full bg-[#E8C21A]/5 blur-[150px]" />
           
           <div className="max-w-[1280px] mx-auto px-4 lg:px-8 relative z-10">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-10">
                  <div className="max-w-2xl">
                    <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/5 border border-white/10 rounded-full mb-6">
                       <Zap className="w-4 h-4 text-[#E8C21A]" />
                       <span className="text-[10px] font-black text-white/60 tracking-widest uppercase">{t("kiosqueArchives.hero.badge")}</span>
                    </div>
                    <h1 className="text-4xl lg:text-7xl font-black text-white mb-6 uppercase tracking-tighter leading-[0.9]">
                       {t("kiosqueArchives.hero.titlePart1")} <br/>
                       <span className="text-[#0A8A43]">{t("kiosqueArchives.hero.titlePart2")}</span>
                    </h1>
                    <p className="text-white/50 text-lg leading-relaxed max-w-xl italic font-serif">
                       {t("kiosqueArchives.hero.subtitle")}
                    </p>
                 </div>
                 
                 <div className="grid grid-cols-2 gap-4">
                    <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-[2rem] text-center min-w-[160px]">
                       <p className="text-[10px] font-black uppercase text-[#0A8A43] tracking-widest mb-1">{t("kiosqueArchives.hero.stats.editions")}</p>
                       <p className="text-3xl font-black text-white">15 450+</p>
                    </div>
                    <div className="bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-[2rem] text-center min-w-[160px]">
                       <p className="text-[10px] font-black uppercase text-[#E8C21A] tracking-widest mb-1">{t("kiosqueArchives.hero.stats.storage")}</p>
                       <p className="text-3xl font-black text-white">2.4 TB</p>
                    </div>
                 </div>
              </div>
           </div>
        </section>

        {/* Search & Navigation Toolbar */}
        <div className="max-w-[1280px] mx-auto px-4 lg:px-8 -mt-10 relative z-20">
           <div className="bg-white rounded-[2.5rem] border border-[#EAECF0] p-4 lg:p-6 shadow-2xl flex flex-col lg:flex-row lg:items-center gap-6">
              <div className="flex-1 relative group">
                 <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-[#98A2B3] group-focus-within:text-[#0A8A43]" />
                 <input 
                   type="text" 
                   value={searchQuery}
                   onChange={(e) => setSearchQuery(e.target.value)}
                   placeholder={t("kiosqueArchives.search.placeholder")}
                   className="w-full pl-14 pr-6 py-4 bg-[#F8F9FA] rounded-3xl text-sm font-medium focus:bg-white focus:border-[#0A8A43] outline-none transition-all placeholder:text-[#98A2B3] border-2 border-transparent"
                 />
              </div>
              <div className="flex items-center gap-3">
                 <button className="px-6 py-4 bg-[#1D2939] text-white font-black text-xs tracking-widest rounded-2xl flex items-center gap-2 hover:bg-black transition-colors uppercase">
                    <Filter className="w-4 h-4" /> {t("kiosqueArchives.search.advancedFilters")}
                 </button>
                 <div className="h-10 w-px bg-gray-200 mx-2 hidden lg:block" />
                 <div className="flex p-1 bg-[#F8F9FA] rounded-2xl border border-gray-100">
                    <button 
                      onClick={() => setViewMode('grid')}
                      className={`p-3 rounded-xl transition-all ${viewMode === 'grid' ? "bg-white shadow-xl text-[#0A8A43]" : "text-[#667085] hover:text-[#1D2939]"}`}
                    >
                       <Grid3x3 className="w-5 h-5" />
                    </button>
                    <button 
                      onClick={() => setViewMode('list')}
                      className={`p-3 rounded-xl transition-all ${viewMode === 'list' ? "bg-white shadow-xl text-[#0A8A43]" : "text-[#667085] hover:text-[#1D2939]"}`}
                    >
                       <List className="w-5 h-5" />
                    </button>
                 </div>
              </div>
           </div>
        </div>

        {/* Main Explorer Content */}
        <section className="max-w-[1280px] mx-auto px-4 lg:px-8 py-16">
           <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
              
              {/* Sidebar Calendar Navigation */}
              <aside className="lg:col-span-4 lg:sticky lg:top-24 h-fit">
                 <div className="bg-white rounded-[2.5rem] border border-[#EAECF0] p-8 shadow-sm">
                    <div className="flex items-center justify-between mb-8">
                       <button onClick={() => setSelectedMonth(new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() - 1))} className="p-3 bg-[#F8F9FA] rounded-2xl text-[#667085] hover:bg-gray-100 transition-colors">
                          <ChevronLeft className="w-5 h-5" />
                       </button>
                       <h2 className="text-lg font-black text-[#1D2939] uppercase tracking-wider">{monthName}</h2>
                       <button onClick={() => setSelectedMonth(new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() + 1))} className="p-3 bg-[#F8F9FA] rounded-2xl text-[#667085] hover:bg-gray-100 transition-colors">
                          <ChevronRight className="w-5 h-5" />
                       </button>
                    </div>

                    <div className="grid grid-cols-7 gap-2 mb-8">
                       {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(d => (
                          <div key={d} className="text-center text-[10px] font-black text-[#98A2B3]">{d}</div>
                       ))}
                       {calendarDays.map((day, i) => {
                          if (!day) return <div key={i} />;
                          const isSpecial = day === 20; // simulation
                          return (
                             <button 
                                key={i}
                                className={`aspect-square rounded-xl text-xs font-black flex items-center justify-center transition-all ${
                                   isSpecial ? "bg-[#0A8A43] text-white shadow-xl" : "hover:bg-[#F8F9FA] text-[#475467]"
                                }`}
                             >
                                {day}
                             </button>
                          );
                       })}
                    </div>

                    <div className="space-y-4 pt-8 border-t border-[#EAECF0]">
                       <h3 className="text-[10px] font-black uppercase text-[#667085] tracking-[0.2em] mb-4 flex items-center gap-2">
                          <Star className="w-3 h-3 text-[#E8C21A]" /> {t("kiosqueArchives.sidebar.frequentSearches")}
                       </h3>
                       {[
                          "Élection présidentielle 1992",
                          "CAN 2000 - Finale Nigéria",
                          "Visite Jean-Paul II 1985",
                          "Création du Pipeline TCHAD-CAM"
                       ].map((tag, i) => (
                          <button key={tag} onClick={() => setSearchQuery(t(`kiosqueArchives.sidebar.tags.${i}`))} className="w-full text-left p-3 hover:bg-[#F8F9FA] rounded-xl text-xs font-bold text-[#475467] transition-all flex items-center justify-between group">
                             {t(`kiosqueArchives.sidebar.tags.${i}`)}
                             <ChevronRight className="w-3 h-3 text-transparent group-hover:text-gray-300 transition-colors" />
                          </button>
                       ))}
                    </div>
                 </div>
              </aside>

              {/* Grid Content Area */}
              <div className="lg:col-span-8">
                 <div className="flex items-center justify-between mb-8">
                    <h2 className="text-2xl font-black text-[#1D2939] uppercase tracking-tighter">
                       {t("kiosqueArchives.results.title", { month: monthName })} <span className="text-[#667085] font-serif font-medium lowercase ml-2">{t("kiosqueArchives.results.count", { count: filteredEditions.length })}</span>
                    </h2>
                    <div className="hidden sm:flex items-center gap-4 text-[10px] font-black text-[#667085] uppercase tracking-widest">
                       <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-[#0A8A43]" /> {t("kiosqueArchives.results.pdfAvailable")}</span>
                       <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-orange-400" /> {t("kiosqueArchives.results.earlyAccess")}</span>
                    </div>
                 </div>

                 {viewMode === 'grid' ? (
                   <div className="grid grid-cols-2 sm:grid-cols-3 gap-8">
                      {filteredEditions.map(ed => (
                         <motion.div
                           key={ed.id}
                           layout
                           initial={{ opacity: 0, scale: 0.95 }}
                           animate={{ opacity: 1, scale: 1 }}
                           className="group"
                         >
                            <div className="relative aspect-[3/4.2] rounded-[1.5rem] overflow-hidden shadow-2xl shadow-black/5 mb-4 border border-gray-100">
                               <img src={ed.coverUrl} className="w-full h-full object-cover grayscale-[20%] group-hover:grayscale-0 transition-all duration-700" />
                               <div className="absolute inset-0 bg-[#121826]/40 opacity-0 group-hover:opacity-100 transition-all backdrop-blur-sm flex flex-col items-center justify-center gap-3">
                                  <button 
                                    onClick={() => { setSelectedEdition(ed); setIsReaderOpen(true); }}
                                    className="w-12 h-12 bg-white text-[#1D2939] rounded-2xl flex items-center justify-center hover:scale-110 transition-transform shadow-2xl shadow-white/10"
                                  >
                                     <Eye className="w-5 h-5" />
                                  </button>

                               </div>
                               {ed.isPremium && (
                                  <div className="absolute top-3 left-3">
                                     <span className="px-2 py-0.5 bg-black/50 backdrop-blur rounded text-[8px] font-black text-white tracking-widest uppercase">{t("kiosqueArchives.results.hdPremium")}</span>
                                  </div>
                               )}
                            </div>
                            <p className="text-[10px] font-black text-[#0A8A43] uppercase tracking-widest mb-1">{ed.publication}</p>
                            <h4 className="text-sm font-bold text-[#1D2939] group-hover:text-[#0A8A43] transition-colors line-clamp-1">{ed.num}</h4>
                            <p className="text-[10px] text-[#667085] font-medium">{ed.date}</p>
                         </motion.div>
                      ))}
                   </div>
                 ) : (
                   <div className="space-y-4">
                      {filteredEditions.map(ed => (
                         <div key={ed.id} className="flex items-center gap-6 p-4 bg-white rounded-3xl border border-[#EAECF0] hover:shadow-xl hover:scale-[1.01] transition-all group">
                            <div className="w-20 aspect-[3/4] rounded-xl overflow-hidden shadow-md flex-shrink-0">
                               <img src={ed.coverUrl} className="w-full h-full object-cover" />
                            </div>
                            <div className="flex-1">
                               <div className="flex items-center gap-2 mb-1">
                                  <span className="text-[10px] font-black text-[#0A8A43] uppercase tracking-widest">{ed.publication}</span>
                                  {ed.isPremium && <span className="px-2 py-0.5 bg-green-50 text-[#0A8A43] text-[9px] font-bold rounded">{t("kiosqueArchives.results.premium")}</span>}
                               </div>
                               <h4 className="text-base font-black text-[#1D2939] group-hover:text-[#0A8A43] transition-colors">{ed.num}</h4>
                               <div className="flex items-center gap-4 text-[10px] text-[#667085] font-bold uppercase mt-1">
                                  <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> {ed.date}</span>
                                  <span className="flex items-center gap-1.5"><Layers className="w-3.5 h-3.5" /> {t("kiosqueArchives.results.pages", { count: ed.pages })}</span>
                                  <span className="flex items-center gap-1.5"><ArchiveIcon className="w-3.5 h-3.5" /> {ed.fileSize}</span>
                               </div>
                            </div>
                            <div className="flex gap-2">
                               <button 
                                 onClick={() => { setSelectedEdition(ed); setIsReaderOpen(true); }}
                                 className="p-3 bg-[#F8F9FA] rounded-2xl text-[#1D2939] hover:bg-[#0A8A43] hover:text-white transition-all shadow-sm"
                               >
                                  <Eye className="w-5 h-5" />
                               </button>

                            </div>
                         </div>
                      ))}
                   </div>
                 )}

                 {filteredEditions.length === 0 && (
                   <div className="bg-[#F8F9FA] rounded-[3rem] p-16 text-center border-2 border-dashed border-gray-200">
                      <div className="w-20 h-20 bg-white rounded-3xl shadow-sm flex items-center justify-center mx-auto mb-6">
                         <Search className="w-10 h-10 text-gray-300" />
                      </div>
                      <h3 className="text-xl font-black text-[#1D2939] mb-2 uppercase tracking-tight">{t("kiosqueArchives.results.empty.title")}</h3>
                      <p className="text-sm text-[#667085] max-w-xs mx-auto mb-8">{t("kiosqueArchives.results.empty.desc", { month: monthName })}</p>
                      <button onClick={() => { setSearchQuery(""); setSelectedMonth(new Date(2026, 2)); }} className="px-8 py-3 bg-[#1D2939] text-white font-black text-[10px] tracking-widest rounded-xl hover:bg-black transition-colors">{t("kiosqueArchives.results.empty.reset")}</button>
                   </div>
                 )}
              </div>
           </div>
        </section>

        {/* Collections Promotion Section */}
        <section className="bg-gradient-to-r from-[#121826] to-[#1D2939] py-24 relative overflow-hidden">
           <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[#0A8A43] to-transparent opacity-50" />
           <div className="max-w-[1280px] mx-auto px-4 lg:px-8 relative z-10">
              <div className="text-center mb-16">
                 <h2 className="text-3xl lg:text-5xl font-black text-white mb-4 uppercase tracking-tighter">{t("kiosqueArchives.collections.title")}</h2>
                 <p className="text-white/40 max-w-2xl mx-auto italic font-serif">{t("kiosqueArchives.collections.subtitle")}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                 {[
                    { title: t("kiosqueArchives.collections.items.sport.title"), desc: t("kiosqueArchives.collections.items.sport.desc"), icon: <Award className="w-6 h-6" />, count: t("kiosqueArchives.collections.items.sport.count", { count: 125 }) },
                    { title: t("kiosqueArchives.collections.items.discours.title"), desc: t("kiosqueArchives.collections.items.discours.desc"), icon: <BookOpen className="w-6 h-6" />, count: t("kiosqueArchives.collections.items.discours.count", { count: 48 }) },
                    { title: t("kiosqueArchives.collections.items.reconstruction.title"), desc: t("kiosqueArchives.collections.items.reconstruction.desc"), icon: <Building2 className="w-6 h-6" />, count: t("kiosqueArchives.collections.items.reconstruction.count", { count: 92 }) }
                 ].map((col, i) => (
                    <div key={i} className="group p-8 bg-white/5 backdrop-blur-xl border border-white/10 rounded-[2.5rem] hover:bg-white/10 transition-all cursor-pointer">
                       <div className="w-14 h-14 bg-[#0A8A43] rounded-2xl flex items-center justify-center mb-6 shadow-xl group-hover:scale-110 transition-transform">
                          <span className="text-white">{col.icon}</span>
                       </div>
                       <h4 className="text-xl font-black text-white mb-2 uppercase tracking-tight">{col.title}</h4>
                       <p className="text-sm text-white/40 leading-relaxed mb-8">{col.desc}</p>
                       <div className="flex items-center justify-between pt-6 border-t border-white/10">
                          <span className="text-[10px] font-black text-[#0A8A43] uppercase tracking-widest">{col.count}</span>
                          <ArrowRight className="w-5 h-5 text-white/20 group-hover:text-white transition-colors" />
                       </div>
                    </div>
                 ))}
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
          isSubscribed={isSubscribed}
        />
      )}
    </div>
  );
}
