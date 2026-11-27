"use client";

import Link from "next/link";
import { useState, useEffect, useCallback } from "react";
import { useArchiveCollections, useArchiveItems } from "@/lib/hooks";
import { useI18n } from "@/i18n/client";
import { 
  ChevronRight, 
  Search,
  History,
  Camera,
  Archive,
  BookOpen,
  Award,
  Globe,
  Star,
  Map,
  ArrowRight,
  User,
  Zap,
  Clock
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { motion } from "framer-motion";

const HISTORICAL_COLLECTIONS = [
  {
    id: "independance",
    title: "L'Aube de la Nation",
    period: "1960 - 1970",
    image: "https://images.unsplash.com/photo-1590073844006-33379778ae09?auto=format&fit=crop&q=80&w=1200",
    description: "Les images exclusives de la proclamation de l'indépendance et des premières années de la République.",
    count: "124 documents"
  },
  {
    id: "sports-legends",
    title: "L'Épopée des Lions",
    period: "1982 - 2002",
    image: "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&q=80&w=1200",
    description: "Revivez les moments de gloire du football camerounais, de l'épopée d'Italie 90 aux sacres africains.",
    count: "250 photos HD"
  },
  {
    id: "urban-evolution",
    title: "Villes en Mouvement",
    period: "1974 - Aujourd'hui",
    image: "https://images.unsplash.com/photo-1449844908441-8829872d2607?auto=format&fit=crop&q=80&w=1200",
    description: "La transformation architecturale de Yaoundé et Douala à travers les décennies.",
    count: "85 galeries"
  },
  {
    id: "great-meetings",
    title: "Diplomatie Historique",
    period: "1975 - 1995",
    image: "https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?auto=format&fit=crop&q=80&w=1200",
    description: "Les visites d'État et les sommets internationaux qui ont marqué le rayonnement du Cameroun.",
    count: "45 dossiers"
  }
];

const MEMORY_ITEMS = [
  { 
    title: "Première Édition de CT", 
    date: "1 Juillet 1974", 
    type: "DOCUMENT", 
    image: "https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&q=80&w=600"
  },
  { 
    title: "Visite de Nelson Mandela", 
    date: "1991", 
    type: "PHOTO", 
    image: "https://images.unsplash.com/photo-1589182397057-b1617b711956?auto=format&fit=crop&q=80&w=600"
  },
  { 
    title: "Inauguration du Pont sur le Wouri", 
    date: "1954/2017", 
    type: "DOSSIER", 
    image: "https://images.unsplash.com/photo-1513828583688-c52646db42da?auto=format&fit=crop&q=80&w=600"
  },
  { 
    title: "Sacres Olympiques 2000", 
    date: "Septembre 2000", 
    type: "PHOTO", 
    image: "https://images.unsplash.com/photo-1461896704190-2aa0f769013c?auto=format&fit=crop&q=80&w=600"
  }
];

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL ?? "";

function getImgUrl(img?: { url?: string } | null): string | null {
  if (!img?.url) return null;
  return img.url.startsWith("http") ? img.url : `${STRAPI_URL}${img.url}`;
}

export default function Archives() {
  const { t } = useI18n();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<{ collections: any[]; items: any[] } | null>(null);
  const [searching, setSearching] = useState(false);
  const [activeCategory, setActiveCategory] = useState("");

  // Données dynamiques
  const { data: collections, loading: colLoading } = useArchiveCollections(activeCategory || undefined);
  const { data: memoryItems, loading: itemLoading } = useArchiveItems();

  // Recherche avec debounce
  const doSearch = useCallback(async (q: string) => {
    if (q.length < 2) { setSearchResults(null); return; }
    setSearching(true);
    try {
      const res = await fetch(`/api/archives/search?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      setSearchResults(data);
    } catch { setSearchResults(null); }
    setSearching(false);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => doSearch(searchQuery), 400);
    return () => clearTimeout(t);
  }, [searchQuery, doSearch]);

  return (
    <div className="min-h-screen bg-[#FDFDFD] flex flex-col">
      <Header />

      <main className="flex-1">
        {/* PROMO TOP BAR */}
        <div className="bg-[#1D2939] text-white py-3 text-center text-[10px] font-bold tracking-[0.05em]">
           <span className="text-[#E8C21A] mr-2">Nouveau :</span> Le portail des archives PDF a déménagé vers le 
           <Link href="/kiosque/archives" className="ml-2 underline hover:text-[#E8C21A] transition-colors">Kiosque Historique</Link>
        </div>

        {/* BREADCRUMB */}
        <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-6">
          <nav className="flex items-center gap-2 text-[10px] font-bold tracking-[0.05em] text-[#667085]">
            <Link href="/" className="hover:text-[#0A8A43]">Accueil</Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-[#1D2939]">Archives & Mémoire</span>
          </nav>
        </div>

        {/* HERO SECTION - INSTITUTIONAL & ELEGANT */}
        <section className="relative py-20 lg:py-32 overflow-hidden border-b border-gray-100">
           <div className="absolute top-0 right-0 w-[50%] h-full bg-[#E8C21A]/5 blur-[120px] pointer-events-none" />
           <div className="absolute bottom-0 left-0 w-[30%] h-full bg-[#0A8A43]/5 blur-[120px] pointer-events-none" />
           
           <div className="max-w-[1280px] mx-auto px-4 lg:px-8 relative z-10 text-center lg:text-left">
              <div className="flex flex-col lg:flex-row items-center gap-16 lg:gap-24">
                 <div className="lg:w-7/12">
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="inline-flex items-center gap-2 px-3 py-1 bg-[#0A8A43]/10 border border-[#0A8A43]/20 rounded-full mb-8"
                    >
                       <History className="w-4 h-4 text-[#0A8A43]" />
                       <span className="text-[10px] font-black text-[#0A8A43] tracking-[0.05em]">Patrimoine National Digital</span>
                    </motion.div>
                    <h1 className="text-5xl lg:text-8xl font-black text-[#1D2939] mb-8 tracking-tighter leading-[0.85]">
                       Mémoire du <br/>
                       <span className="text-gray-300">Cameroun</span>
                    </h1>
                    <p className="text-gray-500 text-xl font-serif italic leading-relaxed max-w-xl mb-12">
                       "Une immersion visuelle et documentaire dans plus d'un demi-siècle d'histoire nationale. Les archives de Cameroon Tribune, gardiennes du temps."
                    </p>
                    
                    {/* Search Field */}
                    <div className="max-w-md relative group">
                       <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-[#0A8A43]" />
                       <input 
                         type="text" 
                         value={searchQuery}
                         onChange={(e) => setSearchQuery(e.target.value)}
                         placeholder="Rechercher un événement, un lieu, une date..."
                         className="w-full pl-14 pr-6 py-5 bg-white border border-gray-200 rounded-[2rem] text-sm focus:border-[#0A8A43] focus:ring-4 focus:ring-[#0A8A43]/5 transition-all outline-none shadow-sm"
                       />
                    </div>
                 </div>
                 
                 <div className="lg:w-5/12 grid grid-cols-2 gap-4">
                     <Link href="/archives/independance" className="aspect-[3/4] rounded-[2rem] overflow-hidden rotate-[-3deg] shadow-2xl border-4 border-white block cursor-pointer group">
                        <img src="https://images.unsplash.com/photo-1590073844006-33379778ae09?auto=format&fit=crop&q=80&w=600" className="w-full h-full object-cover grayscale opacity-50 group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-1000" />
                     </Link>
                     <Link href="/archives/sports-legends" className="aspect-[3/4] rounded-[2rem] overflow-hidden rotate-[3deg] translate-y-10 shadow-2xl border-4 border-white block cursor-pointer group">
                        <img src="https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&q=80&w=600" className="w-full h-full object-cover grayscale opacity-50 group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-1000" />
                     </Link>
                  </div>
              </div>
           </div>
        </section>

        {/* THEMATIC COLLECTIONS - THE CORE PIECE */}
        <section className="py-24 max-w-[1280px] mx-auto px-4 lg:px-8">
           <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-16">
              <div>
                 <h2 className="text-3xl lg:text-5xl font-black text-[#1D2939] tracking-tighter mb-4">{t("archives.collections")}</h2>
                 <p className="text-gray-400 font-serif italic text-lg">Parcourez l'histoire par grands thèmes structurants.</p>
              </div>
              <div className="flex gap-4">
                 <button className="px-6 py-3 border border-gray-200 rounded-xl text-[10px] font-bold tracking-[0.05em] hover:bg-gray-50 transition-colors">Toutes les époques</button>
                 <button className="px-6 py-3 bg-[#1D2939] text-white rounded-xl text-[10px] font-bold tracking-[0.05em] hover:bg-black transition-colors">Explorer</button>
              </div>
           </div>

           {/* Résultats de recherche */}
           {searchQuery.length >= 2 && (
             <div className="mb-8 p-4 bg-amber-50 border border-amber-200 rounded-xl">
               {searching ? (
                 <p className="text-sm text-amber-700">Recherche en cours…</p>
               ) : searchResults ? (
                 <div>
                   <p className="text-sm font-bold text-amber-800 mb-3">
                     {t("archives.searchResults", { n: searchResults.collections.length + searchResults.items.length, q: searchQuery })}
                   </p>
                   {searchResults.collections.length > 0 && (
                     <div className="flex flex-wrap gap-2">
                       {searchResults.collections.map((c: any) => (
                         <Link key={c.documentId} href={`/archives/${c.slug ?? c.documentId}`}
                           className="px-3 py-1.5 bg-white border border-amber-200 rounded-lg text-xs font-bold text-[#1D2939] hover:border-[#0A8A43]">
                           {c.title}
                         </Link>
                       ))}
                     </div>
                   )}
                 </div>
               ) : null}
             </div>
           )}

           <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
              {colLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="animate-pulse">
                    <div className="aspect-video rounded-3xl bg-gray-200 mb-6" />
                    <div className="h-4 bg-gray-200 rounded w-3/4 mb-3" />
                    <div className="h-3 bg-gray-200 rounded w-1/2" />
                  </div>
                ))
              ) : (collections ?? []).length === 0 ? (
                <div className="col-span-2 text-center py-16 text-gray-400">
                  <Archive className="w-12 h-12 mx-auto mb-4 opacity-30" />
                  <p className="text-sm">{t("archives.noCollections")}</p>
                </div>
              ) : (collections ?? []).map((col: any, idx: number) => {
                const imgUrl = getImgUrl(col.coverImage);
                return (
                 <motion.div
                    key={col.documentId}
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    className="group"
                 >
                    <Link href={`/archives/${col.slug ?? col.documentId}`} className="block">
                      <div className="relative aspect-[16/9] rounded-[2.5rem] overflow-hidden mb-8 shadow-xl cursor-pointer bg-gray-200">
                         {imgUrl && <img src={imgUrl} alt={col.title} className="w-full h-full object-cover grayscale-[30%] group-hover:grayscale-0 group-hover:scale-105 transition-all duration-1000" />}
                         <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-10">
                            {col.period && <span className="text-[#E8C21A] text-[10px] font-bold tracking-[0.2em] mb-2">{col.period}</span>}
                            <h3 className="text-3xl font-black text-white tracking-tighter group-hover:translate-x-2 transition-transform">{col.title}</h3>
                         </div>
                      </div>
                    </Link>
                    <p className="text-gray-500 text-lg leading-relaxed mb-6 font-serif">{col.description}</p>
                    <div className="flex items-center justify-between">
                       {col.documentCount && (
                         <span className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 rounded-full text-[10px] font-bold text-gray-500 tracking-[0.05em]">
                           <Camera className="w-3.5 h-3.5" /> {col.documentCount}
                         </span>
                       )}
                       <Link href={`/archives/${col.slug ?? col.documentId}`} className="inline-flex items-center gap-2 font-black text-[10px] text-[#0A8A43] tracking-[0.05em] group-hover:gap-4 transition-all ml-auto">
                          {t("archives.viewCollection")} <ArrowRight className="w-4 h-4" />
                       </Link>
                    </div>
                 </motion.div>
                );
              })}
           </div>
        </section>

        {/* MEMORY GRID - RAW PIECES OF RELICS */}
        <section className="bg-[#1D2939] py-24 text-white">
           <div className="max-w-[1280px] mx-auto px-4 lg:px-8">
              <div className="text-center max-w-3xl mx-auto mb-20">
                 <h2 className="text-3xl lg:text-6xl font-black mb-6 tracking-tighter">{t("archives.memory")}</h2>
                 <p className="text-white/40 text-lg font-serif italic">Des pièces uniques, des documents rares et des instants volés au cours du temps.</p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                  {itemLoading ? (
                    Array.from({ length: 4 }).map((_, i) => (
                      <div key={i} className="animate-pulse">
                        <div className="aspect-[3/4.5] rounded-3xl bg-white/10 mb-4" />
                        <div className="h-3 bg-white/10 rounded w-3/4 mb-2" />
                        <div className="h-2 bg-white/10 rounded w-1/2" />
                      </div>
                    ))
                  ) : (memoryItems ?? []).length === 0 ? (
                    <div className="col-span-4 text-center py-8 text-white/30 text-sm">Aucun item mémoriel disponible.</div>
                  ) : (memoryItems ?? []).map((item: any) => {
                    const imgUrl = getImgUrl(item.image);
                    return (
                    <Link href={`/archives/${item.documentId}`} key={item.documentId} className="group block cursor-pointer">
                       <div className="relative aspect-[3/4.5] rounded-3xl overflow-hidden mb-6 filter sepia-[0.3] group-hover:sepia-0 transition-all duration-700 bg-white/5">
                          {imgUrl && <img src={imgUrl} alt={item.title} className="w-full h-full object-cover" />}
                          <div className="absolute top-4 left-4">
                             <span className="px-3 py-1 bg-white/10 backdrop-blur rounded text-[9px] font-bold text-white/50 tracking-[0.05em] border border-white/10">{item.type}</span>
                          </div>
                          <div className="absolute inset-0 bg-[#0A8A43]/40 opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center">
                             <Zap className="w-10 h-10 text-white" />
                          </div>
                       </div>
                       <h4 className="text-sm font-black tracking-tight mb-1 group-hover:text-[#E8C21A] transition-colors">{item.title}</h4>
                       <p className="text-[10px] font-bold text-white/40 tracking-[0.1em]">{item.date}</p>
                    </Link>
                    );
                  })}
              </div>

              <div className="mt-24 p-12 bg-white/5 border border-white/10 rounded-[3rem] flex flex-col lg:flex-row items-center justify-between gap-10">
                 <div className="max-w-xl">
                    <h3 className="text-2xl font-black mb-4 tracking-tighter">Contribution Citoyenne</h3>
                    <p className="text-white/50 text-base font-serif italic">
                       "Vous possédez des archives rares relatives à l'histoire du journal ou du pays ? Participez à l'enrichissement de la mémoire collective en nous contactant."
                    </p>
                 </div>
                 <Link href="/contact" className="px-12 py-5 bg-[#E8C21A] text-[#1D2939] font-black text-xs tracking-[0.05em] rounded-2xl hover:scale-105 transition-transform flex items-center justify-center">Proposer un document</Link>
              </div>
           </div>
        </section>

        {/* ACCÈS AUX ARCHIVES PDF CALLOUT */}
        <section className="py-24 bg-[#F8F9FA]">
           <div className="max-w-[1280px] mx-auto px-4 lg:px-8">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
                 <div className="relative">
                    <div className="absolute -top-10 -left-10 w-40 h-40 bg-[#0A8A43]/5 rounded-full blur-3xl" />
                    <div className="relative bg-white p-10 rounded-[3rem] shadow-2xl border border-gray-100">
                       <div className="flex items-center gap-6 mb-8">
                          <div className="w-20 h-20 bg-[#0A8A43] rounded-3xl flex items-center justify-center shadow-xl">
                             <BookOpen className="w-10 h-10 text-white" />
                          </div>
                          <div>
                             <h3 className="text-2xl font-black text-[#1D2939] tracking-tighter">Bibliothèque Numérique</h3>
                             <p className="text-gray-400 font-bold text-xs tracking-[0.05em]">15 000+ Numéros</p>
                          </div>
                       </div>
                       <div className="space-y-4 mb-10 text-gray-500 font-serif italic text-base">
                          <p>"Recherchez dans l'intégralité des éditions imprimées de Cameroon Tribune depuis le N°001."</p>
                          <p>"Optimisé pour la recherche académique et la curiosité quotidienne."</p>
                       </div>
                       <Link href="/kiosque/archives" className="w-full py-5 bg-[#1D2939] text-white flex items-center justify-center gap-3 text-xs font-black tracking-[0.05em] rounded-2xl hover:bg-black shadow-xl shadow-black/10">
                          Accéder aux archives PDF <ArrowRight className="w-4 h-4" />
                       </Link>
                    </div>
                 </div>
                 
                 <div>
                    <h2 className="text-3xl lg:text-5xl font-black text-[#1D2939] tracking-tighter mb-8 leading-tight">Gardons l'Histoire <span className="text-[#0A8A43]">Vivante</span>.</h2>
                    <ul className="space-y-8">
                       {[
                         { icon: <Clock className="w-6 h-6 text-[#E8C21A]" />, title: "Indexation Décennale", desc: "Des décennies de faits divers et de décisions politiques accessibles instantanément." },
                         { icon: <Award className="w-6 h-6 text-[#0A8A43]" />, title: "Qualité Archivistique", desc: "Des scans haute définition préservant le grain original du papier journal." },
                         { icon: <Globe className="w-6 h-6 text-[#1FA9E1]" />, title: "Disponibilité Mondiale", desc: "Le patrimoine camerounais accessible partout dans le monde dès 6h du matin." }
                       ].map((item, i) => (
                          <li key={i} className="flex gap-6">
                             <div className="flex-shrink-0 w-12 h-12 bg-white rounded-2xl shadow-sm flex items-center justify-center border border-gray-100">{item.icon}</div>
                             <div>
                                <h4 className="font-black text-[#1D2939] tracking-tight text-sm mb-1">{item.title}</h4>
                                <p className="text-gray-500 text-sm leading-relaxed">{item.desc}</p>
                             </div>
                          </li>
                       ))}
                    </ul>
                 </div>
              </div>
           </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
