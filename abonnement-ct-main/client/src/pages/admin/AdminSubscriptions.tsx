import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ChevronDown, Eye, Filter, Pencil, RefreshCw, Search, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useApp } from "@/contexts/AppContext";
import {
  addMonthsToDate,
  formatCurrency,
  formatDateTime,
  formatFrDate,
  getLatestSubscription,
  getNextInvoiceId,
  getNextNumericId,
  getStatusColor,
  parseFrDate,
  prependActivityLog,
  syncSubscriberWithSubscription,
  type SubscriptionStatus,
} from "@/lib/data";

type OfferMode = "standard" | "custom";
type CustomDurationUnit = "jours" | "semaines" | "mois";

type SubscriptionForm = {
  id: number;
  subscriberCategory: string;
  subscriberId: number;
  offerMode: OfferMode;
  offerId: number;
  startDate: string;
  status: SubscriptionStatus;
  paymentMethod: string;
  customAudience: string;
  customDurationValue: number;
  customDurationUnit: CustomDurationUnit;
  customAmount: number;
};

type DecoratedSubscription = {
  id: number;
  subscriberId: number;
  subscriberName: string;
  subscriberCategory: string;
  subscriberCategoryLabel: string;
  offerId: number;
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

const EMPTY_FORM: SubscriptionForm = {
  id: 0,
  subscriberCategory: "all",
  subscriberId: 0,
  offerMode: "standard",
  offerId: 2,
  startDate: "",
  status: "actif",
  paymentMethod: "Virement",
  customAudience: "Découverte",
  customDurationValue: 15,
  customDurationUnit: "jours",
  customAmount: 0,
};

function getCategoryLabel(category: string): string {
  return CATEGORY_LABELS[category] ?? category.replaceAll("_", " ");
}

function addFlexibleDuration(startDate: string, value: number, unit: CustomDurationUnit): string {
  if (unit === "mois") {
    return addMonthsToDate(startDate, value);
  }

  const nextDate = parseFrDate(startDate);
  const daysToAdd = unit === "semaines" ? value * 7 : value;
  nextDate.setDate(nextDate.getDate() + daysToAdd);
  return formatFrDate(nextDate);
}

function getCustomDurationLabel(value: number, unit: CustomDurationUnit): string {
  if (value <= 1) {
    if (unit === "jours") {
      return "1 jour";
    }
    if (unit === "semaines") {
      return "1 semaine";
    }
    return "1 mois";
  }

  return `${value} ${unit}`;
}

function buildCustomOfferName(audience: string, value: number, unit: CustomDurationUnit): string {
  return `${audience} · ${getCustomDurationLabel(value, unit)}`;
}

function parseCustomSubscription(offerName: string, amount: string) {
  const parts = offerName.split("·").map((item) => item.trim());
  const audience = parts[0] || "Découverte";
  const durationPart = parts[1] || "15 jours";
  const match = durationPart.match(/(\d+)\s+(jour|jours|semaine|semaines|mois)/i);
  const value = match ? Number(match[1]) : 15;
  const unitToken = match?.[2]?.toLowerCase();
  const unit: CustomDurationUnit =
    unitToken === "semaine" || unitToken === "semaines"
      ? "semaines"
      : unitToken === "mois"
        ? "mois"
        : "jours";

  return {
    audience,
    value,
    unit,
    amount: Number(amount.replace(/[^\d]/g, "")) || 0,
  };
}

export default function AdminSubscriptions() {
  const { subscriptions, subscribers, offers, currentAdmin, setData } = useApp();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [offerFilter, setOfferFilter] = useState("all");
  const [offerModeFilter, setOfferModeFilter] = useState("all");
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [form, setForm] = useState<SubscriptionForm>(EMPTY_FORM);
  const [showForm, setShowForm] = useState(false);

  const subscriberCategories = useMemo(
    () => Array.from(new Set(subscribers.map((subscriber) => subscriber.category))).sort(),
    [subscribers]
  );

  const filteredSubscribersForForm = useMemo(
    () =>
      subscribers.filter((subscriber) =>
        form.subscriberCategory === "all" ? true : subscriber.category === form.subscriberCategory
      ),
    [form.subscriberCategory, subscribers]
  );

  const searchableSubscriptions = useMemo<DecoratedSubscription[]>(() => {
    return subscriptions.map((subscription) => {
      const subscriber = subscribers.find((entry) => entry.id === subscription.subscriberId);
      const standardOffer = offers.find((entry) => entry.id === subscription.offerId);
      const isCustom = subscription.offerId === 0;
      const customData = isCustom
        ? parseCustomSubscription(subscription.offer, subscription.amount)
        : null;

      return {
        id: subscription.id,
        subscriberId: subscription.subscriberId,
        subscriberName: subscription.subscriberName,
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

  function resetForm() {
    setForm({ ...EMPTY_FORM, startDate: formatFrDate(new Date()) });
  }

  function openCreateForm() {
    resetForm();
    setShowForm((value) => !value);
  }

  function closeForm() {
    resetForm();
    setShowForm(false);
  }

  function saveSubscription() {
    const subscriber = subscribers.find((entry) => entry.id === form.subscriberId);
    const standardOffer = offers.find((entry) => entry.id === form.offerId);

    if (!subscriber || !form.startDate.trim()) {
      toast.error("Merci de choisir un abonne et une date de debut.");
      return;
    }

    const isCustom = form.offerMode === "custom";
    if (!isCustom && !standardOffer) {
      toast.error("Merci de choisir une offre valide.");
      return;
    }

    if (isCustom && form.customDurationValue < 1) {
      toast.error("La periode personnalisee doit etre superieure a zero.");
      return;
    }

    const resolvedStandardOffer = standardOffer!;

    const endDate = isCustom
      ? addFlexibleDuration(form.startDate, form.customDurationValue, form.customDurationUnit)
      : addMonthsToDate(form.startDate, resolvedStandardOffer.durationMonths);

    const offerId = isCustom ? 0 : resolvedStandardOffer.id;
    const offerName = isCustom
      ? buildCustomOfferName(form.customAudience, form.customDurationValue, form.customDurationUnit)
      : resolvedStandardOffer.name;
    const offerDurationLabel = isCustom
      ? getCustomDurationLabel(form.customDurationValue, form.customDurationUnit)
      : resolvedStandardOffer.duration;
    const amount = isCustom ? formatCurrency(form.customAmount) : resolvedStandardOffer.price;

    setData((previous) => {
      const nextSubscription = {
        id: form.id || getNextNumericId(previous.subscriptions),
        subscriberId: subscriber.id,
        subscriberName: subscriber.name,
        offerId,
        offer: offerName,
        startDate: form.startDate,
        endDate,
        status: form.status,
        amount,
        paymentMethod: form.paymentMethod,
      };

      const nextSubscriptions = form.id
        ? previous.subscriptions.map((subscription) =>
          subscription.id === form.id ? nextSubscription : subscription
        )
        : [nextSubscription, ...previous.subscriptions];

      const latest = getLatestSubscription(nextSubscriptions, subscriber.id);

      return {
        ...previous,
        subscriptions: nextSubscriptions,
        subscribers: previous.subscribers.map((entry) =>
          entry.id === subscriber.id ? syncSubscriberWithSubscription(entry, latest) : entry
        ),
        invoices: form.id
          ? previous.invoices
          : [
            {
              id: getNextInvoiceId(previous.invoices),
              subscriberId: subscriber.id,
              subscriptionId: nextSubscription.id,
              date: form.startDate,
              period: `${form.startDate} - ${endDate}`,
              amount,
              status: form.status === "en_attente" ? "En attente" : "Payée",
            },
            ...previous.invoices,
          ],
        activityLogs: prependActivityLog(previous.activityLogs, {
          actor: `Admin (${currentAdmin?.role || "Support"})`,
          action: form.id ? "Mise a jour abonnement" : "Creation abonnement",
          target: `${subscriber.name} - ${offerName} (${offerDurationLabel})`,
          date: formatDateTime(new Date()),
          ip: "154.72.168.15",
        }),
      };
    });

    closeForm();
    toast.success(form.id ? "Abonnement mis a jour." : "Abonnement cree.");
  }

  function renewSubscription(subscriptionId: number) {
    const subscription = subscriptions.find((entry) => entry.id === subscriptionId);
    if (!subscription) {
      return;
    }

    const isCustom = subscription.offerId === 0;
    const customData = isCustom
      ? parseCustomSubscription(subscription.offer, subscription.amount)
      : null;

    setForm({
      id: 0,
      subscriberCategory:
        subscribers.find((entry) => entry.id === subscription.subscriberId)?.category ?? "all",
      subscriberId: subscription.subscriberId,
      offerMode: isCustom ? "custom" : "standard",
      offerId: isCustom ? EMPTY_FORM.offerId : subscription.offerId,
      startDate: formatFrDate(new Date()),
      status: "actif",
      paymentMethod: subscription.paymentMethod,
      customAudience: customData?.audience ?? "Découverte",
      customDurationValue: customData?.value ?? 15,
      customDurationUnit: customData?.unit ?? "jours",
      customAmount: customData?.amount ?? 0,
    });
    setShowForm(true);
    toast.info("Le formulaire de renouvellement est pre-rempli.");
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3">
        <div className="relative max-w-xl flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher par abonne, categorie, offre, statut, type d'acces ou paiement..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="h-10 bg-white pl-10"
          />
        </div>

        <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
          <Collapsible open={showAdvancedFilters} onOpenChange={setShowAdvancedFilters} className="xl:flex-1">
            <div className="space-y-3">
              <CollapsibleTrigger asChild>
                <Button variant="outline" className="w-full justify-between bg-white xl:w-auto">
                  <span className="flex items-center gap-2">
                    <Filter className="h-4 w-4" />
                    Filtres avances
                  </span>
                  <ChevronDown className={`h-4 w-4 transition-transform ${showAdvancedFilters ? "rotate-180" : ""}`} />
                </Button>
              </CollapsibleTrigger>

              <CollapsibleContent>
                <div className="grid grid-cols-1 gap-3 rounded-2xl border border-border/60 bg-card p-4 sm:grid-cols-2 xl:grid-cols-4">
                  <div className="space-y-1.5">
                    <Label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Categorie</Label>
                    <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                      <SelectTrigger className="h-10 w-full bg-white">
                        <SelectValue placeholder="Toutes les categories" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Toutes les categories</SelectItem>
                        {subscriberCategories.map((category) => (
                          <SelectItem key={category} value={category}>
                            {getCategoryLabel(category)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Statut</Label>
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                      <SelectTrigger className="h-10 w-full bg-white">
                        <SelectValue placeholder="Tous les statuts" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tous les statuts</SelectItem>
                        <SelectItem value="actif">Actif</SelectItem>
                        <SelectItem value="expiré">Expire</SelectItem>
                        <SelectItem value="suspendu">Suspendu</SelectItem>
                        <SelectItem value="en_attente">En attente</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Offre standard</Label>
                    <Select value={offerFilter} onValueChange={setOfferFilter}>
                      <SelectTrigger className="h-10 w-full bg-white">
                        <SelectValue placeholder="Toutes les offres" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Toutes les offres</SelectItem>
                        {offers.map((offer) => (
                          <SelectItem key={offer.id} value={String(offer.id)}>
                            {offer.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Type d'acces</Label>
                    <Select value={offerModeFilter} onValueChange={setOfferModeFilter}>
                      <SelectTrigger className="h-10 w-full bg-white">
                        <SelectValue placeholder="Tous les types" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tous les types</SelectItem>
                        <SelectItem value="standard">Standard</SelectItem>
                        <SelectItem value="custom">Personnalise / test</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CollapsibleContent>
            </div>
          </Collapsible>

          <Button className="bg-ct-green font-semibold text-white hover:bg-ct-green-light" onClick={openCreateForm}>
            Nouvel abonnement
          </Button>
        </div>
      </div>

      {showForm && (
        <Card className="border-border/60">
          <CardContent className="space-y-5 p-5">
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.4fr_0.8fr]">
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <Label>Categorie d'abonne</Label>
                    <Select
                      value={form.subscriberCategory}
                      onValueChange={(value) =>
                        setForm((current) => {
                          const nextSubscriberId =
                            value === "all"
                              ? current.subscriberId
                              : subscribers.some(
                                (subscriber) =>
                                  subscriber.id === current.subscriberId && subscriber.category === value
                              )
                                ? current.subscriberId
                                : 0;

                          return {
                            ...current,
                            subscriberCategory: value,
                            subscriberId: nextSubscriberId,
                          };
                        })
                      }
                    >
                      <SelectTrigger className="mt-1.5 h-11 w-full bg-white">
                        <SelectValue placeholder="Toutes les categories" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Toutes les categories</SelectItem>
                        {subscriberCategories.map((category) => (
                          <SelectItem key={category} value={category}>
                            {getCategoryLabel(category)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Abonne</Label>
                    <Select
                      value={form.subscriberId ? String(form.subscriberId) : "placeholder"}
                      onValueChange={(value) =>
                        value !== "placeholder" &&
                        setForm((current) => ({ ...current, subscriberId: Number(value) }))
                      }
                    >
                      <SelectTrigger className="mt-1.5 h-11 w-full bg-white">
                        <SelectValue placeholder="Selectionner un abonne" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="placeholder" disabled>
                          Selectionner un abonne
                        </SelectItem>
                        {filteredSubscribersForForm.map((subscriber) => (
                          <SelectItem key={subscriber.id} value={String(subscriber.id)}>
                            {subscriber.name} · {getCategoryLabel(subscriber.category)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="rounded-2xl border border-border bg-secondary/10 p-4">
                  <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Sparkles className="h-4 w-4 text-ct-gold" />
                    Type d'abonnement
                  </div>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setForm((current) => ({ ...current, offerMode: "standard" }))}
                      className={`rounded-xl border p-4 text-left transition ${form.offerMode === "standard"
                        ? "border-ct-green bg-ct-green/[0.04] ring-2 ring-ct-green/10"
                        : "border-border bg-white"
                        }`}
                    >
                      <div className="font-semibold text-foreground">Offre standard</div>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Parcours simple avec les formules 6 mois ou 12 mois.
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm((current) => ({ ...current, offerMode: "custom" }))}
                      className={`rounded-xl border p-4 text-left transition ${form.offerMode === "custom"
                        ? "border-ct-green bg-ct-green/[0.04] ring-2 ring-ct-green/10"
                        : "border-border bg-white"
                        }`}
                    >
                      <div className="font-semibold text-foreground">Acces personnalise</div>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Ideal pour un test, une decouverte ou une periode libre definie par l'equipe.
                      </p>
                    </button>
                  </div>
                </div>

                {form.offerMode === "standard" ? (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <Label>Offre</Label>
                      <Select
                        value={String(form.offerId)}
                        onValueChange={(value) =>
                          setForm((current) => ({ ...current, offerId: Number(value) }))
                        }
                      >
                        <SelectTrigger className="mt-1.5 h-11 w-full bg-white">
                          <SelectValue placeholder="Choisir une offre" />
                        </SelectTrigger>
                        <SelectContent>
                          {offers.map((offer) => (
                            <SelectItem key={offer.id} value={String(offer.id)}>
                              {offer.name} · {offer.price}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="rounded-xl border border-border bg-white p-4 text-sm text-muted-foreground">
                      <div className="font-semibold text-foreground">Offre selectionnee</div>
                      <p className="mt-1">
                        {offers.find((offer) => offer.id === form.offerId)?.description ??
                          "Selectionnez une formule standard."}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <div>
                      <Label>Contexte</Label>
                      <Select
                        value={form.customAudience}
                        onValueChange={(value) =>
                          setForm((current) => ({ ...current, customAudience: value }))
                        }
                      >
                        <SelectTrigger className="mt-1.5 h-11 w-full bg-white">
                          <SelectValue placeholder="Choisir un contexte" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Découverte">Decouverte</SelectItem>
                          <SelectItem value="Test">Test</SelectItem>
                          <SelectItem value="Invitation">Invitation</SelectItem>
                          <SelectItem value="Acces temporaire">Acces temporaire</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Duree</Label>
                      <Input
                        type="number"
                        min={1}
                        value={String(form.customDurationValue)}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            customDurationValue: Number(event.target.value) || 1,
                          }))
                        }
                        className="mt-1.5 h-11 bg-white"
                      />
                    </div>
                    <div>
                      <Label>Unite</Label>
                      <Select
                        value={form.customDurationUnit}
                        onValueChange={(value) =>
                          setForm((current) => ({
                            ...current,
                            customDurationUnit: value as CustomDurationUnit,
                          }))
                        }
                      >
                        <SelectTrigger className="mt-1.5 h-11 w-full bg-white">
                          <SelectValue placeholder="Choisir l'unite" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="jours">Jours</SelectItem>
                          <SelectItem value="semaines">Semaines</SelectItem>
                          <SelectItem value="mois">Mois</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Montant</Label>
                      <Input
                        type="number"
                        min={0}
                        step={500}
                        value={String(form.customAmount)}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            customAmount: Number(event.target.value) || 0,
                          }))
                        }
                        className="mt-1.5 h-11 bg-white"
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <Label>Date de debut</Label>
                    <Input
                      value={form.startDate}
                      onChange={(event) =>
                        setForm((current) => ({ ...current, startDate: event.target.value }))
                      }
                      className="mt-1.5 h-11 bg-white"
                    />
                  </div>
                  <div>
                    <Label>Statut</Label>
                    <Select
                      value={form.status}
                      onValueChange={(value) =>
                        setForm((current) => ({ ...current, status: value as SubscriptionStatus }))
                      }
                    >
                      <SelectTrigger className="mt-1.5 h-11 w-full bg-white">
                        <SelectValue placeholder="Choisir un statut" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="actif">Actif</SelectItem>
                        <SelectItem value="expiré">Expire</SelectItem>
                        <SelectItem value="suspendu">Suspendu</SelectItem>
                        <SelectItem value="en_attente">En attente</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Paiement</Label>
                    <Input
                      value={form.paymentMethod}
                      onChange={(event) =>
                        setForm((current) => ({ ...current, paymentMethod: event.target.value }))
                      }
                      className="mt-1.5 h-11 bg-white"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4 rounded-2xl border border-border bg-secondary/10 p-4">
                <div>
                  <div className="text-sm font-semibold text-foreground">Apercu de l'acces</div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Le formulaire prend en charge les formules standards et les abonnements personnalises pour test,
                    decouverte ou acces temporaire.
                  </p>
                </div>

                <div className="rounded-xl border border-border bg-white p-4 text-sm">
                  <div className="text-xs uppercase tracking-[0.12em] text-muted-foreground">Type</div>
                  <div className="mt-1 font-semibold text-foreground">
                    {form.offerMode === "custom" ? "Acces personnalise" : "Offre standard"}
                  </div>
                  <div className="mt-3 text-xs uppercase tracking-[0.12em] text-muted-foreground">Resume</div>
                  <div className="mt-1 font-semibold text-foreground">
                    {form.offerMode === "custom"
                      ? buildCustomOfferName(
                        form.customAudience,
                        form.customDurationValue,
                        form.customDurationUnit
                      )
                      : offers.find((offer) => offer.id === form.offerId)?.name ?? "Aucune offre"}
                  </div>
                  <div className="mt-3 text-xs uppercase tracking-[0.12em] text-muted-foreground">Montant</div>
                  <div className="mt-1 font-semibold text-foreground">
                    {form.offerMode === "custom"
                      ? formatCurrency(form.customAmount)
                      : offers.find((offer) => offer.id === form.offerId)?.price ?? "0 FCFA"}
                  </div>
                  <div className="mt-3 text-xs uppercase tracking-[0.12em] text-muted-foreground">Fin previsionnelle</div>
                  <div className="mt-1 font-semibold text-foreground">
                    {form.startDate
                      ? form.offerMode === "custom"
                        ? addFlexibleDuration(
                          form.startDate,
                          form.customDurationValue,
                          form.customDurationUnit
                        )
                        : addMonthsToDate(
                          form.startDate,
                          offers.find((offer) => offer.id === form.offerId)?.durationMonths ?? 0
                        )
                      : "Renseignez la date de debut"}
                  </div>
                </div>

                <div className="rounded-xl border border-dashed border-ct-green/25 bg-ct-green/[0.03] p-4 text-sm text-muted-foreground">
                  Utilisez l'acces personnalise pour offrir une periode d'essai, faire decouvrir l'abonnement ou ouvrir
                  temporairement le kiosque a un prospect.
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <Button className="bg-ct-green font-semibold text-white hover:bg-ct-green-light" onClick={saveSubscription}>
                Enregistrer
              </Button>
              <Button variant="outline" onClick={closeForm}>
                Annuler
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="overflow-hidden border-border/60">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-secondary/50">
                    <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Abonne</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Type d'acces</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Debut</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Fin</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Montant</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Paiement</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Statut</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((subscription) => (
                    <tr key={subscription.id} className="transition-colors hover:bg-secondary/30">
                      <td className="px-5 py-3">
                        <div className="font-semibold text-foreground">{subscription.subscriberName}</div>
                        <div className="text-xs text-muted-foreground">{subscription.subscriberCategoryLabel}</div>
                      </td>
                      <td className="px-5 py-3">
                        <div className="font-medium text-foreground">{subscription.offerName}</div>
                        <div className="mt-1 inline-flex rounded-full border border-border px-2 py-1 text-[11px] font-semibold text-muted-foreground">
                          {subscription.offerMode === "custom" ? "Personnalise" : "Standard"}
                        </div>
                      </td>
                      <td className="px-5 py-3 text-muted-foreground">{subscription.startDate}</td>
                      <td className="px-5 py-3 text-muted-foreground">{subscription.endDate}</td>
                      <td className="px-5 py-3 font-semibold text-foreground">{subscription.amount}</td>
                      <td className="px-5 py-3 text-muted-foreground">{subscription.paymentMethod}</td>
                      <td className="px-5 py-3">
                        <span className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${getStatusColor(subscription.status)}`}>
                          {subscription.status}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-muted-foreground hover:text-ct-green"
                            onClick={() => toast.info(`${subscription.subscriberName} • ${subscription.amount}`)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-muted-foreground hover:text-blue-600"
                            onClick={() => {
                              const customData =
                                subscription.offerMode === "custom"
                                  ? parseCustomSubscription(subscription.offerName, subscription.amount)
                                  : null;

                              setForm({
                                id: subscription.id,
                                subscriberCategory:
                                  subscribers.find((entry) => entry.id === subscription.subscriberId)?.category ?? "all",
                                subscriberId: subscription.subscriberId,
                                offerMode: subscription.offerMode,
                                offerId: subscription.offerMode === "custom" ? EMPTY_FORM.offerId : subscription.offerId,
                                startDate: subscription.startDate,
                                status: subscription.status,
                                paymentMethod: subscription.paymentMethod,
                                customAudience: customData?.audience ?? "Découverte",
                                customDurationValue: customData?.value ?? 15,
                                customDurationUnit: customData?.unit ?? "jours",
                                customAmount: customData?.amount ?? 0,
                              });
                              setShowForm(true);
                            }}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-muted-foreground hover:text-emerald-600"
                            onClick={() => renewSubscription(subscription.id)}
                          >
                            <RefreshCw className="h-4 w-4" />
                          </Button>
                        </div>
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
