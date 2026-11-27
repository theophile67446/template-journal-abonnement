import { useState, useEffect } from "react";
import DailyEditionWidget from "@/components/DailyEditionWidget";
import {
  Share2, Bookmark, Facebook, Twitter, Linkedin, MessageCircle,
  ChevronRight, Lock as LockIcon, Crown, FileText, Newspaper, Layers,
  CheckCircle2, Eye, Clock, TrendingUp, ArrowLeft, Type, Sun, Moon, Coffee, Settings2, X, Target
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Link, useParams, useLocation } from "wouter";
import { useFavorites } from "@/hooks/useFavorites";
import { ShareButtons } from "@/components/ShareButtons";
import CommentSection from "@/components/CommentSection";
import { MOCK_ARTICLES } from "@/lib/mockArticles";
import AdPlaceholder from "@/components/AdPlaceholder";
import { useReadingHistory } from "@/hooks/useReadingHistory";
import { getRecommendedArticles } from "@/lib/recommendations";
import SmartRecommendations from "@/components/SmartRecommendations";

function getRubricHref(rubric: string) {
  const normalized = rubric
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

  const rubricMap: Record<string, string> = {
    politique: "politique",
    economie: "economie",
    societe: "societe",
    regions: "regions",
    international: "international",
    sports: "sports",
    culture: "culture",
    presidentiel: "presidentiel",
  };

  return `/${rubricMap[normalized] || "politique"}`;
}

function PremiumBadge({ size = "sm" }: { size?: "sm" | "md" }) {
  if (size === "md") {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#E8C21A]/15 text-[#B8960A] text-[11px] font-black tracking-widest rounded-lg border border-[#E8C21A]/20 shadow-sm">
        <Crown className="w-3.5 h-3.5" /> ACCÈS PREMIUM
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#E8C21A]/15 text-[#B8960A] text-[9px] font-black tracking-widest rounded-md border border-[#E8C21A]/10">
      <Crown className="w-2.5 h-2.5" /> PREMIUM
    </span>
  );
}

function SponsoredBadge({ size = "sm" }: { size?: "sm" | "md" }) {
  if (size === "md") {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0A8A43]/10 text-[#0A8A43] text-[11px] font-black tracking-widest rounded-lg border border-[#0A8A43]/30 shadow-sm">
        <Target className="w-3.5 h-3.5" /> CONTENU SPONSORISÉ
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#0A8A43]/10 text-[#0A8A43] text-[9px] font-black tracking-widest rounded-md border border-[#0A8A43]/20">
      <Target className="w-2.5 h-2.5" /> SPONSORISÉ
    </span>
  );
}

