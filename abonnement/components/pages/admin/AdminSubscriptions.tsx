"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Download,
  Eye,
  MoreVertical,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useApp } from "@/contexts/AppContext";
import {
  getLatestInvoiceForSubscription,
  getStatusColor,
  type SubscriptionStatus,
} from "@/lib/data";
import { downloadInvoicePDF } from "@/lib/invoice-pdf";

type OfferMode = "standard" | "custom";

type DecoratedSubscription = {
  id: string;
  subscriberId: string;
  subscriberName: string;
  subscriberEmail: string;
  subscriberCategory: string;
  subscriberCategoryLabel: string;
  offerId: string;
  offerName: string;
  offerMode: OfferMode;
  offerAudience: string;
  startDate: string;
  endDate: string;
  status: SubscriptionStatus;
  amount: string;
  paymentMethod: string;
};

const CATEGORY_LABELS: Record<string, string> = {
  personnel: "Personnel",
  institution: "Institution",
  entreprise: "Entreprise",
  organisation_internationale: "Organisation internationale",
};

function getCategoryLabel(category: string): string {
  return CATEGORY_LABELS[category] ?? category.replaceAll("_", " ");
}

function parseCustomSubscription(offerName: string) {
  const parts = (offerName ?? "").split("·").map((item) => item.trim());
  return { audience: parts[0] || "Découverte" };
}

