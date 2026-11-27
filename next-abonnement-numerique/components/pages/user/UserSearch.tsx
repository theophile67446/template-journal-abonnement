"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileText,
  Filter,
  Layers,
  Loader2,
  Search,
  ShoppingCart,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useApp } from "@/contexts/AppContext";
import {
  ASSETS,
  formatFrDate,
  getNextInvoiceId,
  parseFrDate,
} from "@/lib/data";

// ── Types ──

interface SearchResult {
  editionId: string;
  editionTitle: string;
  editionDate: string;
  editionType: string;
  editionTypeLabel: string;
  editionCover: string;
  pageNumber: number;
  title: string;
  excerpt: string;
  section: string;
}

type AiStatusPayload = {
  searchEnabled: boolean;
  apiKeyConfigured: boolean;
  provider: "openai" | "xai" | null;
  searchActive: boolean;
  message: string;
  code: string;
};

interface SearchResponse {
  results: SearchResult[];
  total: number;
  page: number;
  perPage: number;
  aiEnhanced?: boolean;
  ai?: AiStatusPayload;
  aiWarning?: string;
  error?: string;
  code?: string;
}

// ── Helpers ──

function isDateWithinSubscriptionPeriod(
  editionDateValue: string,
  startDateValue: string,
  endDateValue: string
): boolean {
  if (!editionDateValue || !startDateValue || !endDateValue) return false;
  const editionDate = parseFrDate(editionDateValue);
  const startDate = parseFrDate(startDateValue);
  const endDate = parseFrDate(endDateValue);
  editionDate.setHours(0, 0, 0, 0);
  startDate.setHours(0, 0, 0, 0);
  endDate.setHours(23, 59, 59, 999);
  return editionDate >= startDate && editionDate <= endDate;
}

