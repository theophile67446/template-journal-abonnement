"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Layers,
  Loader2,
  Settings2,
  ShieldAlert,
  Sparkles,
  Timer,
  User,
  Users,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { getCachedClientIp } from "@/lib/client-ip";
import { uploadFile } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import { cn } from "@/lib/utils";
import {
  addMonthsToDate,
  formatCurrency,
  formatDateTime,
  formatFrDate,
  getLatestInvoiceForSubscription,
  getLatestSubscription,
  getNextInvoiceId,
  getStatusColor,
  parseFrDate,
  resolveSubscriptionStatus,
  syncSubscriberWithSubscription,
  type InvoicePaymentStatus,
} from "@/lib/data";
import {
  describeRenewalStrategy,
  resolveRenewalStrategy,
} from "@/lib/renewal-strategy";
import {
  canCancelSubscription,
  cancelSubscriptionForAdmin,
  getSubscriptionCancelBlockMessage,
  SUBSCRIPTION_CANCEL_GRACE_HOURS,
} from "@/lib/subscription-cancel";

type OfferMode = "standard" | "custom";
type CustomDurationUnit = "jours" | "semaines" | "mois";

type SubscriptionForm = {
  id: string;
  subscriberCategory: string;
  subscriberId: string;
  offerMode: OfferMode;
  offerId: string;
  startDate: string;
  paymentMethod: string;
  paymentStatus: InvoicePaymentStatus;
  customAudience: string;
  customDurationValue: number;
  customDurationUnit: CustomDurationUnit;
  customAmount: number;
};

const CATEGORY_LABELS: Record<string, string> = {
  personnel: "Personnel",
  institution: "Institution",
  entreprise: "Entreprise",
  organisation_internationale: "Organisation internationale",
};

const EMPTY_FORM: SubscriptionForm = {
  id: "",
  subscriberCategory: "all",
  subscriberId: "",
  offerMode: "standard",
  offerId: "",
  startDate: "",
  paymentMethod: "Virement",
  paymentStatus: "Payée",
  customAudience: "Découverte",
  customDurationValue: 15,
  customDurationUnit: "jours",
  customAmount: 0,
};

function getCategoryLabel(category: string): string {
  return CATEGORY_LABELS[category] ?? category.replaceAll("_", " ");
}

function addFlexibleDuration(startDate: string, value: number, unit: CustomDurationUnit): string {
  if (unit === "mois") return addMonthsToDate(startDate, value);
  const nextDate = parseFrDate(startDate);
  const daysToAdd = unit === "semaines" ? value * 7 : value;
  nextDate.setDate(nextDate.getDate() + daysToAdd);
  return formatFrDate(nextDate);
}

function getCustomDurationLabel(value: number, unit: CustomDurationUnit): string {
  if (value <= 1) return unit === "jours" ? "1 jour" : unit === "semaines" ? "1 semaine" : "1 mois";
  return `${value} ${unit}`;
}

function buildCustomOfferName(audience: string, value: number, unit: CustomDurationUnit): string {
  return `${audience} · ${getCustomDurationLabel(value, unit)}`;
}

function parseCustomSubscription(offerName: string, amount: string) {
  const parts = (offerName ?? "").split("·").map((item) => item.trim());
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
  const amountLabel = typeof amount === "string" ? amount : "";
  return {
    audience,
    value,
    unit,
    amount: Number(amountLabel.replace(/[^\d]/g, "")) || 0,
  };
}

interface AdminSubscriptionFormProps {
  subscriptionId?: string;
}

