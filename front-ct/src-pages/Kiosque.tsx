"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/i18n/client";
import {
  Calendar,
  Search,
  Filter,
  BookOpen,
  Star,
  ChevronRight,
  ChevronLeft,
  X,
  CreditCard,
  ShieldCheck,
  Zap,
  Eye,
  Lock,
  Archive,
  Newspaper,
  BadgeCheck,
  Sparkles,
  Tag,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { ABONNEMENT_BASE_URL } from "@/lib/hooks";
import { buildLoginUrl, buildSubscriptionUrl, buildUnitEditionUrl } from "@/lib/abonnementLinks";
// import KiosqueReader from "@/components/KiosqueReader"; // désactivé — remplacé par DemoLecteurModal
import { getPurchasedEditionIds, hasEditionAccess, subscribeToEditionAccess } from "@/lib/editionAccess";
import { EmptyEditions } from "@/components/EmptyState";
import type { Edition } from "@/lib/kiosqueData";
import { useSubscriberSession } from "@/lib/premiumAuth";

const DEMO_LECTEUR_URL = "https://srv1603650.hstgr.cloud/demo-lecteur";

// ─── Modal canvas demo-lecteur ────────────────────────────────────────────────
function DemoLecteurModal({ onClose }: { onClose: () => void }) {
  // Fermer sur Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 lg:p-10"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 16 }}
          transition={{ type: "spring", damping: 28, stiffness: 220 }}
          className="relative w-full max-w-5xl h-[88vh] bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Barre titre */}
          <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100 bg-white shrink-0">
            <div className="flex items-center gap-2.5">
              <BookOpen className="w-4 h-4 text-[#0A8A43]" />
              <span className="text-sm font-bold text-[#1D2939]">Aperçu du lecteur numérique</span>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition-colors"
              aria-label="Fermer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* iframe */}
          <iframe
            src={DEMO_LECTEUR_URL}
            className="flex-1 w-full border-0"
            title="Aperçu lecteur numérique"
            allow="fullscreen"
          />
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// ─── Publication color map ────────────────────────────────────────────────────
const PUB_COLORS: Record<string, { bg: string; text: string; dot: string }> = {
  "Cameroon Tribune": { bg: "bg-[#066833]/10", text: "text-[#066833]", dot: "bg-[#066833]" },
  "Nyanga":           { bg: "bg-[#1FA9E1]/10", text: "text-[#1FA9E1]", dot: "bg-[#1FA9E1]" },
  "CT Weekend":       { bg: "bg-[#F21F26]/10", text: "text-[#F21F26]", dot: "bg-[#F21F26]" },
};

function pubColors(pub: string) {
  return PUB_COLORS[pub] ?? { bg: "bg-gray-100", text: "text-gray-600", dot: "bg-gray-400" };
}

// ─── Edition Card ─────────────────────────────────────────────────────────────
function EditionCard({
  ed,
  isLatest,
  isLoggedIn,
  onPreview,
}: {
  ed: Edition;
  isLatest: boolean;
  isLoggedIn: boolean;
  onPreview: (ed: Edition) => void;
}) {
  const { t } = useI18n();
  const colors = pubColors(ed.publication);
  const readUrl = `${ABONNEMENT_BASE_URL}/espace-abonne/lecture/${encodeURIComponent(ed.id)}`;
  const loginUrl = buildLoginUrl("/kiosque");

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="group flex flex-col bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm hover:shadow-xl hover:border-[#0A8A43]/30 transition-all duration-300"
    >
      {/* Cover */}
      <div className="relative aspect-[3/4] overflow-hidden bg-gray-50 flex-shrink-0">
        <img
          src={ed.coverUrl}
          alt={`Édition ${ed.num}`}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
        />

        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        {/* Latest badge */}
        {isLatest && (
          <div className="absolute top-2.5 left-2.5 flex items-center gap-1 px-2 py-1 bg-[#F21F26] rounded-lg text-white text-[9px] font-black tracking-wider shadow-md">
            <span className="w-1.5 h-1.5 bg-white rounded-full animate-ping" />
            {t("kiosque.card.new")}
          </div>
        )}

        {/* Pages badge */}
        {ed.pages && (
          <div className="absolute top-2.5 right-2.5 px-2 py-1 bg-black/60 backdrop-blur-sm rounded-lg text-white text-[9px] font-bold">
            {ed.pages} p.
          </div>
        )}

        {/* Hover actions */}
        <div className="absolute inset-0 flex flex-col items-center justify-end gap-2 p-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          {isLoggedIn ? (
            <a
              href={readUrl}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#0A8A43] hover:bg-[#066833] text-white rounded-xl text-xs font-bold transition-colors shadow-lg"
            >
              <BookOpen className="w-3.5 h-3.5" />
              {t("kiosque.read")}
            </a>
          ) : (
            <a
              href={loginUrl}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#1D2939] hover:bg-black text-white rounded-xl text-xs font-bold transition-colors shadow-lg"
            >
              <Lock className="w-3.5 h-3.5" />
              {t("nav.login")}
            </a>
          )}
          <button
            onClick={() => onPreview(ed)}
            className="w-full flex items-center justify-center gap-2 py-2 bg-white/90 hover:bg-white text-[#1D2939] rounded-xl text-xs font-bold transition-colors"
          >
            <Eye className="w-3.5 h-3.5" />
            {t("kiosque.preview")}
          </button>
        </div>
      </div>

      {/* Info */}
      <div className="p-3 flex flex-col gap-1.5 flex-1">
        {/* Publication tag */}
        <span className={`inline-flex items-center gap-1 self-start px-2 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider ${colors.bg} ${colors.text}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${colors.dot}`} />
          {ed.publication}
        </span>

        {/* Edition number */}
        <p className="text-sm font-bold text-[#1D2939] leading-tight line-clamp-1">
          Nº {ed.num}
        </p>

        {/* Date */}
        <p className="text-[11px] text-[#667085] flex items-center gap-1">
          <Calendar className="w-3 h-3 flex-shrink-0" />
          {ed.date}
        </p>

        {/* Quick access button (always visible on mobile) */}
        {isLoggedIn ? (
          <a
            href={readUrl}
            className="mt-auto pt-2 flex items-center justify-center gap-1.5 py-2 border border-[#0A8A43]/30 text-[#0A8A43] hover:bg-[#0A8A43] hover:text-white rounded-xl text-[11px] font-bold transition-all sm:hidden"
          >
            <BookOpen className="w-3 h-3" />
            {t("kiosque.card.readAction")}
          </a>
        ) : (
          <a
            href={loginUrl}
            className="mt-auto pt-2 flex items-center justify-center gap-1.5 py-2 border border-gray-200 text-[#667085] hover:bg-[#1D2939] hover:text-white hover:border-[#1D2939] rounded-xl text-[11px] font-bold transition-all sm:hidden"
          >
            <Lock className="w-3 h-3" />
            {t("nav.login")}
          </a>
        )}
      </div>
    </motion.article>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function Kiosque({ editions: initialEditions }: { editions: Edition[] }) {
  const { t } = useI18n();
  const { subscriber, loading: sessionLoading } = useSubscriberSession();
  const isLoggedIn = !sessionLoading && !!subscriber;
  const isSubscribed = isLoggedIn;
  const loginUrl = buildLoginUrl("/kiosque");
  const [activePub, setActivePub] = useState<Edition["publication"] | "Toutes">("Toutes");
  const [selectedEdition, setSelectedEdition] = useState<Edition | null>(null);
  const [isReaderOpen, setIsReaderOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [purchasedEditionIds, setPurchasedEditionIds] = useState<string[]>([]);

  const EDITIONS: Edition[] = initialEditions;

  const publications: (Edition["publication"] | "Toutes")[] = ["Toutes", "Cameroon Tribune", "Nyanga", "CT Weekend"];

  const filteredEditions = useMemo(() => {
    const q = searchQuery.toLowerCase().replace(/[.\s]/g, "");
    return EDITIONS.filter((ed) => {
      const matchesPub = activePub === "Toutes" || ed.publication === activePub;
      if (!matchesPub) return false;
      if (!searchQuery.trim()) return true;
      const numNorm = ed.num.toLowerCase().replace(/[.\s]/g, "");
      const idNorm = ed.id.toLowerCase().replace(/[.\s-]/g, "");
      return (
        numNorm.includes(q) ||
        idNorm.includes(q) ||
        ed.date.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ed.publication.toLowerCase().includes(searchQuery.toLowerCase())
      );
    });
  }, [activePub, searchQuery, EDITIONS]);

  const latestEdition = EDITIONS[0];
  const latestEditionHasAccess = latestEdition
    ? isSubscribed || purchasedEditionIds.includes(latestEdition.id) || hasEditionAccess(latestEdition.id)
    : false;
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

  const handlePreview = (ed: Edition) => {
    setSelectedEdition(ed);
    setIsReaderOpen(true);
  };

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
              <span className="text-[#1D2939] font-medium">{t("kiosque.title")}</span>
            </nav>
          </div>
        </div>

        {/* ═══════════════════════════════════════
            UNE DU JOUR
        ═══════════════════════════════════════ */}
        {latestEdition && (
          <section className="bg-[#121826] py-14 lg:py-20 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-[60%] h-full bg-[#0A8A43]/10 blur-[150px] pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-[40%] h-full bg-[#F21F26]/5 blur-[150px] pointer-events-none" />

            <div className="max-w-[1280px] mx-auto px-4 lg:px-8 relative z-10">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-20 items-center">
                {/* Cover */}
                <div className="lg:col-span-4 flex justify-center order-2 lg:order-1">
                  <motion.div
                    initial={{ opacity: 0, x: -40 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="relative group"
                  >
                    <img
                      src={latestEdition.coverUrl}
                      alt="Édition du jour"
                      className="w-[260px] sm:w-[340px] rounded-xl shadow-[0_40px_80px_-16px_rgba(0,0,0,0.8)] transition-transform duration-700 group-hover:-translate-y-3"
                    />
                    <div className="absolute inset-0 bg-gradient-to-tr from-white/10 via-transparent to-black/10 pointer-events-none rounded-xl" />

                    {/* NEW badge */}
                    <div className="absolute -top-3 -right-3 flex items-center gap-1.5 px-4 py-2 bg-[#F21F26] text-white text-[10px] font-black rounded-xl shadow-2xl tracking-wider">
                      <span className="w-1.5 h-1.5 bg-white rounded-full animate-ping" />
                      {t("kiosque.hero.badge")}
                    </div>

                    {/* Hover overlay */}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-[2px] rounded-xl flex items-center justify-center gap-3">
                      {isLoggedIn ? (
                        <a
                          href={`${ABONNEMENT_BASE_URL}/espace-abonne/lecture/${encodeURIComponent(latestEdition.id)}`}
                          className="w-13 h-13 bg-[#0A8A43] text-white rounded-full flex items-center justify-center hover:scale-110 transition-all shadow-xl p-3.5"
                          title="Lire dans l'espace Abonnement"
                        >
                          <BookOpen className="w-6 h-6" />
                        </a>
                      ) : (
                        <a
                          href={loginUrl}
                          className="w-13 h-13 bg-[#1D2939] text-white rounded-full flex items-center justify-center hover:scale-110 transition-all shadow-xl p-3.5"
                          title="Se connecter pour lire"
                        >
                          <Lock className="w-6 h-6" />
                        </a>
                      )}
                      <button
                        onClick={() => handlePreview(latestEdition)}
                        className="w-13 h-13 bg-white text-[#1D2939] rounded-full flex items-center justify-center hover:scale-110 transition-all shadow-xl p-3.5"
                        title="Aperçu"
                      >
                        <Eye className="w-6 h-6" />
                      </button>
                    </div>
                  </motion.div>
                </div>

                {/* Details */}
                <div className="lg:col-span-8 text-white order-1 lg:order-2">
                  <motion.div
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15 }}
                  >
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-white/5 rounded-full text-[10px] font-black text-green-400 uppercase tracking-widest mb-6 border border-white/10">
                      <ShieldCheck className="w-3.5 h-3.5" /> {t("kiosque.title")} Premium
                    </div>

                    <h1 className="text-4xl lg:text-6xl font-black mb-4 font-serif leading-tight">
                      Cameroon <span className="text-[#0A8A43]">Tribune</span>
                    </h1>

                    <p className="text-white/55 text-base mb-8 max-w-lg leading-relaxed">
                      {t("kiosque.hero.desc")}
                    </p>

                    {/* Stats row */}
                    <div className="flex flex-wrap items-center gap-6 lg:gap-10 mb-8 py-6 border-y border-white/10">
                      <div>
                        <p className="text-white/40 text-[9px] uppercase font-black tracking-widest mb-1">{t("kiosque.hero.stats.edition")}</p>
                        <p className="text-xl font-bold">{latestEdition.num}</p>
                      </div>
                      <div className="w-px h-10 bg-white/10 hidden sm:block" />
                      <div>
                        <p className="text-white/40 text-[9px] uppercase font-black tracking-widest mb-1">{t("kiosque.hero.stats.date")}</p>
                        <p className="text-xl font-bold">{latestEdition.date}</p>
                      </div>
                      {latestEdition.pages && (
                        <>
                          <div className="w-px h-10 bg-white/10 hidden sm:block" />
                          <div>
                            <p className="text-white/40 text-[9px] uppercase font-black tracking-widest mb-1">{t("kiosque.hero.stats.pages")}</p>
                            <p className="text-xl font-bold">
                              {latestEdition.pages}{" "}
                              <span className="text-[10px] text-[#0A8A43] font-black">HD</span>
                            </p>
                          </div>
                        </>
                      )}
                      <div className="w-px h-10 bg-white/10 hidden sm:block" />
                      <div>
                        <p className="text-white/40 text-[9px] uppercase font-black tracking-widest mb-1">{t("kiosque.hero.stats.publication")}</p>
                        <p className="text-xl font-bold">{latestEdition.publication}</p>
                      </div>
                    </div>

                    {/* CTA buttons */}
                    <div className="flex flex-col sm:flex-row gap-3 mb-8">
                      {isLoggedIn ? (
                        <a
                          href={`${ABONNEMENT_BASE_URL}/espace-abonne/lecture/${encodeURIComponent(latestEdition.id)}`}
                          className="inline-flex items-center justify-center gap-2.5 px-8 py-4 bg-[#0A8A43] hover:bg-[#066833] text-white font-black text-xs tracking-widest rounded-xl transition-all shadow-2xl shadow-[#0A8A43]/20"
                        >
                          <BookOpen className="w-4 h-4" />
                          {t("kiosque.read").toUpperCase()}
                        </a>
                      ) : (
                        <a
                          href={loginUrl}
                          className="inline-flex items-center justify-center gap-2.5 px-8 py-4 bg-[#0A8A43] hover:bg-[#066833] text-white font-black text-xs tracking-widest rounded-xl transition-all shadow-2xl shadow-[#0A8A43]/20"
                        >
                          <Lock className="w-4 h-4" />
                          {t("nav.login").toUpperCase()}
                        </a>
                      )}
                      {latestEditionHasAccess ? (
                        <button
                          onClick={() => handlePreview(latestEdition)}
                          className="inline-flex items-center justify-center gap-2.5 px-8 py-4 bg-white/10 hover:bg-white/20 text-white font-black text-xs tracking-widest rounded-xl transition-all border border-white/20"
                        >
                          <Eye className="w-4 h-4" /> {t("kiosque.preview").toUpperCase()}
                        </button>
                      ) : (
                        <Link
                          href={buildUnitEditionUrl(latestEdition.id)}
                          className="inline-flex items-center justify-center gap-2.5 px-8 py-4 bg-white/10 hover:bg-white/20 text-white font-black text-xs tracking-widest rounded-xl transition-all border border-white/20"
                        >
                          <CreditCard className="w-4 h-4" /> {t("kiosque.buy").toUpperCase()}
                        </Link>
                      )}
                    </div>

                    <div className="flex items-center gap-5 text-xs text-white/35 font-bold uppercase tracking-wider">
                      <span className="flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-orange-400" /> {t("kiosque.hero.secureAccess")}
                      </span>
                      <span className="w-1 h-1 bg-white/20 rounded-full" />
                      <span className="flex items-center gap-1.5">
                        <Archive className="w-3.5 h-3.5 text-blue-400" /> {t("kiosque.hero.archivesSince")}
                      </span>
                    </div>
                  </motion.div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ═══════════════════════════════════════
            GRILLE ARCHIVES
        ═══════════════════════════════════════ */}
        <section className="bg-white py-12">
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8">

            {/* Section header */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <h2 className="text-2xl font-black text-[#1D2939] flex items-center gap-3">
                  <span className="w-1 h-7 bg-[#0A8A43] rounded-full" />
                  {t("kiosque.subtitle")}
                </h2>
                <p className="mt-1 text-sm text-[#667085] pl-4">
                  {filteredEditions.length > 0
                    ? t("kiosque.list.availableEditions", { count: filteredEditions.length })
                    : t("kiosque.noEditions")}
                </p>
              </div>

              {/* Subscribe shortcut */}
              <Link
                href={buildSubscriptionUrl()}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0A8A43] hover:bg-[#066833] text-white text-xs font-black tracking-wider rounded-xl transition-colors self-start sm:self-auto"
              >
                <Sparkles className="w-4 h-4" />
                {t("kiosque.list.subscribeAction")}
              </Link>
            </div>

            {/* Toolbar */}
            <div className="flex flex-col lg:flex-row lg:items-center gap-4 mb-8">
              {/* Publication tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-hide flex-1">
                {publications.map((pub) => {
                  const colors = pub !== "Toutes" ? pubColors(pub) : null;
                  return (
                    <button
                      key={pub}
                      onClick={() => setActivePub(pub)}
                      className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                        activePub === pub
                          ? "bg-[#0A8A43] text-white shadow-md"
                          : "bg-[#F8F8F5] text-[#475467] hover:bg-gray-100"
                      }`}
                    >
                      {colors && activePub !== pub && (
                        <span className={`w-1.5 h-1.5 rounded-full ${colors.dot}`} />
                      )}
                      {pub === "Toutes" ? t("kiosque.filters.all") : pub}
                    </button>
                  );
                })}
              </div>

              {/* Search + filter */}
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#98A2B3]" />
                  <input
                    type="text"
                    placeholder={t("kiosque.list.searchPlaceholder")}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 pr-4 py-2.5 bg-[#F8F8F5] border border-transparent rounded-xl text-sm focus:bg-white focus:border-[#0A8A43] focus:outline-none transition-all w-44"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#98A2B3] hover:text-[#667085]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-bold transition-all ${
                    showFilters
                      ? "bg-[#0A8A43] text-white"
                      : "bg-[#F8F8F5] text-[#475467] hover:bg-gray-200"
                  }`}
                >
                  <Filter className="w-4 h-4" />
                  <span className="hidden sm:inline">{t("kiosque.list.filtersBtn")}</span>
                </button>
              </div>
            </div>

            {/* Filter drawer */}
            <AnimatePresence>
              {showFilters && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden mb-8"
                >
                  <div className="p-6 bg-[#F8F8F5] rounded-2xl border border-gray-100 grid grid-cols-1 md:grid-cols-3 gap-8">
                    <div>
                      <p className="text-[10px] font-black tracking-widest uppercase text-[#667085] mb-3 flex items-center gap-2">
                        <Calendar className="w-3 h-3" /> {t("kiosque.list.filterYear")}
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {["2026", "2025", "2024", "2023"].map((y) => (
                          <button
                            key={y}
                            className="px-3 py-2 bg-white rounded-lg text-xs font-bold border border-gray-200 hover:border-[#0A8A43] hover:text-[#0A8A43] transition-colors"
                          >
                            {y}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="text-[10px] font-black tracking-widest uppercase text-[#667085] mb-3 flex items-center gap-2">
                        <Newspaper className="w-3 h-3" /> {t("kiosque.list.filterType")}
                      </p>
                      <div className="space-y-2">
                        {[
                          t("kiosque.list.types.daily"), 
                          t("kiosque.list.types.special"), 
                          t("kiosque.list.types.dossier"), 
                          t("kiosque.list.types.legal")
                        ].map((t) => (
                          <label key={t} className="flex items-center gap-2.5 cursor-pointer group">
                            <div className="w-4 h-4 rounded border-2 border-gray-300 group-hover:border-[#0A8A43] transition-colors flex-shrink-0" />
                            <span className="text-sm text-[#475467] group-hover:text-[#1D2939]">{t}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                    <div className="flex flex-col justify-end gap-2">
                      <button className="w-full py-3 bg-[#1D2939] hover:bg-black text-white font-black text-xs tracking-widest rounded-xl transition-colors">
                        {t("kiosque.list.applyFilters")}
                      </button>
                      <button
                        onClick={() => setShowFilters(false)}
                        className="w-full py-3 border border-gray-200 text-[#667085] font-bold text-xs rounded-xl hover:bg-gray-50 transition-colors"
                      >
                        {t("kiosque.list.closeFilters")}
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Editions grid */}
            {filteredEditions.length === 0 ? (
              <EmptyEditions />
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 lg:gap-5">
                {filteredEditions.map((ed, i) => (
                  <EditionCard
                    key={ed.id}
                    ed={ed}
                    isLatest={i === 0 && activePub === "Toutes"}
                    isLoggedIn={isLoggedIn}
                    onPreview={handlePreview}
                  />
                ))}
              </div>
            )}

            {filteredEditions.length > 0 && (
              <div className="text-center mt-10">
                <button className="inline-flex items-center gap-2 px-8 py-3.5 border-2 border-gray-200 hover:border-[#0A8A43] hover:text-[#0A8A43] text-[#475467] font-black text-xs tracking-widest rounded-xl transition-all">
                  {t("kiosque.list.moreArchives")}
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </section>

        {/* ═══════════════════════════════════════
            AVANTAGES
        ═══════════════════════════════════════ */}
        <section className="bg-[#F8F8F5] py-16 border-t border-gray-100">
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8">
            <div className="text-center mb-10">
              <h2 className="text-xl font-black text-[#1D2939] mb-2">{t("kiosque.benefits.title")}</h2>
              <p className="text-sm text-[#667085]">{t("kiosque.benefits.subtitle")}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                {
                  icon: <Zap className="w-6 h-6 text-[#0A8A43]" />,
                  color: "bg-[#0A8A43]/10",
                  title: t("kiosque.benefits.items.immediate.title"),
                  desc: t("kiosque.benefits.items.immediate.desc"),
                },
                {
                  icon: <Archive className="w-6 h-6 text-[#1FA9E1]" />,
                  color: "bg-[#1FA9E1]/10",
                  title: t("kiosque.benefits.items.archives.title"),
                  desc: t("kiosque.benefits.items.archives.desc"),
                },
                {
                  icon: <BadgeCheck className="w-6 h-6 text-[#F21F26]" />,
                  color: "bg-[#F21F26]/10",
                  title: t("kiosque.benefits.items.multi.title"),
                  desc: t("kiosque.benefits.items.multi.desc"),
                },
              ].map((item) => (
                <div key={item.title} className="flex gap-4 p-5 bg-white rounded-2xl border border-gray-100 shadow-sm">
                  <div className={`w-12 h-12 ${item.color} rounded-2xl flex items-center justify-center flex-shrink-0`}>
                    {item.icon}
                  </div>
                  <div>
                    <h3 className="font-bold text-[#1D2939] mb-1.5">{item.title}</h3>
                    <p className="text-sm text-[#667085] leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════
            CTA
        ═══════════════════════════════════════ */}
        <section className="bg-[#1D2939] py-14 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-[#066833]/20 to-transparent" />
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="max-w-xl">
              <h2 className="text-2xl font-black text-white mb-3">{t("kiosque.cta.title")}</h2>
              <p className="text-white/60 leading-relaxed text-sm">
                {t("kiosque.cta.desc")}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
              <Link
                href={buildSubscriptionUrl()}
                className="px-7 py-3.5 bg-[#E8C21A] text-[#1D2939] font-black text-xs tracking-widest rounded-xl hover:brightness-105 transition-all text-center"
              >
                {t("kiosque.cta.viewOffers")}
              </Link>
              <Link
                href="/contact"
                className="px-7 py-3.5 bg-white/10 text-white border border-white/20 font-black text-xs tracking-widest rounded-xl hover:bg-white/20 transition-all text-center"
              >
                {t("kiosque.cta.requestQuote")}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />

      {isReaderOpen && (
        <DemoLecteurModal onClose={() => setIsReaderOpen(false)} />
      )}
    </div>
  );
}