export default function Article() {
  const params = useParams<{ slug?: string }>();
  const [location] = useLocation();
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [showPaywall, setShowPaywall] = useState(true);
  const { isFavorite, toggleFavorite } = useFavorites();

  const slug = params.slug || "premium-vatican";
  const article = MOCK_ARTICLES[slug] || MOCK_ARTICLES["premium-vatican"];
  const { addToHistory, getTopRubrics } = useReadingHistory();

  // Track reading rubric
  useEffect(() => {
    if (article) {
      addToHistory(article.rubric);
    }
  }, [article.slug, article.rubric]);

  // Reading Mode State
  const [fontSize, setFontSize] = useState<"normal" | "large" | "extra">("normal");
  const [readingTheme, setReadingTheme] = useState<"light" | "sepia" | "dark">("light");
  const [showReadingSettings, setShowReadingSettings] = useState(false);

  // Scroll to top on load
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  // Paywall: show only first 2 paragraphs (≈20%) when not subscribed and article is premium
  const freeParaCount = 2;
  const isLocked = article.isPremium && !isSubscribed;
  
  const visibleContent = isLocked 
    ? article.content.slice(0, freeParaCount) 
    : article.content;
    
  const lockedContent = isLocked 
    ? article.content.slice(freeParaCount) 
    : [];

  const sameRubricRecommendations = getRecommendedArticles({
    currentArticle: article,
    limit: 3
  });

  const personalizedRecommendations = getRecommendedArticles({
    currentArticle: article,
    topRubrics: getTopRubrics(),
    limit: 3
  });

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
              <Link href={getRubricHref(article.rubric)} className="hover:text-[#0A8A43] transition-colors">{article.rubric}</Link>
              <ChevronRight className="w-3 h-3" />
              <span className="text-[#1D2939] font-medium truncate max-w-[200px]">Article {article.isPremium ? "Premium" : ""}</span>
            </nav>
          </div>
        </div>

        <article className="max-w-[1280px] mx-auto px-4 lg:px-8 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Main Content */}
            <div className="lg:col-span-8">
              {/* Article Header */}
              <div className="mb-8">
                <div className="flex flex-wrap items-center gap-2 mb-6">
                  <span className="inline-block px-3 py-1 bg-[#066833] text-white text-[11px] font-black tracking-widest rounded uppercase">
                    {article.rubric}
                  </span>
                  {article.isPremium && <PremiumBadge size="md" />}
                  {article.isSponsored && <SponsoredBadge size="md" />}
                </div>
                {!article.isPremium && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-gray-100 text-gray-500 text-[11px] font-bold tracking-wider rounded">
                    ACCÈS LIBRE
                  </span>
                )}
                <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#1D2939] leading-[1.15] mb-4 font-serif">
                  {article.title}
                </h1>
                <p className="text-lg text-[#475467] leading-relaxed font-serif">
                  {article.subtitle}
                </p>
              </div>

              {/* Author & Meta */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-6 mb-8 border-b border-gray-200">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 bg-[#066833] rounded-full flex items-center justify-center text-white font-bold text-sm">
                    {article.author.avatar}
                  </div>
                  <div>
                    <p className="font-bold text-[#1D2939] text-sm">{article.author.name}</p>
                    <p className="text-xs text-[#667085]">{article.author.bio}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-xs text-[#667085] sm:ml-auto flex-wrap">
                  <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {article.date}</span>
                  <span className="opacity-40">•</span>
                  <span>{article.readTime}</span>
                  <span className="opacity-40">•</span>
                  <span className="flex items-center gap-1"><Eye className="w-3 h-3" /> {article.views} vues</span>
                </div>
              </div>

              {/* Featured Image */}
              <figure className="mb-10">
                <div className="overflow-hidden rounded-lg bg-gray-100 aspect-video lg:aspect-[16/9]">
                  <img src={article.image} alt="" className="w-full h-full object-cover" />
                </div>
                <figcaption className="text-xs text-[#667085] mt-3 italic pl-4 border-l-2 border-gray-200">
                  {article.imageCaption}
                </figcaption>
              </figure>

              {/* Reading Settings Contextual Toolbar */}
              <div className="relative mb-8">
                <AnimatePresence mode="wait">
                  {!showReadingSettings && (
                    <motion.div 
                      initial={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20, scale: 0.95 }}
                      className="flex items-center gap-4 bg-[#F9FAFB] border border-[#EAECF0] p-4 sm:pr-20 rounded-2xl shadow-sm z-30"
                    >
                      <div className="flex items-center gap-1.5 text-[#1D2939] font-bold text-xs uppercase tracking-wider mr-2">
                        <Settings2 className="w-4 h-4 text-[#0A8A43]" /> Configuration
                      </div>
                      
                      <div className="h-6 w-px bg-gray-200 mx-2 hidden sm:block" />
                      
                      <div className="flex items-center bg-gray-200/50 rounded-lg p-1">
                        {(["normal", "large", "extra"] as const).map((size) => (
                          <button 
                            key={size}
                            onClick={() => setFontSize(size)}
                            className={`px-3 py-1 rounded-md text-sm font-bold transition-all ${fontSize === size ? "bg-white text-[#0A8A43] shadow-sm" : "text-[#667085] hover:text-[#1D2939]"}`}
                          >
                            {size === "normal" ? "A" : size === "large" ? "A+" : "A++"}
                          </button>
                        ))}
                      </div>
                      
                      <div className="h-6 w-px bg-gray-200 mx-2 hidden sm:block" />
                      
                      <div className="flex items-center bg-gray-200/50 rounded-lg p-1">
                        <button onClick={() => setReadingTheme("light")} className={`p-1.5 rounded-md ${readingTheme === "light" ? "bg-white text-orange-500 shadow-sm" : "text-[#667085]"}`}><Sun className="w-4 h-4" /></button>
                        <button onClick={() => setReadingTheme("sepia")} className={`p-1.5 rounded-md ${readingTheme === "sepia" ? "bg-[#F4ECD8] text-[#5F4B32] shadow-sm" : "text-[#667085]"}`}><Coffee className="w-4 h-4" /></button>
                        <button onClick={() => setReadingTheme("dark")} className={`p-1.5 rounded-md ${readingTheme === "dark" ? "bg-[#1D2939] text-white shadow-sm" : "text-[#667085]"}`}><Moon className="w-4 h-4" /></button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="absolute top-1/2 right-0 z-[40] hidden -translate-y-1/2 translate-x-4 sm:flex lg:translate-x-5">
                  <motion.div
                    initial={false}
                    animate={showReadingSettings ? "open" : "closed"}
                    className="relative"
                  >
                    {!showReadingSettings && (
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setShowReadingSettings(true)}
                        className="w-12 h-12 bg-white border-2 border-[#EAECF0] rounded-full shadow-xl flex items-center justify-center text-[#1D2939] hover:border-[#0A8A43] hover:text-[#0A8A43] transition-all overflow-hidden"
                      >
                        <Type className="w-5 h-5" />
                        <motion.div 
                          className="absolute bottom-0 left-0 right-0 h-1 bg-[#0A8A43]"
                          style={{ scaleX: fontSize === "normal" ? 0.3 : fontSize === "large" ? 0.6 : 1 }}
                        />
                      </motion.button>
                    )}

                    <AnimatePresence>
                      {showReadingSettings && (
                        <motion.div 
                          initial={{ opacity: 0, x: 20, scale: 0.8 }}
                          animate={{ opacity: 1, x: 0, scale: 1 }}
                          exit={{ opacity: 0, x: 20, scale: 0.8 }}
                          className="absolute right-0 top-1/2 min-w-[300px] -translate-y-1/2 bg-white border-2 border-[#0A8A43] p-2 rounded-[2rem] shadow-2xl flex items-center gap-1"
                        >
                          <div className="p-2.5 bg-[#F0FFF4] rounded-full text-[#0A8A43]">
                            <Type className="w-5 h-5" />
                          </div>
                          
                          <div className="flex bg-gray-100 rounded-2xl p-1 mx-1">
                            {([["normal", "A"], ["large", "A+"], ["extra", "A++"]] as const).map(([size, label]) => (
                              <button 
                                key={size}
                                onClick={() => setFontSize(size)}
                                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all ${fontSize === size ? "bg-white text-[#0A8A43] shadow-sm" : "text-gray-400 hover:text-gray-600"}`}
                              >
                                {label}
                              </button>
                            ))}
                          </div>

                          <div className="flex bg-gray-100 rounded-2xl p-1 mr-1">
                            <button onClick={() => setReadingTheme("light")} className={`p-2 rounded-xl ${readingTheme === "light" ? "bg-white text-orange-500 shadow-sm" : "text-gray-400"}`}><Sun className="w-4 h-4" /></button>
                            <button onClick={() => setReadingTheme("sepia")} className={`p-2 rounded-xl ${readingTheme === "sepia" ? "bg-[#F4ECD8] text-[#5F4B32] shadow-sm" : "text-gray-400"}`}><Coffee className="w-4 h-4" /></button>
                            <button onClick={() => setReadingTheme("dark")} className={`p-2 rounded-xl ${readingTheme === "dark" ? "bg-[#1D2939] text-white shadow-sm" : "text-gray-400"}`}><Moon className="w-4 h-4" /></button>
                          </div>

                          <button 
                            onClick={() => setShowReadingSettings(false)}
                            className="p-2.5 text-gray-400 hover:text-red-500 transition-colors"
                          >
                            <X className="w-5 h-5" />
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                </div>
              </div>

              <div 
                className={`max-w-[640px] relative transition-all duration-300 rounded-xl ${
                  readingTheme === "sepia" ? "bg-[#F4ECD8] p-8 text-[#5F4B32] shadow-inner" : 
                  readingTheme === "dark" ? "bg-[#121826] p-8 text-gray-200 shadow-inner" : ""
                }`}
              >
                <div className={`${
                  fontSize === "normal" ? "text-[17px] sm:text-lg" :
                  fontSize === "large" ? "text-xl sm:text-2xl" :
                  "text-2xl sm:text-3xl"
                }`}>
                  {visibleContent.map((paragraph, index) => (
                    <div key={index}>
                      <p className={`leading-[1.75] mb-7 font-serif ${
                        readingTheme === "dark" ? "text-gray-300" : 
                        readingTheme === "sepia" ? "text-[#5F4B32]" : "text-[#1D2939]"
                      }`}>
                        {index === 0 && (
                          <span className={`text-5xl font-bold float-left mr-3 mt-1 leading-none font-serif ${
                            readingTheme === "sepia" ? "text-[#8C6D46]" : "text-[#066833]"
                          }`}>
                            {paragraph.charAt(0)}
                          </span>
                        )}
                        {index === 0 ? paragraph.slice(1) : paragraph}
                      </p>
                      
                      {!article.isPremium && index === 2 && (
                        <div className="my-10">
                          <AdPlaceholder format="640×120" className="w-full" />
                        </div>
                      )}
                    </div>
                  ))}

                  {isLocked && showPaywall && lockedContent.length > 0 && (
                    <div className="relative">
                      <div className="absolute -top-32 left-0 right-0 h-32 bg-gradient-to-b from-transparent to-white pointer-events-none z-10" />

                      <div className="relative z-20 -mt-4">
                        <div className="bg-white border-2 border-[#E8C21A] rounded-2xl shadow-xl overflow-hidden">
                          <div className="h-1.5 bg-gradient-to-r from-[#0A8A43] via-[#E8C21A] to-[#F21F26]" />

                          <div className="p-6 sm:p-8 text-center">
                            <div className="w-20 h-20 bg-[#F0FFF4] rounded-3xl flex items-center justify-center mx-auto mb-10 border-4 border-white shadow-lg">
                              {article.rubric === "ANNONCES LÉGALES" ? (
                                <Layers className="w-10 h-10 text-[#1D2939]" />
                              ) : (
                                <Crown className="w-10 h-10 text-[#B8960A]" />
                              )}
                            </div>
                            <h3 className="text-2xl font-black text-[#1D2939] mb-4">
                              {article.rubric === "ANNONCES LÉGALES" ? "Consultation Juridique Certifiée" : "Contenu réservé aux abonnés"}
                            </h3>
                            <p className="text-sm text-[#475467] mb-6 max-w-md mx-auto leading-relaxed">
                              Vous avez lu <strong>20%</strong> de cet article. Abonnez-vous pour accéder à l'intégralité du contenu premium de Cameroon Tribune.
                            </p>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6 text-left">
                              {article.rubric === "ANNONCES LÉGALES" ? (
                                <Link
                                  href="/publicite"
                                  className="flex items-start gap-3 p-3.5 border-2 border-[#1D2939] rounded-xl bg-gray-50 hover:shadow-sm transition-all group relative lg:col-span-3"
                                >
                                  <span className="absolute -top-2 right-4 px-2 py-0.5 bg-[#1D2939] text-white text-[8px] font-black rounded uppercase tracking-widest">Recommandé pour professionnels</span>
                                  <div className="w-9 h-9 bg-white rounded-lg flex items-center justify-center flex-shrink-0 border border-gray-200">
                                    <Layers className="w-4 h-4 text-[#1D2939]" />
                                  </div>
                                  <div className="flex-1">
                                    <p className="text-xs font-bold text-[#1D2939]">PACK ANNONCES LÉGALES (ILLIMITÉ)</p>
                                    <p className="text-[10px] text-[#667085] mt-0.5">Accès certifié à 100% des avis juridiques et archivage • 750 000 FCFA/an</p>
                                  </div>
                                </Link>
                              ) : (
                                <>
                                  <Link href="/subscription" className="flex items-start gap-3 p-3.5 border border-gray-200 rounded-xl hover:border-[#0A8A43] hover:shadow-sm transition-all group text-inherit no-underline">
                                    <div className="w-9 h-9 bg-[#F0FFF4] rounded-lg flex items-center justify-center flex-shrink-0">
                                      <FileText className="w-4 h-4 text-[#0A8A43]" />
                                    </div>
                                    <div>
                                      <p className="text-xs font-bold text-[#1D2939] group-hover:text-[#0A8A43] transition-colors">Articles Premium</p>
                                      <p className="text-[10px] text-[#667085] mt-0.5">Dès 3 500 FCFA/mois</p>
                                    </div>
                                  </Link>
                                  <Link href="/subscription" className="flex items-start gap-3 p-3.5 border border-gray-200 rounded-xl hover:border-[#1FA9E1] hover:shadow-sm transition-all group text-inherit no-underline">
                                    <div className="w-9 h-9 bg-[#EFF8FF] rounded-lg flex items-center justify-center flex-shrink-0">
                                      <Newspaper className="w-4 h-4 text-[#1FA9E1]" />
                                    </div>
                                    <div>
                                      <p className="text-xs font-bold text-[#1D2939] group-hover:text-[#1FA9E1] transition-colors">Journal PDF</p>
                                      <p className="text-[10px] text-[#667085] mt-0.5">Dès 4 375 FCFA/mois</p>
                                    </div>
                                  </Link>
                                  <Link href="/subscription" className="flex items-start gap-3 p-3.5 border-2 border-[#E8C21A] rounded-xl bg-[#FFFBEB] hover:shadow-sm transition-all group relative text-inherit no-underline">
                                    <span className="absolute -top-2 right-2 px-1.5 py-0.5 bg-[#E8C21A] text-[#1D2939] text-[8px] font-black rounded">BEST</span>
                                    <div className="w-9 h-9 bg-[#FFFBEB] rounded-lg flex items-center justify-center flex-shrink-0 border border-[#E8C21A]/30">
                                      <Layers className="w-4 h-4 text-[#B8960A]" />
                                    </div>
                                    <div>
                                      <p className="text-xs font-bold text-[#1D2939]">Offre Intégrale</p>
                                      <p className="text-[10px] text-[#667085] mt-0.5">Dès 6 500 FCFA/mois</p>
                                    </div>
                                  </Link>
                                </>
                              )}
                            </div>

                            <Link
                              href="/subscription"
                              className="inline-flex items-center gap-2 px-8 py-3.5 bg-[#0A8A43] hover:bg-[#066833] text-white font-bold rounded-lg transition-colors shadow-md text-sm no-underline"
                            >
                              Voir toutes les offres <ChevronRight className="w-4 h-4" />
                            </Link>

                            <div className="mt-4 flex items-center justify-center gap-4 text-xs text-[#667085]">
                              <button
                                onClick={() => setIsSubscribed(true)}
                                className="text-[#0A8A43] font-bold hover:underline"
                              >
                                Déjà abonné ? Se connecter
                              </button>
                              <span className="opacity-30">|</span>
                              <button
                                onClick={() => { setIsSubscribed(true); }}
                                className="text-[#667085] hover:text-[#1D2939]"
                              >
                                Simuler l'accès abonné →
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {!isLocked && article.content.slice(freeParaCount).map((paragraph, index) => (
                    <div key={`locked-${index}`}>
                      <p className={`leading-[1.75] mb-7 font-serif ${
                        readingTheme === "dark" ? "text-gray-300" : 
                        readingTheme === "sepia" ? "text-[#5F4B32]" : "text-[#1D2939]"
                      }`}>
                        {paragraph}
                      </p>

                      {index === 1 && (
                        <div className="my-10">
                          <AdPlaceholder format="640×250" variant="box" className="w-full" />
                        </div>
                      )}
                    </div>
                  ))}

                  {isSubscribed && article.isPremium && (
                    <div className="mt-4 mb-8 flex items-center gap-2 px-4 py-2.5 bg-[#F0FFF4] border border-[#0A8A43]/20 rounded-lg">
                      <Crown className="w-4 h-4 text-[#0A8A43]" />
                      <span className="text-xs font-bold text-[#0A8A43]">Contenu premium — Accès abonné</span>
                      <button onClick={() => setIsSubscribed(false)} className="ml-auto text-[10px] text-[#667085] hover:text-[#F21F26] transition-colors">
                        GÃ©rer mon accÃ¨s
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-10 pt-6 border-t border-gray-200">
                <p className="text-xs font-bold text-[#1D2939] uppercase tracking-wider mb-3">Mots-clés</p>
                <div className="flex flex-wrap gap-2">
                  {article.tags.map((tag) => (
                    <Link key={tag} href={`/recherche?q=${tag}`} className="px-3 py-1.5 bg-[#F2F4F0] text-[#475467] rounded text-xs font-medium hover:bg-gray-200 transition-colors no-underline">
                      {tag}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-gray-200 flex items-center gap-4">
                <ShareButtons
                  title={article.title}
                  url={`/article/${article.slug}`}
                  description={article.content[0].substring(0, 200)}
                  rubrique={article.rubric}
                  variant="inline"
                  showLabel={true}
                />
                <button
                  onClick={() => toggleFavorite({
                    id: article.id,
                    title: article.title,
                    rubric: article.rubric,
                    rubricColor: article.rubricColor,
                    isPremium: article.isPremium,
                    date: article.date,
                    author: article.author.name,
                    excerpt: article.content[0].substring(0, 150) + "...",
                    imageUrl: article.image,
                    savedAt: Date.now(),
                  })}
                  className={`ml-auto flex items-center gap-1.5 text-xs font-bold transition-colors bg-transparent border-none cursor-pointer ${
                    isFavorite(article.id) ? "text-[#E8C21A]" : "text-[#475467] hover:text-[#0A8A43]"
                  }`}
                >
                  <Bookmark className={`w-4 h-4 ${isFavorite(article.id) ? "fill-current" : ""}`} />
                  {isFavorite(article.id) ? "Sauvegardé" : "Sauvegarder"}
                </button>
              </div>

              <div className="mt-10 bg-[#F8F8F5] rounded-lg p-6 border border-gray-100">
                <div className="flex gap-4">
                  <div className="w-14 h-14 bg-[#066833] rounded-full flex items-center justify-center text-white font-bold flex-shrink-0">
                    {article.author.avatar}
                  </div>
                  <div>
                    <p className="font-bold text-[#1D2939] mb-1">{article.author.name}</p>
                    <p className="text-sm text-[#475467] mb-3">{article.author.bio}. Spécialiste reconnu pour ses analyses approfondies.</p>
                    <Link
                      href={`/recherche?q=${encodeURIComponent(article.author.name)}`}
                      className="text-sm font-bold text-[#0A8A43] hover:underline no-underline"
                    >
                      Voir tous les articles de {article.author.name}
                    </Link>
                  </div>
                </div>
              </div>

              <SmartRecommendations 
                articles={sameRubricRecommendations} 
                title="Dans le même sujet" 
                variant="inline" 
              />
              
              <CommentSection
                articleId={article.id}
                articleTitle={article.title}
              />
            </div>

            <aside className="lg:col-span-4">
              <div className="sticky top-20 space-y-8">
                <DailyEditionWidget />

                <Link href="/" className="inline-flex items-center gap-2 text-sm font-bold text-[#0A8A43] hover:text-[#066833] transition-colors mb-2 no-underline">
                  <ArrowLeft className="w-4 h-4" /> Retour à l'accueil
                </Link>

                <AdPlaceholder format="300×250" variant="box" className="w-full" />

                <div className="bg-white rounded-lg border border-gray-200 p-5">
                  <h3 className="text-sm font-black text-[#1D2939] uppercase tracking-wider mb-4 pb-3 border-b border-gray-200 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-[#F21F26]" /> Les plus lus
                  </h3>
                  <div className="space-y-4">
                    {[
                      { title: "MC14 : Le Cameroun prêt à accueillir les délégués", premium: false, slug: "preparations-mc14" },
                      { title: "Assemblée nationale : Prorogation de mandat expliquée", premium: true, slug: "prorogation-mandat" },
                      { title: "Économie : Le FMI revoit la croissance à la hausse", premium: false, slug: "free-economy" },
                      { title: "Sports : Fc Ebolowa confirme sa suprématie", premium: false, slug: "guinness-super-league" },
                    ].map((item, i) => (
                      <Link key={i} href={`/article/${item.slug}`} className="flex items-start gap-3 group no-underline text-inherit">
                        <span className="text-2xl font-black text-[#E4E7EC] group-hover:text-[#0A8A43] transition-colors leading-none w-7 flex-shrink-0">{i + 1}</span>
                        <div>
                          <p className="text-sm font-medium text-[#1D2939] leading-snug group-hover:text-[#0A8A43] transition-colors">{item.title}</p>
                          {item.premium && (
                            <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-[#B8960A] mt-1">
                              <Crown className="w-2.5 h-2.5" /> PREMIUM
                            </span>
                          )}
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>

                <SmartRecommendations 
                  articles={personalizedRecommendations} 
                  title="Recommandé pour vous" 
                  variant="sidebar" 
                />

                <div className="bg-gradient-to-br from-[#066833] to-[#0A8A43] rounded-xl p-5 text-white overflow-hidden relative">
                  <div className="absolute top-0 right-0 w-24 h-24 bg-white/5 rounded-full -translate-y-8 translate-x-8" />
                  <div className="absolute bottom-0 left-0 w-16 h-16 bg-white/5 rounded-full translate-y-6 -translate-x-6" />
                  <div className="relative">
                    <div className="flex items-center gap-1.5 mb-3">
                      <Crown className="w-4 h-4 text-[#E8C21A]" />
                      <span className="text-[10px] font-bold tracking-wider text-green-200">OFFRE INTÉGRALE</span>
                    </div>
                    <h3 className="font-bold text-lg mb-2">Accès illimité</h3>
                    <p className="text-green-100 text-sm mb-4 leading-relaxed">
                      Articles premium + Journal PDF. Tout Cameroon Tribune, partout.
                    </p>
                    <div className="flex items-end gap-1 mb-4">
                      <span className="text-3xl font-black">6 500</span>
                      <span className="text-green-200 text-sm mb-0.5">FCFA/mois</span>
                    </div>
                    <Link href="/subscription" className="block text-center px-4 py-2.5 bg-[#F21F26] hover:bg-[#C9171D] text-white font-bold text-sm rounded-lg transition-colors no-underline">
                      S'abonner maintenant
                    </Link>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
}
