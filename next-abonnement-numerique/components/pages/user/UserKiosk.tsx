"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { BookOpen, Calendar, ChevronDown, Clock, Eye, Layers, Loader2, Newspaper, Search, SlidersHorizontal, Star, TrendingUp, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useApp } from "@/contexts/AppContext";
import { ASSETS, formatFrDate, getNextInvoiceId, parseFrDate } from "@/lib/data";
import { loadReadingProgress } from "@/lib/reading-progress";
import { readerFetch } from "@/lib/reader-fetch";
import EditionStructuredView from "@/components/pages/user/EditionStructuredView";
import DeviceBlockedBanner from "@/components/pages/user/DeviceBlockedBanner";
import type { Edition } from "@/lib/data";
import type { EditionToc } from "@/lib/edition-toc";

function isDateWithinSubscriptionPeriod(
  editionDateValue: string,
  startDateValue: string,
  endDateValue: string
): boolean {
  if (!editionDateValue || !startDateValue || !endDateValue) {
    return false;
  }

  const editionDate = parseFrDate(editionDateValue);
  const startDate = parseFrDate(startDateValue);
  const endDate = parseFrDate(endDateValue);
  editionDate.setHours(0, 0, 0, 0);
  startDate.setHours(0, 0, 0, 0);
  endDate.setHours(23, 59, 59, 999);

  return editionDate >= startDate && editionDate <= endDate;
}