export default function AdminSubscriptions() {
  const router = useRouter();
  const { subscriptions, subscribers, offers, invoices, settings } = useApp();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [offerFilter, setOfferFilter] = useState("all");
  const [offerModeFilter, setOfferModeFilter] = useState("all");
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const STATUS_OPTIONS: { value: string; label: string }[] = [
    { value: "all", label: "Tous statuts" },
    { value: "actif", label: "Actif" },
    { value: "expiré", label: "Expiré" },
    { value: "suspendu", label: "Suspendu" },
    { value: "en_attente", label: "En attente" },
  ];

  const STATUS_LABELS: Record<string, string> = {
    actif: "Actif",
    "expiré": "Expiré",
    suspendu: "Suspendu",
    en_attente: "En attente",
  };
  const formatStatusLabel = (s: string) => STATUS_LABELS[s] ?? s;

  const MODE_OPTIONS: { value: string; label: string }[] = [
    { value: "all", label: "Tous types" },
    { value: "standard", label: "Standard" },
    { value: "custom", label: "Personnalisé" },
  ];

  const subscriberCategories = useMemo(
    () => Array.from(new Set(subscribers.map((s) => s.category).filter(Boolean))).sort(),
    [subscribers]
  );

  const searchableSubscriptions = useMemo<DecoratedSubscription[]>(() => {
    return subscriptions.map((subscription) => {
      const subscriber = subscribers.find((entry) => entry.id === subscription.subscriberId);
      const standardOffer = offers.find((entry) => entry.id === subscription.offerId);
      const isCustom = subscription.offerId === "" || subscription.offerId === "0";
      const customData = isCustom ? parseCustomSubscription(subscription.offer) : null;

      return {
        id: subscription.id,
        subscriberId: subscription.subscriberId,
        subscriberName: subscription.subscriberName,
        subscriberEmail: subscriber?.email ?? "",
        subscriberCategory: subscriber?.category ?? "",
        subscriberCategoryLabel: subscriber ? getCategoryLabel(subscriber.category) : "",
        offerId: subscription.offerId,
        offerName: isCustom ? subscription.offer : standardOffer?.name ?? subscription.offer,
        offerMode: isCustom ? "custom" : "standard",
        offerAudience: customData?.audience ?? "Standard",
        startDate: subscription.startDate,
        endDate: subscription.endDate,
        status: subscription.status,
        amount: subscription.amount,
        paymentMethod: subscription.paymentMethod,
      };
    });
  }, [offers, subscribers, subscriptions]);

  const filtered = useMemo(
    () =>
      searchableSubscriptions.filter((subscription) => {
        const query = search.trim().toLowerCase();
        const matchesQuery =
          !query ||
          [
            subscription.subscriberName,
            subscription.subscriberCategoryLabel,
            subscription.paymentMethod,
            subscription.offerName,
            subscription.offerAudience,
            subscription.status,
          ]
            .join(" ")
            .toLowerCase()
            .includes(query);

        const matchesCategory =
          categoryFilter === "all" || subscription.subscriberCategory === categoryFilter;
        const matchesStatus = statusFilter === "all" || subscription.status === statusFilter;
        const matchesOffer = offerFilter === "all" || String(subscription.offerId) === offerFilter;
        const matchesMode = offerModeFilter === "all" || subscription.offerMode === offerModeFilter;

        return matchesQuery && matchesCategory && matchesStatus && matchesOffer && matchesMode;
      }),
    [categoryFilter, offerFilter, offerModeFilter, search, searchableSubscriptions, statusFilter]
  );

  function handleViewDetails(subscription: DecoratedSubscription) {
    toast.info(`${subscription.subscriberName} • ${subscription.amount}`);
  }

  function handleDownloadReceipt(subscription: DecoratedSubscription) {
    const linkedInvoice = getLatestInvoiceForSubscription(invoices, subscription.id);
    if (!linkedInvoice) {
      toast.error("Aucune facture n'est encore associée à cet abonnement.");
      return;
    }
    const linkedSubscriber = subscribers.find((s) => s.id === subscription.subscriberId) ?? null;
    const linkedOffer = offers.find((o) => String(o.id) === String(subscription.offerId)) ?? null;
    const fullSubscription = subscriptions.find((s) => s.id === subscription.id) ?? null;
    downloadInvoicePDF({
      invoice: linkedInvoice,
      subscriber: linkedSubscriber,
      subscription: fullSubscription,
      offer: linkedOffer,
      platform: {
        name: settings.platformName || "Cameroon Tribune",
        contactEmail: settings.contactEmail,
        phone: settings.phone,
        address: settings.address,
      },
    });
    toast.success(`La facture ${linkedInvoice.reference || linkedInvoice.id} a été téléchargée.`);
  }

  return (
    <div className="space-y-6">
      {/* ── Search bar with inline chips (kiosk-style) ── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="relative flex-1">
          <div className="flex items-center gap-1.5 flex-wrap rounded-lg border border-border bg-white px-3 py-2 min-h-[44px] shadow-sm">
            {statusFilter !== "all" && (
              <button
                onClick={() => setStatusFilter("all")}
                className="inline-flex items-center gap-1 rounded-full bg-ct-green/10 px-2.5 py-1 text-xs font-semibold text-ct-green hover:bg-ct-green/20 transition-colors"
              >
                {STATUS_OPTIONS.find((s) => s.value === statusFilter)?.label ?? statusFilter}
                <X className="h-3 w-3" />
              </button>
            )}
            {categoryFilter !== "all" && (
              <button
                onClick={() => setCategoryFilter("all")}
                className="inline-flex items-center gap-1 rounded-full bg-ct-gold/20 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-ct-gold/30 transition-colors"
              >
                {getCategoryLabel(categoryFilter)}
                <X className="h-3 w-3" />
              </button>
            )}
            {offerFilter !== "all" && (
              <button
                onClick={() => setOfferFilter("all")}
                className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2.5 py-1 text-xs font-semibold text-violet-700 hover:bg-violet-200 transition-colors"
              >
                {offers.find((o) => String(o.id) === offerFilter)?.name ?? offerFilter}
                <X className="h-3 w-3" />
              </button>
            )}
            {offerModeFilter !== "all" && (
              <button
                onClick={() => setOfferModeFilter("all")}
                className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2.5 py-1 text-xs font-semibold text-sky-700 hover:bg-sky-200 transition-colors"
              >
                {MODE_OPTIONS.find((m) => m.value === offerModeFilter)?.label ?? offerModeFilter}
                <X className="h-3 w-3" />
              </button>
            )}
            <div className="flex flex-1 items-center min-w-[120px]">
              <Search className="h-4 w-4 text-muted-foreground mr-2 shrink-0" />
              <input
                type="text"
                placeholder="Rechercher un abonnement…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                autoComplete="off"
                className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
            </div>
            <button
              onClick={() => setIsFilterOpen(!isFilterOpen)}
              className={`shrink-0 rounded-md p-1.5 transition-colors ${isFilterOpen ? "bg-ct-green/10 text-ct-green" : "text-muted-foreground hover:text-foreground"}`}
              aria-label="Filtres"
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>
          </div>

          {/* ── Dropdown filter panel ── */}
          {isFilterOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setIsFilterOpen(false)} />
              <div className="absolute left-0 right-0 top-full z-20 mt-1.5 rounded-lg border border-border bg-white p-4 shadow-lg">
                <p className="mb-2 text-xs font-semibold text-foreground">Statut</p>
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {STATUS_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      onClick={() => setStatusFilter(option.value)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${statusFilter === option.value ? "border-ct-green bg-ct-green/10 text-ct-green" : "border-border text-muted-foreground hover:border-ct-green/50"}`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>

                {subscriberCategories.length > 0 && (
                  <>
                    <p className="mb-2 text-xs font-semibold text-foreground">Catégorie</p>
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      <button
                        onClick={() => setCategoryFilter("all")}
                        className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${categoryFilter === "all" ? "border-ct-gold bg-ct-gold/20 text-amber-800" : "border-border text-muted-foreground hover:border-ct-gold/50"}`}
                      >
                        Toutes
                      </button>
                      {subscriberCategories.map((category) => (
                        <button
                          key={category}
                          onClick={() => setCategoryFilter(category)}
                          className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${categoryFilter === category ? "border-ct-gold bg-ct-gold/20 text-amber-800" : "border-border text-muted-foreground hover:border-ct-gold/50"}`}
                        >
                          {getCategoryLabel(category)}
                        </button>
                      ))}
                    </div>
                  </>
                )}

                {offers.length > 0 && (
                  <>
                    <p className="mb-2 text-xs font-semibold text-foreground">Offre standard</p>
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      <button
                        onClick={() => setOfferFilter("all")}
                        className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${offerFilter === "all" ? "border-violet-400 bg-violet-100 text-violet-700" : "border-border text-muted-foreground hover:border-violet-300"}`}
                      >
                        Toutes
                      </button>
                      {offers.map((offer) => (
                        <button
                          key={offer.id}
                          onClick={() => setOfferFilter(String(offer.id))}
                          className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${offerFilter === String(offer.id) ? "border-violet-400 bg-violet-100 text-violet-700" : "border-border text-muted-foreground hover:border-violet-300"}`}
                        >
                          {offer.name}
                        </button>
                      ))}
                    </div>
                  </>
                )}

                <p className="mb-2 text-xs font-semibold text-foreground">Type d&apos;accès</p>
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {MODE_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      onClick={() => setOfferModeFilter(option.value)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${offerModeFilter === option.value ? "border-sky-400 bg-sky-100 text-sky-700" : "border-border text-muted-foreground hover:border-sky-300"}`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
                  <button
                    onClick={() => {
                      setStatusFilter("all");
                      setCategoryFilter("all");
                      setOfferFilter("all");
                      setOfferModeFilter("all");
                    }}
                    className="text-xs font-medium text-muted-foreground hover:text-foreground"
                  >
                    Effacer les filtres
                  </button>
                  <button
                    onClick={() => setIsFilterOpen(false)}
                    className="rounded-md bg-ct-green px-4 py-2 text-sm font-semibold text-white hover:bg-ct-green-light transition-colors"
                  >
                    Appliquer
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="flex gap-2 sm:shrink-0">
          <Button
            className="gap-2 bg-ct-green font-semibold text-white shadow-sm hover:bg-ct-green-light"
            onClick={() => router.push("/admin/abonnements/nouveau")}
          >
            <Plus className="h-4 w-4" />
            Nouvel abonnement
          </Button>
        </div>
      </div>

      {/* ── Table ── */}
      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="overflow-hidden border-border/60 shadow-sm">
          <CardContent className="p-0">
            {/* ── Mobile / tablet: card list ── */}
            <div className="md:hidden">
              {filtered.length === 0 ? (
                <div className="px-5 py-12 text-center text-sm text-muted-foreground">
                  Aucun abonnement ne correspond à vos critères.
                </div>
              ) : (
                <ul className="divide-y divide-border">
                  {filtered.map((subscription) => (
                    <li key={subscription.id} className="space-y-2 px-4 py-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-semibold text-foreground">
                            {subscription.subscriberName}
                          </div>
                          <div className="flex items-center gap-1.5 min-w-0">
                            <div className="truncate text-xs text-muted-foreground">{subscription.subscriberEmail || subscription.subscriberCategoryLabel}</div>
                            {subscription.subscriberEmail && subscription.subscriberCategoryLabel && (
                              <span className="shrink-0 inline-flex items-center rounded-full border border-border/60 bg-secondary/60 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                                {subscription.subscriberCategoryLabel}
                              </span>
                            )}
                          </div>
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 shrink-0 p-0 text-muted-foreground"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-56">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => handleViewDetails(subscription)}>
                              <Eye className="mr-2 h-4 w-4" />
                              Voir les détails
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => router.push(`/admin/abonnements/${subscription.id}/modifier`)}
                            >
                              <Pencil className="mr-2 h-4 w-4" />
                              Modifier
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => handleDownloadReceipt(subscription)}>
                              <Download className="mr-2 h-4 w-4" />
                              Télécharger le reçu
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                router.push(`/admin/abonnements/nouveau?renew=${subscription.id}`)
                              }
                            >
                              <RefreshCw className="mr-2 h-4 w-4" />
                              Renouveler
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center rounded-full border border-border bg-secondary/40 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          {subscription.offerMode === "custom" ? "Personnalisé" : "Standard"}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${getStatusColor(subscription.status)}`}
                        >
                          {formatStatusLabel(subscription.status)}
                        </span>
                      </div>
                      <div className="text-xs font-medium text-foreground">{subscription.offerName}</div>
                      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
                        <div>
                          <div className="text-muted-foreground">Début</div>
                          <div className="font-medium text-foreground">{subscription.startDate}</div>
                        </div>
                        <div>
                          <div className="text-muted-foreground">Fin</div>
                          <div className="font-medium text-foreground">{subscription.endDate}</div>
                        </div>
                        <div>
                          <div className="text-muted-foreground">Montant</div>
                          <div className="font-semibold text-foreground">{subscription.amount}</div>
                        </div>
                        <div>
                          <div className="text-muted-foreground">Paiement</div>
                          <div className="font-medium text-foreground truncate">{subscription.paymentMethod}</div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* ── Desktop: full table ── */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-secondary/40">
                    <th className="px-5 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Abonné</th>
                    <th className="px-5 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Type d&apos;accès</th>
                    <th className="px-5 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Début</th>
                    <th className="px-5 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Fin</th>
                    <th className="px-5 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Montant</th>
                    <th className="px-5 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Paiement</th>
                    <th className="px-5 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Statut</th>
                    <th className="px-5 py-3.5 text-right text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={8} className="px-5 py-12 text-center text-sm text-muted-foreground">
                        Aucun abonnement ne correspond à vos critères.
                      </td>
                    </tr>
                  )}
                  {filtered.map((subscription) => (
                    <tr key={subscription.id} className="group transition-colors hover:bg-secondary/40">
                      <td className="px-5 py-4">
                        <div className="font-semibold text-foreground">{subscription.subscriberName}</div>
                        <div className="mt-0.5 flex items-center gap-1.5">
                          <div className="truncate text-xs text-muted-foreground">{subscription.subscriberEmail || subscription.subscriberCategoryLabel}</div>
                          {subscription.subscriberEmail && subscription.subscriberCategoryLabel && (
                            <span className="shrink-0 inline-flex items-center rounded-full border border-border/60 bg-secondary/60 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                              {subscription.subscriberCategoryLabel}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="font-medium text-foreground">{subscription.offerName}</div>
                        <div className="mt-1 inline-flex rounded-full border border-border bg-secondary/40 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          {subscription.offerMode === "custom" ? "Personnalisé" : "Standard"}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-muted-foreground">{subscription.startDate}</td>
                      <td className="px-5 py-4 text-muted-foreground">{subscription.endDate}</td>
                      <td className="px-5 py-4 font-semibold text-foreground">{subscription.amount}</td>
                      <td className="px-5 py-4 text-muted-foreground">{subscription.paymentMethod}</td>
                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${getStatusColor(subscription.status)}`}
                        >
                          {formatStatusLabel(subscription.status)}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-56">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => handleViewDetails(subscription)}>
                              <Eye className="mr-2 h-4 w-4" />
                              Voir les détails
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => router.push(`/admin/abonnements/${subscription.id}/modifier`)}
                            >
                              <Pencil className="mr-2 h-4 w-4" />
                              Modifier
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => handleDownloadReceipt(subscription)}>
                              <Download className="mr-2 h-4 w-4" />
                              Télécharger le reçu
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                router.push(`/admin/abonnements/nouveau?renew=${subscription.id}`)
                              }
                            >
                              <RefreshCw className="mr-2 h-4 w-4" />
                              Renouveler
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