export default function AdminSubscriptionForm({ subscriptionId }: AdminSubscriptionFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const renewFromId = searchParams.get("renew");
  const subscriberFromId = searchParams.get("subscriber");
  const {
    subscriptions,
    subscribers,
    offers,
    invoices,
    renewalIntents,
    paymentTransactions,
    currentAdmin,
    persistEntity,
    refreshData,
  } = useApp();

  const subscriberCategories = useMemo(
    () => Array.from(new Set(subscribers.map((s) => s.category).filter(Boolean))).sort(),
    [subscribers]
  );

  const [form, setForm] = useState<SubscriptionForm>(() => ({
    ...EMPTY_FORM,
    startDate: formatFrDate(new Date()),
  }));
  const [saving, setSaving] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [forceImmediate, setForceImmediate] = useState(false);
  const [paymentProofFile, setPaymentProofFile] = useState<File | null>(null);
  const [existingPaymentProof, setExistingPaymentProof] = useState<{
    url?: string;
    name?: string;
  } | null>(null);

  const isEditing = Boolean(subscriptionId);
  const editingSubscription = useMemo(
    () => (subscriptionId ? subscriptions.find((entry) => entry.id === subscriptionId) ?? null : null),
    [subscriptionId, subscriptions]
  );
  const selectableOffers = useMemo(() => {
    const active = offers.filter((offer) => offer.active !== false);
    const selectedInactive = offers.find(
      (offer) => offer.id === form.offerId && !active.some((entry) => entry.id === offer.id)
    );
    return selectedInactive ? [...active, selectedInactive] : active;
  }, [form.offerId, offers]);

  // Hydrate from existing subscription (edit) or from renew param
  useEffect(() => {
    const sourceId = subscriptionId || renewFromId;
    if (!sourceId) {
      if (!subscriberFromId) return;
      const subscriber = subscribers.find((s) => s.id === subscriberFromId);
      if (!subscriber) return;
      const latest = getLatestSubscription(subscriptions, subscriber.id);
      setForm((current) => ({
        ...current,
        subscriberCategory: subscriber.category ?? "all",
        subscriberId: subscriber.id,
        offerMode: latest?.offerId && latest.offerId !== "0" ? "standard" : current.offerMode,
        offerId: latest?.offerId && latest.offerId !== "0" ? latest.offerId : current.offerId,
        paymentMethod: latest?.paymentMethod || "Paiement siège",
        paymentStatus: "Payée",
        startDate: formatFrDate(new Date()),
      }));
      setExistingPaymentProof(null);
      setPaymentProofFile(null);
      return;
    }
    const subscription = subscriptions.find((s) => s.id === sourceId);
    if (!subscription) return;

    const isCustom = subscription.offerId === "" || subscription.offerId === "0";
    const customData = isCustom ? parseCustomSubscription(subscription.offer, subscription.amount) : null;
    const subscriber = subscribers.find((s) => s.id === subscription.subscriberId);
    const paymentStatus =
      getLatestInvoiceForSubscription(invoices, subscription.id)?.status ?? "En attente";
    const linkedInvoice = getLatestInvoiceForSubscription(invoices, subscription.id);

    setForm({
      id: subscriptionId ? subscription.id : "",
      subscriberCategory: subscriber?.category ?? "all",
      subscriberId: subscription.subscriberId,
      offerMode: isCustom ? "custom" : "standard",
      offerId: isCustom ? "" : subscription.offerId,
      startDate: subscriptionId ? subscription.startDate : formatFrDate(new Date()),
      paymentMethod: subscription.paymentMethod,
      paymentStatus,
      customAudience: customData?.audience ?? "Découverte",
      customDurationValue: customData?.value ?? 15,
      customDurationUnit: customData?.unit ?? "jours",
      customAmount: customData?.amount ?? 0,
    });
    setExistingPaymentProof(
      subscriptionId && linkedInvoice?.paymentProofUrl
        ? { url: linkedInvoice.paymentProofUrl, name: linkedInvoice.paymentProofName }
        : null
    );
    setPaymentProofFile(null);
  }, [subscriptionId, renewFromId, subscriberFromId, subscriptions, subscribers, invoices]);

  const filteredSubscribersForForm = useMemo(
    () =>
      subscribers.filter((subscriber) =>
        form.subscriberCategory === "all" ? true : subscriber.category === form.subscriberCategory
      ),
    [form.subscriberCategory, subscribers]
  );

  const selectedStandardOffer = selectableOffers.find((entry) => entry.id === form.offerId);
  const selectedSubscriber = subscribers.find((s) => s.id === form.subscriberId);

  // Resolve renewal strategy (chaining vs replace vs blocked).
  const renewalStrategy = useMemo(() => {
    if (!form.subscriberId) {
      return null;
    }
    return resolveRenewalStrategy({
      subscriberId: form.subscriberId,
      subscriptions,
      today: new Date(),
      forceImmediate,
      requestedStartDate: form.startDate,
      subscriberStatus: selectedSubscriber?.status,
      isEdit: isEditing,
      excludeSubscriptionId: form.id || undefined,
      allowEarlyRenewal: true,
    });
  }, [
    form.subscriberId,
    form.startDate,
    form.id,
    forceImmediate,
    isEditing,
    selectedSubscriber?.status,
    subscriptions,
  ]);

  // When stacking applies, the start date is dictated by the strategy.
  // Sync it back into the form so previews and persistence use it.
  useEffect(() => {
    if (!renewalStrategy) return;
    if (renewalStrategy.mode !== "stack") return;
    if (form.startDate === renewalStrategy.startDate) return;
    setForm((current) => ({ ...current, startDate: renewalStrategy.startDate }));
  }, [renewalStrategy, form.startDate]);

  const effectiveStartDate = renewalStrategy?.mode === "stack"
    ? renewalStrategy.startDate
    : form.startDate;

  const computedEndDate = !effectiveStartDate.trim()
    ? ""
    : form.offerMode === "custom"
      ? addFlexibleDuration(effectiveStartDate, form.customDurationValue, form.customDurationUnit)
      : selectedStandardOffer
        ? addMonthsToDate(effectiveStartDate, selectedStandardOffer.durationMonths)
        : "";

  const computedSubscriptionStatus = resolveSubscriptionStatus({
    startDate: effectiveStartDate,
    endDate: computedEndDate,
    paymentStatus: form.paymentStatus,
    currentStatus: editingSubscription?.status === "suspendu" ? "suspendu" : undefined,
  });

  async function cancelCurrentSubscription() {
    if (!subscriptionId || !editingSubscription) return;
    if (editingSubscription.status === "annulé") {
      toast.error("Cet abonnement est déjà annulé.");
      return;
    }
    if (!canCancelSubscription(editingSubscription)) {
      toast.error(getSubscriptionCancelBlockMessage(editingSubscription));
      return;
    }
    if (
      !confirm(
        "Annuler cet abonnement ? L'accès de l'abonné sera recalculé. À utiliser en cas d'erreur de saisie."
      )
    ) {
      return;
    }

    setCancelling(true);
    try {
      await cancelSubscriptionForAdmin({
        subscriptionId,
        subscriptions,
        subscribers,
        invoices,
        renewalIntents,
        paymentTransactions,
        persistEntity,
      });

      const clientIp = await getCachedClientIp();
      await persistEntity("activityLogs", "create", {
        actor: `Admin (${currentAdmin?.role || "Support"})`,
        action: "Annulation abonnement",
        target: `${editingSubscription.subscriberName} — ${editingSubscription.offer}`,
        date: formatDateTime(new Date()),
        ip: clientIp,
      });

      await refreshData();
      toast.success("Abonnement annulé.");
      router.push("/admin/abonnements");
    } catch (error) {
      console.error("[cancelCurrentSubscription]", error);
      toast.error(
        error instanceof Error ? error.message : "Erreur lors de l'annulation."
      );
    } finally {
      setCancelling(false);
    }
  }

  async function saveSubscription() {
    if (saving) return;
    const subscriber = subscribers.find((entry) => entry.id === form.subscriberId);
    const standardOffer = selectableOffers.find((entry) => entry.id === form.offerId);

    if (!subscriber || !form.startDate.trim()) {
      toast.error("Merci de choisir un abonné et une date de début.");
      return;
    }

    if (renewalStrategy?.mode === "blocked") {
      toast.error(
        renewalStrategy.blockedReason === "subscriber_suspended"
          ? "Compte suspendu : levez la suspension avant de créer un abonnement."
          : "Abonnement en cours suspendu : levez la suspension avant d'en créer un nouveau."
      );
      return;
    }

    const isCustom = form.offerMode === "custom";
    if (!isCustom && !standardOffer) {
      toast.error("Merci de choisir une offre valide.");
      return;
    }
    if (isCustom && form.customDurationValue < 1) {
      toast.error("La période personnalisée doit être supérieure à zéro.");
      return;
    }

    const resolvedStandardOffer = standardOffer!;
    // Honour the renewal strategy: when stacking, start date is anchored
    // to the previous subscription's endDate + 1 day, regardless of UI.
    const startDateForPersist =
      !isEditing && renewalStrategy?.mode === "stack"
        ? renewalStrategy.startDate
        : form.startDate;
    const endDate = isCustom
      ? addFlexibleDuration(startDateForPersist, form.customDurationValue, form.customDurationUnit)
      : addMonthsToDate(startDateForPersist, resolvedStandardOffer.durationMonths);

    const offerId = isCustom ? "0" : resolvedStandardOffer.id;
    const offerName = isCustom
      ? buildCustomOfferName(form.customAudience, form.customDurationValue, form.customDurationUnit)
      : resolvedStandardOffer.name;
    const offerDurationLabel = isCustom
      ? getCustomDurationLabel(form.customDurationValue, form.customDurationUnit)
      : resolvedStandardOffer.duration;
    const amount = isCustom ? formatCurrency(form.customAmount) : resolvedStandardOffer.price;

    const existingSubscription = subscriptions.find((entry) => entry.id === form.id);
    const computedStatus = resolveSubscriptionStatus({
      startDate: startDateForPersist,
      endDate,
      paymentStatus: form.paymentStatus,
      currentStatus:
        existingSubscription?.status === "suspendu" || subscriber.status === "suspendu"
          ? "suspendu"
          : undefined,
    });

    setSaving(true);
    try {
      const subscriptionPayload = {
        subscriberId: subscriber.id,
        subscriberName: subscriber.name,
        offerId,
        offer: offerName,
        startDate: startDateForPersist,
        endDate,
        status: computedStatus,
        amount,
        paymentMethod: form.paymentMethod,
        source: "admin" as const,
        activationReason: form.id
          ? "Mise à jour manuelle par l'administration"
          : renewalStrategy?.mode === "stack"
            ? "Renouvellement manuel au siège"
            : "Nouvel abonnement manuel au siège",
        activatedAt: form.paymentStatus === "Payée" ? new Date().toISOString() : undefined,
      };

      let savedSubscription: any;
      if (form.id) {
        savedSubscription = await persistEntity("subscriptions", "update", subscriptionPayload, form.id);
      } else {
        savedSubscription = await persistEntity("subscriptions", "create", subscriptionPayload);
      }

      const allSubs = [
        ...subscriptions.filter((s) => s.id !== form.id),
        { ...subscriptionPayload, id: savedSubscription?.id || form.id },
      ];
      const latest = getLatestSubscription(allSubs as any, subscriber.id);
      if (latest) {
        const synced = syncSubscriberWithSubscription(subscriber, latest);
        await persistEntity(
          "subscribers",
          "update",
          {
            status: synced.status,
            subscription: synced.subscription,
            expiry: synced.expiry,
          },
          subscriber.id
        );
      }

      const subscriptionIdValue = savedSubscription?.id || form.id || "";
      const linkedInvoices = form.id
        ? invoices.filter((invoice) => invoice.subscriptionId === form.id)
        : [];
      let proofPayload: {
        paymentProofUrl?: string;
        paymentProofName?: string;
        paymentProofUploadedAt?: string;
      } = {};
      if (paymentProofFile) {
        const uploaded = await uploadFile(paymentProofFile);
        proofPayload = {
          paymentProofUrl: uploaded.url,
          paymentProofName: paymentProofFile.name,
          paymentProofUploadedAt: new Date().toISOString(),
        };
      } else if (existingPaymentProof?.url) {
        proofPayload = {
          paymentProofUrl: existingPaymentProof.url,
          paymentProofName: existingPaymentProof.name,
        };
      }
      const invoicePayload = {
        subscriberId: subscriber.id,
        subscriptionId: subscriptionIdValue,
        date: startDateForPersist,
        period: `${startDateForPersist} - ${endDate}`,
        amount,
        status: form.paymentStatus,
        paymentProvider: "manual",
        paymentReference: subscriptionIdValue,
        paidAt: form.paymentStatus === "Payée" ? new Date().toISOString() : undefined,
        ...proofPayload,
      };

      if (linkedInvoices.length > 0) {
        for (const invoice of linkedInvoices) {
          await persistEntity("invoices", "update", invoicePayload, invoice.id);
        }
      } else {
        await persistEntity("invoices", "create", {
          reference: getNextInvoiceId(invoices),
          ...invoicePayload,
        });
      }

      const clientIp = await getCachedClientIp();
      const logAction = form.id
        ? "Mise à jour abonnement"
        : renewalStrategy?.mode === "stack"
          ? "Enchaînement d'abonnement"
          : renewalStrategy?.forcedImmediate && renewalStrategy.anchor
            ? "Remplacement immédiat d'abonnement"
            : "Création abonnement";
      await persistEntity("activityLogs", "create", {
        actor: `Admin (${currentAdmin?.role || "Support"})`,
        action: logAction,
        target: `${subscriber.name} - ${offerName} (${offerDurationLabel})`,
        date: formatDateTime(new Date()),
        ip: clientIp,
      });

      await refreshData();
      toast.success(
        form.id
          ? "Abonnement mis à jour. Le document associé est disponible au téléchargement."
          : renewalStrategy?.mode === "stack"
            ? "Renouvellement manuel enregistré. La nouvelle période est ajoutée à l'historique."
            : "Abonnement créé. La facture ou le reçu est maintenant disponible."
      );
      router.push("/admin/abonnements");
    } catch (error) {
      console.error("[saveSubscription]", error);
      toast.error("Erreur lors de la sauvegarde.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* ── Header ── */}
      <div className="flex items-center gap-4 border-b border-border/60 pb-6">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => router.push("/admin/abonnements")}
          className="h-10 w-10 rounded-full border border-border/60 bg-background shadow-sm hover:bg-secondary"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {isEditing ? "Modifier l'abonnement" : renewFromId ? "Renouveler un abonnement" : "Nouvel abonnement"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {isEditing
              ? "Mettez à jour les informations de cet abonnement."
              : "Créez une nouvelle souscription. Les champs sont organisés en sections numérotées."}
          </p>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid grid-cols-1 gap-6 xl:grid-cols-[1.5fr_1fr]"
      >
        {/* ── Form sections ── */}
        <div className="space-y-5">
          {/* Section 01 — Bénéficiaire */}
          <Section
            number="01"
            icon={Users}
            title="Bénéficiaire"
            description="Identifiez l'abonné à rattacher."
          >
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Field label="Catégorie">
                <Select
                  value={form.subscriberCategory}
                  onValueChange={(value) =>
                    setForm((current) => {
                      const nextSubscriberId =
                        value === "all"
                          ? current.subscriberId
                          : subscribers.some(
                            (s) => s.id === current.subscriberId && s.category === value
                          )
                            ? current.subscriberId
                            : "";
                      return { ...current, subscriberCategory: value, subscriberId: nextSubscriberId };
                    })
                  }
                >
                  <SelectTrigger className="h-11 w-full bg-white">
                    <SelectValue placeholder="Toutes les catégories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Toutes les catégories</SelectItem>
                    {subscriberCategories.map((category) => (
                      <SelectItem key={category} value={category}>
                        {getCategoryLabel(category)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Abonné">
                <Select
                  value={form.subscriberId ? String(form.subscriberId) : "placeholder"}
                  onValueChange={(value) =>
                    value !== "placeholder" &&
                    setForm((current) => ({ ...current, subscriberId: value }))
                  }
                >
                  <SelectTrigger className="h-11 w-full bg-white">
                    <SelectValue placeholder="Sélectionner un abonné" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="placeholder" disabled>
                      Sélectionner un abonné
                    </SelectItem>
                    {filteredSubscribersForForm.map((subscriber) => (
                      <SelectItem key={subscriber.id} value={String(subscriber.id)}>
                        {subscriber.name} · {getCategoryLabel(subscriber.category)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>

            {selectedSubscriber && (
              <div className="mt-4 flex items-center gap-3 rounded-2xl border border-border/60 bg-secondary/30 p-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ct-green/10 text-xs font-bold text-ct-green">
                  <User className="h-4 w-4" />
                </div>
                <div className="min-w-0 text-sm">
                  <div className="font-semibold text-foreground">{selectedSubscriber.name}</div>
                  <div className="truncate text-xs text-muted-foreground">{selectedSubscriber.email}</div>
                </div>
              </div>
            )}
          </Section>

          {/* Section 02 — Type d'accès */}
          <Section
            number="02"
            icon={Sparkles}
            title="Type d'accès"
            description="Offre standard ou accès personnalisé."
          >
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <ChoiceCard
                active={form.offerMode === "standard"}
                onClick={() => setForm((current) => ({ ...current, offerMode: "standard" }))}
                icon={Layers}
                title="Offre standard"
                description="Formules pré-définies (6 ou 12 mois)."
              />
              <ChoiceCard
                active={form.offerMode === "custom"}
                onClick={() => setForm((current) => ({ ...current, offerMode: "custom" }))}
                icon={Settings2}
                title="Accès personnalisé"
                description="Période sur mesure pour test, découverte ou invitation."
              />
            </div>

            {form.offerMode === "standard" ? (
              <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2">
                <Field label="Offre">
                  <Select
                    value={String(form.offerId)}
                    onValueChange={(value) =>
                      setForm((current) => ({ ...current, offerId: value }))
                    }
                  >
                    <SelectTrigger className="h-11 w-full bg-white">
                      <SelectValue placeholder="Choisir une offre" />
                    </SelectTrigger>
                    <SelectContent>
                      {selectableOffers.map((offer) => (
                        <SelectItem key={offer.id} value={String(offer.id)}>
                          {offer.name} · {offer.price}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <div className="rounded-2xl border border-border/60 bg-secondary/20 p-4 text-sm text-muted-foreground">
                  <div className="font-semibold text-foreground">Description</div>
                  <p className="mt-1">
                    {selectableOffers.find((offer) => offer.id === form.offerId)?.description ??
                      "Sélectionnez une formule standard pour voir le détail."}
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
                <Field label="Contexte">
                  <Select
                    value={form.customAudience}
                    onValueChange={(value) =>
                      setForm((current) => ({ ...current, customAudience: value }))
                    }
                  >
                    <SelectTrigger className="h-11 w-full bg-white">
                      <SelectValue placeholder="Choisir un contexte" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Découverte">Découverte</SelectItem>
                      <SelectItem value="Test">Test</SelectItem>
                      <SelectItem value="Invitation">Invitation</SelectItem>
                      <SelectItem value="Accès temporaire">Accès temporaire</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Durée">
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
                    className="h-11 bg-white"
                  />
                </Field>
                <Field label="Unité">
                  <Select
                    value={form.customDurationUnit}
                    onValueChange={(value) =>
                      setForm((current) => ({
                        ...current,
                        customDurationUnit: value as CustomDurationUnit,
                      }))
                    }
                  >
                    <SelectTrigger className="h-11 w-full bg-white">
                      <SelectValue placeholder="Unité" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="jours">Jours</SelectItem>
                      <SelectItem value="semaines">Semaines</SelectItem>
                      <SelectItem value="mois">Mois</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Montant (FCFA)">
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
                    className="h-11 bg-white"
                  />
                </Field>
              </div>
            )}
          </Section>

          {/* Section 03 — Période & paiement */}
          <Section
            number="03"
            icon={CreditCard}
            title="Période & paiement"
            description="Date de démarrage et mode de règlement."
          >
            {renewalStrategy && !isEditing && renewalStrategy.mode !== "new" && (
              <RenewalBanner
                strategy={renewalStrategy}
                endDatePreview={computedEndDate}
                forceImmediate={forceImmediate}
                onToggleForce={() => setForceImmediate((value) => !value)}
              />
            )}
            {renewalStrategy && !isEditing && renewalStrategy.mode === "new" && renewalStrategy.forcedImmediate && renewalStrategy.anchor && (
              <RenewalBanner
                strategy={renewalStrategy}
                endDatePreview={computedEndDate}
                forceImmediate={forceImmediate}
                onToggleForce={() => setForceImmediate((value) => !value)}
              />
            )}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Date de début">
                <Input
                  value={effectiveStartDate}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, startDate: event.target.value }))
                  }
                  placeholder="JJ/MM/AAAA"
                  className="h-11 bg-white"
                  disabled={renewalStrategy?.mode === "stack" && !isEditing}
                />
              </Field>
              <Field label="État du paiement">
                <Select
                  value={form.paymentStatus}
                  onValueChange={(value) =>
                    setForm((current) => ({
                      ...current,
                      paymentStatus: value as InvoicePaymentStatus,
                    }))
                  }
                >
                  <SelectTrigger className="h-11 w-full bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="En attente">En attente</SelectItem>
                    <SelectItem value="Payée">Payée</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Mode de paiement">
                <Input
                  value={form.paymentMethod}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, paymentMethod: event.target.value }))
                  }
                  placeholder="Virement, Mobile Money…"
                  className="h-11 bg-white"
                />
              </Field>
            </div>
            <div className="mt-5">
              <Field label="Preuve de paiement / bulletin scanné">
                <div className="rounded-2xl border border-dashed border-border bg-white p-4">
                  <Input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(event) => setPaymentProofFile(event.target.files?.[0] ?? null)}
                    className="h-11 bg-white"
                  />
                  <p className="mt-2 text-xs text-muted-foreground">
                    Optionnel. Le système génère toujours une facture/reçu officiel ;
                    ce fichier sert de preuve complémentaire pour le paiement au siège.
                  </p>
                  {(paymentProofFile || existingPaymentProof?.url) && (
                    <div className="mt-3 rounded-xl bg-secondary/50 px-3 py-2 text-xs font-semibold text-foreground">
                      {paymentProofFile
                        ? `Fichier sélectionné : ${paymentProofFile.name}`
                        : `Preuve existante : ${existingPaymentProof?.name || "document joint"}`}
                    </div>
                  )}
                </div>
              </Field>
            </div>
          </Section>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            {isEditing && editingSubscription?.status !== "annulé" ? (
              <div className="flex flex-col items-start gap-1">
                <Button
                  type="button"
                  variant="outline"
                  className="gap-2 border-destructive/30 text-destructive hover:bg-destructive/10"
                  disabled={
                    cancelling ||
                    saving ||
                    !editingSubscription ||
                    !canCancelSubscription(editingSubscription)
                  }
                  title={
                    !editingSubscription || canCancelSubscription(editingSubscription)
                      ? undefined
                      : getSubscriptionCancelBlockMessage(editingSubscription)
                  }
                  onClick={() => void cancelCurrentSubscription()}
                >
                  {cancelling ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <XCircle className="h-4 w-4" />
                  )}
                  Annuler l&apos;abonnement
                </Button>
                {editingSubscription && !canCancelSubscription(editingSubscription) ? (
                  <p className="max-w-md text-xs text-muted-foreground">
                    {getSubscriptionCancelBlockMessage(editingSubscription) ||
                      `Disponible ${SUBSCRIPTION_CANCEL_GRACE_HOURS} h après la création.`}
                  </p>
                ) : null}
              </div>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-3">
            <Button variant="outline" onClick={() => router.push("/admin/abonnements")}>
              Retour
            </Button>
            <Button
              onClick={saveSubscription}
              disabled={saving || cancelling || renewalStrategy?.mode === "blocked" || editingSubscription?.status === "annulé"}
              className="gap-2 bg-ct-green font-semibold text-white shadow-sm hover:bg-ct-green-light"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving
                ? "Enregistrement…"
                : isEditing
                  ? "Mettre à jour"
                  : renewFromId || subscriberFromId
                    ? "Enregistrer le renouvellement"
                    : "Créer l'abonnement"}
            </Button>
            </div>
          </div>
        </div>

        {/* ── Sticky preview ── */}
        <aside className="space-y-4 xl:sticky xl:top-6 xl:h-fit">
          <Card className="border-border/60 shadow-sm">
            <CardContent className="p-5">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Récapitulatif
              </div>
              <div className="mt-3 text-base font-bold text-foreground">
                {form.offerMode === "custom"
                  ? buildCustomOfferName(
                    form.customAudience,
                    form.customDurationValue,
                    form.customDurationUnit
                  )
                  : selectableOffers.find((offer) => offer.id === form.offerId)?.name ?? "Aucune offre"}
              </div>

              <dl className="mt-4 space-y-3 text-sm">
                <Row icon={Layers} label="Type" value={form.offerMode === "custom" ? "Personnalisé" : "Standard"} />
                <Row
                  icon={CreditCard}
                  label="Montant"
                  value={
                    form.offerMode === "custom"
                      ? formatCurrency(form.customAmount)
                      : selectableOffers.find((offer) => offer.id === form.offerId)?.price ?? "—"
                  }
                  emphasize
                />
                <Row icon={Calendar} label="Début" value={effectiveStartDate || "—"} />
                <Row icon={Clock} label="Fin" value={computedEndDate || "—"} />
                <Row icon={CheckCircle2} label="Paiement" value={form.paymentStatus} />
              </dl>

              <div className="mt-4 rounded-2xl border border-border bg-secondary/20 p-3">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Statut calculé
                </div>
                <div className="mt-1.5">
                  <span
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${getStatusColor(computedSubscriptionStatus)}`}
                  >
                    {computedSubscriptionStatus}
                  </span>
                </div>
                <p className="mt-2 text-[11px] text-muted-foreground">
                  Calculé à partir des dates, de l&apos;état du paiement et d&apos;une éventuelle suspension.
                </p>
              </div>
            </CardContent>
          </Card>

          <div className="rounded-2xl border border-dashed border-ct-green/30 bg-ct-green/[0.04] p-4 text-xs text-muted-foreground">
            Astuce&nbsp;: utilisez l&apos;accès personnalisé pour offrir une période d&apos;essai ou ouvrir
            temporairement le kiosque à un prospect.
          </div>
        </aside>
      </motion.div>
    </div>
  );
}

function Section({
  number,
  icon: Icon,
  title,
  description,
  children,
}: {
  number: string;
  icon: React.ElementType;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="border-border/60 shadow-sm">
      <CardContent className="p-6">
        <div className="mb-5 flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-ct-green/10 text-ct-green ring-1 ring-ct-green/20">
            <Icon className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-secondary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                {number}
              </span>
              <h2 className="text-base font-bold text-foreground">{title}</h2>
            </div>
            <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
          </div>
        </div>
        <div>{children}</div>
      </CardContent>
    </Card>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </Label>
      {children}
    </div>
  );
}

function ChoiceCard({
  active,
  onClick,
  icon: Icon,
  title,
  description,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ElementType;
  title: string;
  description: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group relative flex flex-col gap-2 rounded-2xl border p-4 text-left transition-all",
        active
          ? "border-ct-green bg-ct-green/[0.05] ring-2 ring-ct-green/20"
          : "border-border bg-white hover:-translate-y-0.5 hover:border-ct-green/40 hover:shadow-sm"
      )}
    >
      <div
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-xl",
          active ? "bg-ct-green text-white" : "bg-secondary text-muted-foreground group-hover:bg-ct-green/10 group-hover:text-ct-green"
        )}
      >
        <Icon className="h-4 w-4" />
      </div>
      <div className="font-semibold text-foreground">{title}</div>
      <p className="text-sm text-muted-foreground">{description}</p>
      {active && (
        <CheckCircle2 className="absolute right-3 top-3 h-4 w-4 text-ct-green" />
      )}
    </button>
  );
}

function Row({
  icon: Icon,
  label,
  value,
  emphasize,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  emphasize?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-dashed border-border/60 pb-2 last:border-0 last:pb-0">
      <dt className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </dt>
      <dd className={cn("text-right text-sm font-semibold text-foreground", emphasize && "text-ct-green")}>
        {value}
      </dd>
    </div>
  );
}

function RenewalBanner({
  strategy,
  endDatePreview,
  forceImmediate,
  onToggleForce,
}: {
  strategy: ReturnType<typeof resolveRenewalStrategy>;
  endDatePreview: string;
  forceImmediate: boolean;
  onToggleForce: () => void;
}) {
  const tone =
    strategy.mode === "blocked"
      ? "danger"
      : strategy.forcedImmediate
        ? "warning"
        : strategy.mode === "stack"
          ? "info"
          : "muted";

  const Icon =
    strategy.mode === "blocked"
      ? ShieldAlert
      : strategy.mode === "stack"
        ? Timer
        : AlertTriangle;

  const message = describeRenewalStrategy(strategy, endDatePreview);

  const containerCls =
    tone === "danger"
      ? "border-rose-200 bg-rose-50 text-rose-800"
      : tone === "warning"
        ? "border-amber-200 bg-amber-50 text-amber-800"
        : tone === "info"
          ? "border-sky-200 bg-sky-50 text-sky-800"
          : "border-border bg-secondary/40 text-foreground";

  const canToggle = strategy.mode === "stack" || strategy.forcedImmediate;

  return (
    <div className={cn("mb-5 flex flex-col gap-3 rounded-2xl border p-4 text-sm", containerCls)}>
      <div className="flex items-start gap-3">
        <Icon className="mt-0.5 h-5 w-5 shrink-0" />
        <div className="flex-1">
          <div className="font-bold uppercase tracking-wider text-[11px] opacity-80">
            {strategy.mode === "blocked"
              ? "Opération bloquée"
              : strategy.forcedImmediate
                ? "Démarrage immédiat forcé"
                : "Enchaînement automatique"}
          </div>
          <p className="mt-1 leading-relaxed">{message}</p>
        </div>
      </div>
      {canToggle && strategy.mode !== "blocked" && strategy.anchor && (
        <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-current/20 bg-white/60 px-3 py-2 text-xs font-semibold">
          <input
            type="checkbox"
            checked={forceImmediate}
            onChange={onToggleForce}
            className="h-4 w-4 accent-current"
          />
          <span>
            Forcer le démarrage immédiat (remplace l&apos;abonnement en cours)
          </span>
        </label>
      )}
    </div>
  );
}