function highlightKeyword(text: string, keyword: string): React.ReactNode[] {
  if (!keyword) return [text];
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(${escaped})`, "gi");
  const parts = text.split(regex);
  return parts.map((part, idx) =>
    regex.test(part) ? (
      <mark key={idx} className="rounded bg-ct-gold/40 px-0.5 text-ct-green-dark font-medium">
        {part}
      </mark>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
}

// ── Component ──

export default function UserSearch() {
  const router = useRouter();
  const {
    editionTypes,
    subscriptions,
    currentSubscriberId,
    currentSubscriber,
    currentInvoices,
    persistEntity,
    setReadingEdition,
    settings,
  } = useApp();

  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(20);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [aiEnhanced, setAiEnhanced] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(null);

  // Guard: redirect if feature disabled by admin
  useEffect(() => {
    if (!settings.enableAdvancedSearch) {
      router.replace("/espace-abonne");
    }
  }, [settings.enableAdvancedSearch, router]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/auth/session", { cache: "no-store", credentials: "include" });
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (!res.ok || !data.authenticated) {
          setAuthError("Votre session a expiré. Reconnectez-vous pour utiliser la recherche.");
          setAuthReady(true);
          return;
        }
        if (data.accountType !== "subscriber") {
          setAuthError(
            "Vous êtes connecté en tant qu'administrateur. Ouvrez la recherche avec un compte abonné."
          );
          setAuthReady(true);
          return;
        }
        setAuthError(null);
        setAuthReady(true);
      } catch {
        if (!cancelled) {
          setAuthError("Impossible de vérifier votre session. Reconnectez-vous.");
          setAuthReady(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const activeEditionTypes = useMemo(
    () => editionTypes.filter((t) => t.active),
    [editionTypes]
  );

  const totalPages = Math.ceil(total / perPage);

  const performSearch = useCallback(
    async (searchPage = 1) => {
      if (!query || query.trim().length < 2) return;
      setLoading(true);
      setHasSearched(true);
      try {
        const params = new URLSearchParams({ q: query.trim(), page: String(searchPage) });
        if (typeFilter) params.set("type", typeFilter);
        if (dateFrom) params.set("dateFrom", dateFrom);
        if (dateTo) params.set("dateTo", dateTo);

        const res = await fetch(`/api/reader/search?${params.toString()}`, {
          cache: "no-store",
          credentials: "include",
        });
        const data: SearchResponse = await res.json().catch(() => ({}));
        if (res.status === 401) {
          const msg =
            data.error ||
            "Session expirée. Reconnectez-vous sur la page de connexion abonné.";
          setAuthError(msg);
          setResults([]);
          setTotal(0);
          toast.error(msg);
          return;
        }
        if (res.status === 403) {
          toast.error(data.error || "La recherche avancée est désactivée par l'administration.");
          return;
        }
        if (!res.ok) {
          throw new Error(data.error || "Erreur de recherche");
        }
        setResults(data.results ?? []);
        setTotal(data.total ?? 0);
        setPage(data.page ?? 1);
        setPerPage(data.perPage ?? 20);
        setAiEnhanced(data.aiEnhanced === true);
        if (data.aiWarning) {
          setAiNotice(data.aiWarning);
        } else if (data.ai && data.ai.code !== "ok") {
          setAiNotice(data.ai.message);
        } else {
          setAiNotice(null);
        }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Erreur lors de la recherche.");
        setResults([]);
        setTotal(0);
      } finally {
        setLoading(false);
      }
    },
    [query, typeFilter, dateFrom, dateTo]
  );

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    performSearch(1);
  }

  function handlePageChange(newPage: number) {
    setPage(newPage);
    performSearch(newPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function hasEditionAccess(editionDate: string): boolean {
    if (!currentSubscriberId) return false;
    return subscriptions
      .filter((s) => s.subscriberId === currentSubscriberId)
      .some((s) => {
        if (s.status === "suspendu" || s.status === "en_attente") return false;
        return isDateWithinSubscriptionPeriod(editionDate, s.startDate, s.endDate);
      });
  }

  function hasSingleEditionPurchase(editionId: string): boolean {
    return currentInvoices.some(
      (inv) =>
        inv.status === "Payée" && inv.subscriptionId === `single-edition:${editionId}`
    );
  }

  function hasPendingPurchase(editionId: string): boolean {
    return currentInvoices.some(
      (inv) =>
        inv.status === "En attente" && inv.subscriptionId === `single-edition:${editionId}`
    );
  }

  function canRead(result: SearchResult): boolean {
    return hasEditionAccess(result.editionDate) || hasSingleEditionPurchase(result.editionId);
  }

  async function handleRead(result: SearchResult) {
    if (!currentSubscriber || !currentSubscriberId) {
      toast.error("Session invalide.");
      return;
    }
    if (currentSubscriber.status === "suspendu") {
      toast.error("Votre compte est suspendu.");
      return;
    }
    if (!canRead(result)) {
      toast.error("Cette édition n'est pas incluse dans votre abonnement.");
      return;
    }
    setReadingEdition(result.editionId);
    router.push(`/espace-abonne/lecture/${result.editionId}?page=${result.pageNumber}`);
  }

  async function handlePurchase(result: SearchResult) {
    if (!currentSubscriberId) return;
    const existing = currentInvoices.find(
      (inv) => inv.status === "Payée" && inv.subscriptionId === `single-edition:${result.editionId}`
    );
    if (existing) {
      toast.info("Édition déjà achetée.");
      return;
    }

    router.push(`/espace-abonne/paiement/${result.editionId}`);
  }

  function clearFilters() {
    setTypeFilter("");
    setDateFrom("");
    setDateTo("");
  }

  const hasActiveFilters = Boolean(typeFilter || dateFrom || dateTo);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <div className="text-center">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
            Recherche avancée
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Explorez l'ensemble des éditions par mot-clé, rubrique, date ou numéro d'édition.
          </p>
        </motion.div>
      </div>

      {authReady && authError && (
        <div className="flex flex-col gap-3 rounded-xl border border-amber-300/80 bg-amber-50 px-4 py-3 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{authError}</span>
          </div>
          <Button
            type="button"
            size="sm"
            className="shrink-0 bg-amber-800 text-white hover:bg-amber-900"
            onClick={() => router.push("/connexion")}
          >
            Se reconnecter
          </Button>
        </div>
      )}

      {aiNotice && !authError && (
        <div className="flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-950">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
          <span>
            {aiNotice}
            <span className="mt-1 block text-xs text-sky-800/90">
              La recherche par mots-clés continue de fonctionner.
            </span>
          </span>
        </div>
      )}

      {/* Search bar */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
        <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-0">
          {/* Desktop: inline layout */}
          <div className="relative hidden sm:block">
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
            <Input
              ref={searchRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher dans toutes les éditions…"
              className="h-14 rounded-xl border-border/80 bg-white pl-12 pr-32 text-base shadow-sm focus-visible:ring-ct-green"
            />
            <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1.5">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowFilters(!showFilters)}
                className={`h-9 gap-1.5 text-xs ${hasActiveFilters ? "text-ct-green" : "text-muted-foreground"}`}
              >
                <Filter className="h-3.5 w-3.5" />
                Filtres
                {hasActiveFilters && (
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-ct-green text-[10px] text-white">
                    {[typeFilter, dateFrom, dateTo].filter(Boolean).length}
                  </span>
                )}
                <ChevronDown className={`h-3 w-3 transition-transform ${showFilters ? "rotate-180" : ""}`} />
              </Button>
              <Button
                type="submit"
                disabled={!!authError || loading || query.trim().length < 2}
                className="h-9 bg-ct-green px-4 text-xs font-semibold text-white hover:bg-ct-green-light"
              >
                {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Rechercher"}
              </Button>
            </div>
          </div>
          {/* Mobile: stacked layout */}
          <div className="sm:hidden">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Rechercher..."
                className="h-12 rounded-xl border-border/80 bg-white pl-10 pr-4 text-sm shadow-sm focus-visible:ring-ct-green"
              />
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowFilters(!showFilters)}
                className={`h-9 flex-1 gap-1.5 text-xs ${hasActiveFilters ? "border-ct-green text-ct-green" : ""}`}
              >
                <Filter className="h-3.5 w-3.5" />
                Filtres
                {hasActiveFilters && (
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-ct-green text-[10px] text-white">
                    {[typeFilter, dateFrom, dateTo].filter(Boolean).length}
                  </span>
                )}
              </Button>
              <Button
                type="submit"
                disabled={!!authError || loading || query.trim().length < 2}
                className="h-9 flex-1 bg-ct-green text-xs font-semibold text-white hover:bg-ct-green-light"
              >
                {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Rechercher"}
              </Button>
            </div>
          </div>
        </form>
      </motion.div>

      {/* Filters panel */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <Card className="border-border/60">
              <CardContent className="grid gap-4 p-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Type d'édition
                  </label>
                  <select
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value)}
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="">Tous les types</option>
                    {activeEditionTypes.map((t) => (
                      <option key={t.id} value={t.code}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Date début
                  </label>
                  <Input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="h-9"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Date fin
                  </label>
                  <Input
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className="h-9"
                  />
                </div>
                {hasActiveFilters && (
                  <div className="flex items-end sm:col-span-3">
                    <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-1.5 text-xs text-muted-foreground">
                      <X className="h-3 w-3" />
                      Réinitialiser les filtres
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Results count */}
      {hasSearched && !loading && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-sm text-muted-foreground">
          {total > 0
            ? `${total} résultat${total > 1 ? "s" : ""} trouvé${total > 1 ? "s" : ""} pour « ${query} »${aiEnhanced ? " · classement IA" : ""}`
            : `Aucun résultat pour « ${query} »`}
        </motion.div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-ct-green" />
        </div>
      )}

      {/* Results */}
      {!loading && results.length > 0 && (
        <div className="space-y-3">
          {results.map((result, idx) => {
            const accessible = canRead(result);
            const pending = hasPendingPurchase(result.editionId);

            return (
              <motion.div
                key={`${result.editionId}-${result.pageNumber}-${idx}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.03 }}
              >
                <Card className="overflow-hidden border-border/60 transition-all hover:shadow-md">
                  <CardContent className="p-0">
                    <div className="flex gap-0">
                      {/* Mini cover */}
                      <div className="hidden w-20 shrink-0 sm:block">
                        <div className="relative h-full min-h-[120px] bg-secondary">
                          <img
                            src={result.editionCover || ASSETS.ctCover1}
                            alt={result.editionTitle}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      </div>

                      {/* Content */}
                      <div className="flex flex-1 flex-col p-4">
                        {/* Title row */}
                        <div className="mb-2 flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            {result.title && (
                              <h3 className="mb-0.5 text-sm font-bold text-foreground line-clamp-1">
                                {highlightKeyword(result.title, query)}
                              </h3>
                            )}
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                              <span className="inline-flex items-center gap-1 rounded bg-ct-green/10 px-1.5 py-0.5 font-medium text-ct-green">
                                {result.editionTypeLabel}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {result.editionDate}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <FileText className="h-3 w-3" />
                                Page {result.pageNumber}
                              </span>
                              {result.section && (
                                <span className="inline-flex items-center gap-1 rounded bg-secondary px-1.5 py-0.5">
                                  <Layers className="h-3 w-3" />
                                  {result.section}
                                </span>
                              )}
                            </div>
                          </div>
                          {!accessible && (
                            <span className="shrink-0 rounded-md bg-amber-100 px-2 py-1 text-[10px] font-bold text-amber-700">
                              Hors abonnement
                            </span>
                          )}
                        </div>

                        {/* Excerpt */}
                        <p className="mb-3 text-sm leading-relaxed text-muted-foreground line-clamp-3">
                          {highlightKeyword(result.excerpt, query)}
                        </p>

                        {/* Actions */}
                        <div className="flex items-center gap-2">
                          {accessible ? (
                            <>
                              <Button
                                size="sm"
                                className="h-8 gap-1.5 bg-ct-green text-xs font-semibold text-white hover:bg-ct-green-light"
                                onClick={() => handleRead(result)}
                              >
                                <BookOpen className="h-3.5 w-3.5" />
                                Ouvrir à la page {result.pageNumber}
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-8 text-xs"
                                onClick={() => {
                                  setReadingEdition(result.editionId);
                                  router.push(`/espace-abonne/lecture/${result.editionId}`);
                                }}
                              >
                                Lire l'édition
                              </Button>
                            </>
                          ) : (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-8 gap-1.5 border-amber-300 text-xs text-amber-700 hover:bg-amber-50"
                                onClick={() => handlePurchase(result)}
                              >
                                <ShoppingCart className="h-3.5 w-3.5" />
                                Acheter cette édition
                              </Button>
                              <span className="text-[11px] text-muted-foreground">
                                Non inclus dans votre abonnement
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Empty state */}
      {!loading && hasSearched && results.length === 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="py-16 text-center">
          <Search className="mx-auto mb-4 h-12 w-12 text-muted-foreground/30" />
          <div className="mb-2 text-lg font-semibold text-foreground">Aucun résultat</div>
          <p className="text-sm text-muted-foreground">
            Essayez un autre mot-cle ou modifiez vos filtres de recherche.
          </p>
        </motion.div>
      )}

      {/* Initial state */}
      {!loading && !hasSearched && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="py-16 text-center">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-ct-green/10">
            <Search className="h-10 w-10 text-ct-green" />
          </div>
          <div className="mb-2 text-lg font-semibold text-foreground">
            Explorez vos éditions
          </div>
          <p className="mx-auto max-w-md text-sm text-muted-foreground">
            Saisissez un mot-clé pour rechercher dans toutes les éditions du journal.
            Retrouvez instantanément un article, un sujet ou une information archivée.
          </p>
        </motion.div>
      )}

      {/* Pagination */}
      {!loading && totalPages > 1 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center justify-center gap-2 pt-4">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => handlePageChange(page - 1)}
            className="h-8 w-8 p-0"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
            let pageNum: number;
            if (totalPages <= 7) {
              pageNum = i + 1;
            } else if (page <= 4) {
              pageNum = i + 1;
            } else if (page >= totalPages - 3) {
              pageNum = totalPages - 6 + i;
            } else {
              pageNum = page - 3 + i;
            }
            return (
              <Button
                key={pageNum}
                variant={pageNum === page ? "default" : "outline"}
                size="sm"
                onClick={() => handlePageChange(pageNum)}
                className={`h-8 w-8 p-0 text-xs ${pageNum === page ? "bg-ct-green text-white hover:bg-ct-green-light" : ""
                  }`}
              >
                {pageNum}
              </Button>
            );
          })}
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => handlePageChange(page + 1)}
            className="h-8 w-8 p-0"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </motion.div>
      )}
    </div>
  );
}
