"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  X,
  ZoomIn,
  ZoomOut,
  Maximize2,
  BookOpen,
  Eye,
  Lock,
} from "lucide-react";
import { Edition } from "@/lib/kiosqueData";
import { buildSubscriptionUrl, buildUnitEditionUrl } from "@/lib/abonnementLinks";
import { useI18n } from "@/i18n/client";

interface KiosqueReaderProps {
  edition: Edition;
  onClose: () => void;
  isSubscribed?: boolean;
}

interface DemoConfig {
  demoPageLimit: number;
  maxDemoPageLimit: number;
}

export default function KiosqueReader({ edition, onClose, isSubscribed = false }: KiosqueReaderProps) {
  const { t } = useI18n();
  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [isFullScreen, setIsFullScreen] = useState(false);

  // Config démo chargée depuis l'API abonnement
  const [demoConfig, setDemoConfig] = useState<DemoConfig>({ demoPageLimit: 5, maxDemoPageLimit: 5 });

  // Cache des URLs d'images par page (null = en erreur, undefined = non chargé)
  const [pageImageStatus, setPageImageStatus] = useState<Record<number, "loading" | "ok" | "error">>({});

  const DEMO_LIMIT = demoConfig.demoPageLimit;
  const isLocked = !isSubscribed && currentPage > DEMO_LIMIT;

  // Charger la config démo au montage — appel sur /api/reader/demo/config (même origine, proxy interne)
  useEffect(() => {
    fetch("/api/reader/demo/config")
      .then((r) => r.ok ? r.json() : null)
      .then((data) => {
        if (data?.demoPageLimit) setDemoConfig(data as DemoConfig);
      })
      .catch(() => {/* fallback sur la valeur par défaut */});
  }, []);

  const getPageImageUrl = useCallback(
    (page: number): string => {
      if (page === 1) return edition.coverUrl;
      // Proxy local (même origine) pour éviter CORS cross-port
      return `/api/reader/demo/editions/${edition.id}/pages/${page}/image`;
    },
    [edition.id, edition.coverUrl]
  );

  // Précharger les pages adjacentes
  useEffect(() => {
    if (isLocked) return;
    const pagesToPreload = [currentPage, currentPage + 1, currentPage + 2].filter(
      (p) => p >= 1 && p <= Math.min(DEMO_LIMIT, edition.pages || 999)
    );
    pagesToPreload.forEach((p) => {
      if (pageImageStatus[p]) return;
      setPageImageStatus((prev) => ({ ...prev, [p]: "loading" }));
      const img = new Image();
      img.src = getPageImageUrl(p);
      img.onload = () => setPageImageStatus((prev) => ({ ...prev, [p]: "ok" }));
      img.onerror = () => setPageImageStatus((prev) => ({ ...prev, [p]: "error" }));
    });
  }, [currentPage, DEMO_LIMIT, edition.pages, isLocked, getPageImageUrl, pageImageStatus]);

  const nextPage = () => {
    if (isLocked) return;
    const maxPage = isSubscribed ? edition.pages : Math.min(DEMO_LIMIT + 1, edition.pages);
    if (currentPage < maxPage) {
      setCurrentPage((p) => p + 1);
    }
  };

  const prevPage = () => {
    if (currentPage > 1) {
      setCurrentPage((p) => p - 1);
    }
  };

  const toggleFullScreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullScreen(true);
      return;
    }

    if (document.exitFullscreen) {
      document.exitFullscreen();
      setIsFullScreen(false);
    }
  };

  const goToSubscription = (unitPurchase: boolean) => {
    const destination = unitPurchase
      ? buildUnitEditionUrl(edition.id)
      : buildSubscriptionUrl();

    window.location.assign(destination);
  };

  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-[#121826] text-white transition-all duration-500">
      <div className="flex items-center justify-between px-4 lg:px-8 h-16 border-b border-white/10 bg-black/40 backdrop-blur-xl">
        <div className="flex items-center gap-4">
          <BookOpen className="w-5 h-5 text-[#0A8A43]" />
          <div className="hidden sm:block">
            <h3 className="text-sm font-bold truncate max-w-[200px] lg:max-w-md">
              {edition.publication} - {edition.num}
            </h3>
            <p className="text-[10px] text-white/50 uppercase tracking-widest">{edition.date}</p>
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-4">
          <div className="hidden sm:flex items-center bg-white/5 rounded-lg p-1 border border-white/10">
            <button onClick={() => setZoom(Math.max(0.5, zoom - 0.1))} className="p-1.5 hover:bg-white/10 rounded transition-colors">
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-[10px] font-bold w-12 text-center">{Math.round(zoom * 100)}%</span>
            <button onClick={() => setZoom(Math.min(2, zoom + 0.1))} className="p-1.5 hover:bg-white/10 rounded transition-colors">
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>

          <div className="h-6 w-px bg-white/10 mx-1 hidden sm:block" />

          <div className="h-6 w-px bg-white/10 mx-1 hidden sm:block" />

          <button onClick={toggleFullScreen} className="p-2 hover:bg-white/10 rounded-lg transition-colors hidden sm:block">
            <Maximize2 className="w-4 h-4" />
          </button>

          <div className="h-6 w-px bg-white/10 mx-1 hidden sm:block" />

          <button onClick={onClose} className="p-2 bg-white/10 hover:bg-[#F21F26] rounded-full transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="flex-1 relative overflow-hidden flex items-center justify-center p-4 lg:p-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentPage}
            initial={{ opacity: 0, scale: 0.95, y: 10, rotateY: 15 }}
            animate={{ opacity: 1, scale: zoom, y: 0, rotateY: 0 }}
            exit={{ opacity: 0, scale: 1.05, y: -10, rotateY: -15 }}
            transition={{ type: "spring", damping: 25, stiffness: 120 }}
            className={`h-full max-w-[900px] w-full shadow-[0_50px_100px_-20px_rgba(0,0,0,0.5)] rounded-sm relative origin-center overflow-hidden ${isLocked ? "bg-[#121826]" : "bg-white"}`}
          >
            {/* CTA abonnement — page verrouillée */}
            {isLocked ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center text-white">
                <div className="w-20 h-20 bg-[#F21F26] rounded-3xl flex items-center justify-center mb-6 shadow-2xl animate-pulse">
                  <Lock className="w-10 h-10 text-white" />
                </div>
                <h3 className="text-2xl font-black mb-2 uppercase tracking-tight">{t("kiosqueReader.restricted.title")}</h3>
                <p className="text-white/60 text-sm max-w-sm mb-8">
                  {t("kiosqueReader.restricted.desc")}
                </p>
                <div className="flex flex-col gap-3 w-full max-w-xs">
                  <button
                    onClick={() => goToSubscription(false)}
                    className="py-4 bg-[#0A8A43] hover:bg-[#066833] text-white font-black rounded-xl transition-all shadow-xl shadow-[#0A8A43]/20"
                  >
                    {t("kiosqueReader.restricted.subscribe")}
                  </button>
                  <button
                    onClick={() => goToSubscription(true)}
                    className="py-4 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl transition-all"
                  >
                    {t("kiosqueReader.restricted.buy", { price: edition.price })}
                  </button>
                </div>
              </div>
            ) : (
              /* Image de la page courante */
              <>
                {pageImageStatus[currentPage] === "error" ? (
                  <div className="absolute inset-0 bg-[#F8F8F5] flex flex-col items-center justify-center gap-4 text-[#1D2939]">
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                      className="w-10 h-10 border-4 border-[#0A8A43]/10 border-t-[#0A8A43] rounded-full"
                    />
                    <p className="text-xs font-black tracking-widest uppercase text-center px-8">
                      Page en cours de traitement…
                    </p>
                  </div>
                ) : (
                  <img
                    key={currentPage}
                    src={getPageImageUrl(currentPage)}
                    alt={`Page ${currentPage}`}
                    className="absolute inset-0 w-full h-full object-contain bg-white"
                    onError={() => setPageImageStatus((prev) => ({ ...prev, [currentPage]: "error" }))}
                    onLoad={() => setPageImageStatus((prev) => ({ ...prev, [currentPage]: "ok" }))}
                  />
                )}
                {pageImageStatus[currentPage] === "loading" && (
                  <div className="absolute inset-0 bg-[#F8F8F5] flex items-center justify-center">
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                      className="w-10 h-10 border-4 border-[#0A8A43]/10 border-t-[#0A8A43] rounded-full"
                    />
                  </div>
                )}
                <div className="absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-black/5 to-transparent pointer-events-none" />
              </>
            )}
          </motion.div>
        </AnimatePresence>

        <div className="absolute inset-x-0 bottom-10 flex items-center justify-center gap-10 pointer-events-none">
          <button
            onClick={prevPage}
            disabled={currentPage === 1}
            className={`w-14 h-14 bg-black/50 hover:bg-[#0A8A43] backdrop-blur-xl border border-white/20 rounded-full flex items-center justify-center transition-all pointer-events-auto ${
              currentPage === 1 ? "opacity-30 cursor-not-allowed" : "hover:scale-110"
            }`}
          >
            <ChevronLeft className="w-6 h-6" />
          </button>

          <div className="bg-black/50 backdrop-blur-xl border border-white/20 rounded-full px-6 py-3 pointer-events-auto flex items-center gap-3">
            <span className="text-[10px] font-black tracking-widest uppercase text-white/40">{t("kiosqueReader.controls.page")}</span>
            <span className="text-lg font-black">{currentPage}</span>
            <span className="text-[#0A8A43] font-black">/</span>
            <span className="text-base font-bold text-white/60">
              {isSubscribed ? edition.pages : `${DEMO_LIMIT} aperçu`}
            </span>
          </div>

          <button
            onClick={nextPage}
            disabled={isLocked || currentPage >= (isSubscribed ? edition.pages : Math.min(DEMO_LIMIT + 1, edition.pages))}
            className={`w-14 h-14 backdrop-blur-xl border border-white/20 rounded-full flex items-center justify-center transition-all pointer-events-auto ${
              isLocked || currentPage >= (isSubscribed ? edition.pages : Math.min(DEMO_LIMIT + 1, edition.pages))
                ? "bg-black/30 opacity-30 cursor-not-allowed"
                : "bg-black/50 hover:bg-[#0A8A43] hover:scale-110"
            }`}
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>
      </div>

      <div className="px-4 lg:px-8 h-12 border-t border-white/10 bg-black/40 backdrop-blur-xl flex items-center justify-between text-[10px] font-bold text-white/40 uppercase tracking-widest">
        <div className="flex items-center gap-4 lg:gap-6">
          <span className="hidden sm:inline">{t("kiosqueReader.footer.copyright")}</span>
          <span className="hidden lg:inline">{t("kiosqueReader.footer.secure")}</span>
        </div>
        <div className="flex items-center gap-4">
          {isSubscribed ? (
            <span className="text-[#0A8A43] flex items-center gap-2">
              <Eye className="w-3.5 h-3.5" /> {t("kiosqueReader.footer.unlimited")}
            </span>
          ) : (
            <span className="text-orange-400 flex items-center gap-2">
              <Lock className="w-3.5 h-3.5" />
              Aperçu : {Math.min(currentPage, DEMO_LIMIT)}/{DEMO_LIMIT} page{DEMO_LIMIT > 1 ? "s" : ""} gratuites
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