export default function UserKiosk({ typeCode }: { typeCode?: string }) {
  const router = useRouter();
  const {
    editions,
    editionTypes,
    currentSubscriber,
    currentSubscriberId,
    subscriptions,
    currentInvoices,
    persistEntity,
    setReadingEdition,
    settings,
    refreshData,
    deviceLimitBlocked,
  } = useApp();

  // Rafraîchit les settings si modifiés ailleurs (admin)
  useEffect(() => {
    function handleStorage(e: StorageEvent) {
      if (e.key === "cameroon-tribune-app-ui-state") {
        refreshData();
      }
    }
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [refreshData]);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState(typeCode ?? "all");
  const [periodFilter, setPeriodFilter] = useState("all");
  const [progressMap, setProgressMap] = useState<Record<string, number | null>>({});
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isTypeDropdownOpen, setIsTypeDropdownOpen] = useState(false);

  // Structured view (smart TOC)
  const [tocEdition, setTocEdition] = useState<Edition | null>(null);
  const [tocData, setTocData] = useState<EditionToc | null>(null);
  const [tocOpen, setTocOpen] = useState(false);
  const [tocLoading, setTocLoading] = useState<string | null>(null);

  const openStructuredView = useCallback(async (edition: Edition) => {
    setTocLoading(edition.id);
    try {
      const res = await readerFetch(`/api/reader/editions/${edition.id}/toc`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg =
          typeof data?.error === "string"
            ? data.error
            : res.status === 403
              ? "Cette édition n'est pas incluse dans votre abonnement."
              : res.status === 404
                ? "Édition introuvable."
                : "Impossible de charger le sommaire.";
        throw new Error(msg);
      }
      setTocEdition(edition);
      setTocData(data.toc ?? null);
      setTocOpen(true);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Impossible de charger le sommaire."
      );
    } finally {
      setTocLoading(null);
    }
  }, []);

  function handleGoToPage(editionId: string, pageNumber: number) {
    setTocOpen(false);
    setReadingEdition(editionId);
    router.push(`/espace-abonne/lecture/${editionId}?page=${pageNumber}`);
  }

  const activeEditionTypes = useMemo(
    () =>
      editionTypes
        .filter((type) => type.active)
        .sort((left, right) => left.displayOrder - right.displayOrder),
    [editionTypes]
  );
  const activeTypeCodes = useMemo(
    () => new Set(activeEditionTypes.map((type) => type.code)),
    [activeEditionTypes]
  );

  const today = new Date();
  const readableEditions = useMemo(
    () =>
      editions
        .filter(
          (edition) =>
            !edition.deletedAt &&
            edition.status === "published" &&
            activeTypeCodes.has(edition.type) &&
            (edition.processingStatus === "ready" || Boolean(edition.pdfUrl))
        )
        .sort((a, b) => {
          const dateDiff = parseFrDate(b.date).getTime() - parseFrDate(a.date).getTime();
          if (dateDiff !== 0) return dateDiff;
          return b.id.localeCompare(a.id);
        }),
    [activeTypeCodes, editions]
  );

  useEffect(() => {
    const map: Record<string, number | null> = {};
    for (const edition of readableEditions) {
      map[edition.id] = loadReadingProgress(currentSubscriberId, edition.id);
    }
    setProgressMap(map);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readableEditions, currentSubscriberId]);

  useEffect(() => {
    if (typeCode && activeTypeCodes.has(typeCode)) {
      setTypeFilter(typeCode);
      return;
    }

    if (typeFilter !== "all" && !activeTypeCodes.has(typeFilter)) {
      setTypeFilter("all");
    }
    // typeFilter intentionally omitted: re-running on every selection would reset the filter
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTypeCodes, typeCode]);

  const filtered = useMemo(
    () =>
      readableEditions
        .filter((edition) => {
          const editionDate = parseFrDate(edition.date);
          const diffDays = Math.floor((today.getTime() - editionDate.getTime()) / 86400000);
          const matchesSearch =
            edition.title.toLowerCase().includes(search.toLowerCase()) ||
            edition.summary?.toLowerCase().includes(search.toLowerCase());
          const matchesType = typeFilter === "all" || edition.type === typeFilter;
          const matchesPeriod =
            periodFilter === "all" ||
            (periodFilter === "today" && diffDays === 0) ||
            (periodFilter === "week" && diffDays >= 0 && diffDays <= 7) ||
            (periodFilter === "archives" && diffDays > 7);
          return matchesSearch && matchesType && matchesPeriod;
        })
        .sort((a, b) => {
          const dateDiff = parseFrDate(b.date).getTime() - parseFrDate(a.date).getTime();
          if (dateDiff !== 0) return dateDiff;
          return b.id.localeCompare(a.id);
        }),
    [periodFilter, readableEditions, search, today, typeFilter]
  );

  function prepareEditionReading(editionId: string) {
    router.prefetch(`/espace-abonne/lecture/${editionId}`);
    void import("@/lib/pdf-prefetch").then(({ prefetchEditionPdf }) =>
      prefetchEditionPdf(editionId)
    );
  }

  async function handleRead(editionId: string) {
    void import("@/lib/pdf-prefetch").then(({ abortEditionPdfPrefetch }) =>
      abortEditionPdfPrefetch(editionId)
    );

    if (!currentSubscriber || !currentSubscriberId) {
      toast.error("Session abonne invalide.");
      return;
    }

    if (currentSubscriber.status === "suspendu") {
      toast.error("Votre compte est suspendu.");
      return;
    }

    if (deviceLimitBlocked) {
      toast.error(
        "Vous avez atteint le nombre maximum d'appareils. Retirez un appareil pour acceder au contenu sur celui-ci."
      );
      router.push("/espace-abonne/appareils");
      return;
    }

    const edition = readableEditions.find((e) => e.id === editionId);
    if (!edition) {
      toast.error("Edition introuvable.");
      return;
    }

    const hasPeriodAccess = subscriptions
      .filter((subscription) => subscription.subscriberId === currentSubscriberId)
      .some((subscription) => {
        if (subscription.status === "suspendu" || subscription.status === "en_attente") {
          return false;
        }

        return isDateWithinSubscriptionPeriod(
          edition.date,
          subscription.startDate,
          subscription.endDate
        );
      });

    const hasSingleEditionPurchase = currentInvoices.some(
      (invoice) =>
        invoice.status === "Payée" &&
        invoice.subscriptionId === `single-edition:${edition.id}`
    );

    if (!hasPeriodAccess && !hasSingleEditionPurchase) {
      toast.error(
        "Cette edition n'est pas incluse dans votre periode d'abonnement. Achetez l'edition unique pour y acceder."
      );
      return;
    }

    if (edition) {
      fetch(`/api/strapi/api/editions/${editionId}/view`, {
        method: "POST",
        credentials: "include",
      }).catch(() => { });
    }
    setReadingEdition(editionId);
    router.push(`/espace-abonne/lecture/${editionId}`);
  }

  async function handleSingleEditionPurchase(editionId: string) {
    if (!currentSubscriberId) {
      toast.error("Session abonne invalide.");
      return;
    }

    const edition = readableEditions.find((entry) => entry.id === editionId);
    if (!edition) {
      toast.error("Edition introuvable.");
      return;
    }

    const existingRequest = currentInvoices.find(
      (invoice) => invoice.status === "Payée" && invoice.subscriptionId === `single-edition:${edition.id}`
    );
    if (existingRequest) {
      toast.info("Cette edition unique est deja achetee.");
      return;
    }

    router.push(`/espace-abonne/paiement/${edition.id}`);
  }



  const periods = [
    { id: "all", label: "Toutes" },
    { id: "today", label: "Aujourd'hui" },
    { id: "week", label: "Cette semaine" },
    { id: "archives", label: "Archives" },
  ];

  // ── Sidebar data ──
  const todayStr = new Date().toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" });
  const todayEdition = readableEditions.find((e) => e.date === todayStr) ?? readableEditions[0] ?? null;

  const lastReadEditions = useMemo(() => {
    return readableEditions
      .filter((e) => progressMap[e.id] != null)
      .slice(0, 3);
  }, [readableEditions, progressMap]);

  const popularEditions = useMemo(() => {
    return [...readableEditions]
      .sort((a, b) => (b.views ?? 0) - (a.views ?? 0))
      .slice(0, 4);
  }, [readableEditions]);

  return (
    <div className="flex gap-8">
      {/* ── Main content (left) ── */}
      <div className="flex-1 min-w-0 space-y-4 sm:space-y-6">
        <DeviceBlockedBanner />
        {/* ── Search bar + type dropdown ── */}
        <div className="flex items-center gap-2">
          {/* Barre de recherche */}
          <div className="relative flex-1">
            <div className="flex items-center gap-1.5 flex-wrap rounded-lg border border-border bg-white px-3 py-2 min-h-[44px]">
              {periodFilter !== "all" && (
                <button
                  onClick={() => setPeriodFilter("all")}
                  className="inline-flex items-center gap-1 rounded-full bg-ct-gold/20 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-ct-gold/30 transition-colors"
                >
                  {periods.find(p => p.id === periodFilter)?.label || periodFilter}
                  <X className="h-3 w-3" />
                </button>
              )}
              <div className="flex flex-1 items-center min-w-[100px]">
                <Search className="h-4 w-4 text-muted-foreground mr-2 shrink-0" />
                <input
                  type="text"
                  placeholder="Rechercher une edition..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                />
              </div>
              <button
                onClick={() => { setIsFilterOpen(!isFilterOpen); setIsTypeDropdownOpen(false); }}
                className={`shrink-0 rounded-md p-1.5 transition-colors ${isFilterOpen ? "bg-ct-green/10 text-ct-green" : "text-muted-foreground hover:text-foreground"}`}
                title="Filtrer par période"
              >
                <SlidersHorizontal className="h-4 w-4" />
              </button>
            </div>

            {/* Dropdown période */}
            {isFilterOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setIsFilterOpen(false)} />
                <div className="absolute left-0 right-0 top-full z-20 mt-1.5 rounded-lg border border-border bg-white p-4 shadow-lg">
                  <p className="mb-2 text-xs font-semibold text-foreground">Période</p>
                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {periods.map((period) => (
                      <button
                        key={period.id}
                        onClick={() => setPeriodFilter(period.id)}
                        className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${periodFilter === period.id ? "border-ct-gold bg-ct-gold/20 text-amber-800" : "border-border text-muted-foreground hover:border-ct-gold/50"}`}
                      >
                        {period.label}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => setIsFilterOpen(false)}
                    className="w-full rounded-md bg-ct-green py-2 text-sm font-semibold text-white hover:bg-ct-green-light transition-colors"
                  >
                    Appliquer &amp; Fermer
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Dropdown types d'éditions */}
          {activeEditionTypes.length > 0 && (
            <div className="relative shrink-0">
              <button
                onClick={() => { setIsTypeDropdownOpen(!isTypeDropdownOpen); setIsFilterOpen(false); }}
                className={`flex items-center gap-1.5 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors min-h-[44px] ${
                  typeFilter !== "all"
                    ? "border-ct-green bg-ct-green/5 text-ct-green"
                    : "border-border bg-white text-muted-foreground hover:text-foreground hover:border-ct-green/40"
                }`}
              >
                <Newspaper className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">
                  {typeFilter === "all"
                    ? "Type d'édition"
                    : activeEditionTypes.find(t => t.code === typeFilter)?.name ?? typeFilter}
                </span>
                <ChevronDown className={`h-3.5 w-3.5 shrink-0 transition-transform ${isTypeDropdownOpen ? "rotate-180" : ""}`} />
              </button>

              {isTypeDropdownOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setIsTypeDropdownOpen(false)} />
                  <div className="absolute right-0 top-full z-20 mt-1.5 min-w-[180px] rounded-lg border border-border bg-white py-1.5 shadow-lg">
                    <button
                      onClick={() => { setTypeFilter("all"); setIsTypeDropdownOpen(false); }}
                      className={`flex w-full items-center gap-2 px-3 py-2 text-sm transition-colors ${typeFilter === "all" ? "bg-ct-green/5 font-semibold text-ct-green" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}
                    >
                      Tous les types
                    </button>
                    <div className="my-1 border-t border-border/60" />
                    {activeEditionTypes.map((type) => (
                      <button
                        key={type.id}
                        onClick={() => { setTypeFilter(type.code); setIsTypeDropdownOpen(false); }}
                        className={`flex w-full items-center gap-2 px-3 py-2 text-sm transition-colors ${typeFilter === type.code ? "bg-ct-green/5 font-semibold text-ct-green" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}
                      >
                        {type.name}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        <div>
          <h2 className="text-lg font-bold text-foreground">Vos editions</h2>
          <p className="text-sm text-muted-foreground">
            {filtered.length === 0
              ? "Aucune edition disponible"
              : `${filtered.length} edition${filtered.length > 1 ? "s" : ""} disponible${filtered.length > 1 ? "s" : ""} dans votre bibliotheque`}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4">
          {filtered.map((edition, index) => (
            (() => {
              const hasPeriodAccess = subscriptions
                .filter((subscription) => subscription.subscriberId === currentSubscriberId)
                .some((subscription) => {
                  if (subscription.status === "suspendu" || subscription.status === "en_attente") {
                    return false;
                  }

                  return isDateWithinSubscriptionPeriod(
                    edition.date,
                    subscription.startDate,
                    subscription.endDate
                  );
                });
              const hasSingleEditionPurchase = currentInvoices.some(
                (invoice) =>
                  invoice.status === "Payée" &&
                  invoice.subscriptionId === `single-edition:${edition.id}`
              );
              const pendingSingleEditionPurchase = currentInvoices.some(
                (invoice) =>
                  invoice.status === "En attente" &&
                  invoice.subscriptionId === `single-edition:${edition.id}`
              );
              const canReadThisEdition = hasPeriodAccess || hasSingleEditionPurchase;

              return (
                <motion.div
                  key={edition.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.04 }}
                >
                  <Card
                    className="group cursor-pointer overflow-hidden border-border/60 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg flex flex-col h-full"
                    onMouseEnter={() => prepareEditionReading(edition.id)}
                    onFocus={() => prepareEditionReading(edition.id)}
                    onClick={() => handleRead(edition.id)}
                  >
                    <div className="relative aspect-[4/5] overflow-hidden bg-secondary">
                      <img
                        src={edition.cover || ASSETS.ctCover1}
                        alt={edition.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                      <div className="absolute left-2.5 top-2.5">
                        <span className="rounded-md bg-ct-green/90 px-2 py-1 text-[10px] font-bold text-white">
                          {edition.typeLabel}
                        </span>
                      </div>
                      {!canReadThisEdition && (
                        <div className="absolute right-2.5 top-2.5">
                          <span className="rounded-md bg-amber-500/95 px-2 py-1 text-[10px] font-bold text-white">
                            Hors abonnement
                          </span>
                        </div>
                      )}
                      <div className="absolute bottom-3 left-3 right-3 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                        <Button
                          size="sm"
                          className="w-full bg-white/90 text-xs font-semibold text-ct-green-dark hover:bg-white"
                        >
                          {canReadThisEdition ? "Lire maintenant" : "Edition unique requise"}
                        </Button>
                      </div>
                    </div>
                    <CardContent className="flex-1 flex flex-col p-2.5">
                      <div className="mb-0.5 truncate text-xs font-semibold text-foreground">{edition.title}</div>
                      {edition.summary && (
                        <p className="mb-1.5 line-clamp-1 text-[11px] text-muted-foreground">{edition.summary}</p>
                      )}
                      <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-2.5 w-2.5" />
                          {edition.date}
                        </span>
                        <div className="flex items-center gap-2.5">
                          <span className="flex items-center gap-1">
                            <Eye className="h-3 w-3" />
                            {edition.views}
                          </span>
                        </div>
                      </div>
                      {progressMap[edition.id] != null ? (
                        <div className="mt-3 flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <BookOpen className="h-3 w-3" />
                            Page {progressMap[edition.id]}
                          </span>
                          <button
                            className="rounded bg-ct-green px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-ct-green-light"
                            onClick={(event) => {
                              event.stopPropagation();
                              handleRead(edition.id);
                            }}
                          >
                            Reprendre
                          </button>
                        </div>
                      ) : (
                        <div className="mt-3 text-xs font-medium text-ct-green">PDF pret a lire</div>
                      )}
                      {settings.enableStructuredView && (
                        <button
                          className="mt-2 flex w-full items-center gap-1.5 rounded-md border border-border/60 px-2 py-1.5 text-[11px] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                          onClick={(event) => {
                            event.stopPropagation();
                            void openStructuredView(edition);
                          }}
                        >
                          {tocLoading === edition.id ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Layers className="h-3 w-3" />
                          )}
                          Sommaire intelligent
                        </button>
                      )}
                      {!canReadThisEdition && (
                        <div className="mt-2 flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-2">
                          <span className="text-[11px] text-amber-700">
                            Non inclus dans votre periode
                          </span>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-7 w-full sm:w-auto border-amber-300 text-[11px] text-amber-700 hover:bg-amber-50"
                            onClick={(event) => {
                              event.stopPropagation();
                              void handleSingleEditionPurchase(edition.id);
                            }}
                          >
                            Acheter
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })()
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="py-16 text-center">
            <SlidersHorizontal className="mx-auto mb-4 h-12 w-12 text-muted-foreground/30" />
            <div className="mb-2 text-lg font-semibold text-foreground">Aucune edition trouvee</div>
            <p className="text-sm text-muted-foreground">
              Essayez de modifier vos filtres ou votre recherche.
            </p>
          </div>
        )}
      </div>

      {/* ── Sidebar (right) ── */}
      <aside className="hidden xl:flex w-[300px] shrink-0 flex-col gap-5">

        {/* Edition du jour */}
        {todayEdition && (
          <div className="rounded-xl border border-border bg-white p-4">
            <div className="mb-3 flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-ct-green/10">
                <Newspaper className="h-3.5 w-3.5 text-ct-green" />
              </div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">Edition du jour</h3>
            </div>
            <div
              className="group cursor-pointer rounded-lg border border-border/50 overflow-hidden transition-all hover:shadow-md hover:border-border"
              onClick={() => handleRead(todayEdition.id)}
            >
              <div className="relative aspect-[3/4] overflow-hidden bg-secondary">
                <img
                  src={todayEdition.cover || ASSETS.ctCover1}
                  alt={todayEdition.title}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="p-3">
                <p className="truncate text-sm font-semibold text-foreground">{todayEdition.title}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{todayEdition.date}</p>
              </div>
            </div>
          </div>
        )}

        {/* Derniere lecture */}
        {lastReadEditions.length > 0 && (
          <div className="rounded-xl border border-border bg-white p-4">
            <div className="mb-3 flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50">
                <Clock className="h-3.5 w-3.5 text-blue-500" />
              </div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">Derniere lecture</h3>
            </div>
            <div className="space-y-2.5">
              {lastReadEditions.map((ed) => (
                <div
                  key={ed.id}
                  className="group flex items-center gap-3 rounded-lg p-2 -mx-2 cursor-pointer transition-colors hover:bg-secondary/60"
                  onClick={() => handleRead(ed.id)}
                >
                  <div className="h-12 w-9 shrink-0 overflow-hidden rounded-md bg-secondary">
                    <img src={ed.cover || ASSETS.ctCover1} alt={ed.title} className="h-full w-full object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-foreground">{ed.title}</p>
                    <p className="text-[11px] text-muted-foreground">Page {progressMap[ed.id]}</p>
                  </div>
                  <button
                    className="shrink-0 rounded-md bg-ct-green/10 px-2 py-1 text-[10px] font-semibold text-ct-green opacity-0 transition-opacity group-hover:opacity-100"
                    onClick={(e) => { e.stopPropagation(); handleRead(ed.id); }}
                  >
                    Reprendre
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Les plus lues */}
        {popularEditions.length > 0 && (
          <div className="rounded-xl border border-border bg-white p-4">
            <div className="mb-3 flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50">
                <TrendingUp className="h-3.5 w-3.5 text-amber-500" />
              </div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">Les plus lues</h3>
            </div>
            <div className="space-y-2">
              {popularEditions.map((ed, i) => (
                <div
                  key={ed.id}
                  className="flex items-center gap-3 rounded-lg p-2 -mx-2 cursor-pointer transition-colors hover:bg-secondary/60"
                  onClick={() => handleRead(ed.id)}
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-secondary text-[11px] font-bold text-muted-foreground">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-foreground">{ed.title}</p>
                    <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                      <Eye className="h-3 w-3" />
                      {ed.views} vues
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Statistiques rapides */}
        <div className="rounded-xl border border-border bg-white p-4">
          <div className="mb-3 flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-50">
              <Star className="h-3.5 w-3.5 text-purple-500" />
            </div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">Votre bibliotheque</h3>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-secondary/50 p-3 text-center">
              <p className="text-lg font-bold text-foreground">{readableEditions.length}</p>
              <p className="text-[10px] font-medium text-muted-foreground">Editions</p>
            </div>
            <div className="rounded-lg bg-secondary/50 p-3 text-center">
              <p className="text-lg font-bold text-foreground">{Object.values(progressMap).filter(v => v != null).length}</p>
              <p className="text-[10px] font-medium text-muted-foreground">En cours</p>
            </div>
          </div>
        </div>
      </aside>

      {tocEdition && (
        <EditionStructuredView
          open={tocOpen}
          onOpenChange={setTocOpen}
          edition={tocEdition}
          toc={tocData}
          readerPages={[]}
          onGoToPage={handleGoToPage}
        />
      )}
    </div>
  );
}
