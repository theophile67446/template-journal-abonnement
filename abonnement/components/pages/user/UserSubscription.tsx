"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  CreditCard,
  FileUp,
  HelpCircle,
  LifeBuoy,
  Lock,
  Newspaper,
  Sparkles,
  Star,
  TrendingUp,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useApp } from "@/contexts/AppContext";
import { cn } from "@/lib/utils";
import { parseFrDate } from "@/lib/data";
import { apiRenewalIntents, uploadFile } from "@/lib/api";
import { resolveRenewalStrategy } from "@/lib/renewal-strategy";

const OFFER_FEATURES = [
  "Accès illimité au kiosque numérique",
  "Téléchargement et lecture hors-ligne",
  "Sommaire intelligent et lecture native",
  "Notifications de nouvelle édition",
];

const FAQ = [
  {
    q: "Puis-je changer de formule en cours d'abonnement ?",
    a: "Oui. Le solde restant est automatiquement crédité sur la nouvelle période.",
  },
  {
    q: "Comment se passe le renouvellement ?",
    a: "Vous restez maître du processus. Aucun prélèvement automatique : vous validez chaque renouvellement.",
  },
  {
    q: "Quels moyens de paiement sont acceptés ?",
    a: "Mobile Money (MTN, Orange), carte bancaire, virement bancaire et paiement en agence.",
  },
];

export default function UserSubscription() {
  const {
    offers,
    subscriptions,
    currentSubscriber,
    currentSubscription,
    settings,
    paymentTransactions,
    renewalIntents,
    refreshData,
  } = useApp();

  const subscriptionAllowed = settings?.subscriberSubscriptionEnabled !== false;
  const activeOffers = useMemo(
    () => offers.filter((offer) => offer.active !== false),
    [offers]
  );

  const router = useRouter();
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [manualOfferId, setManualOfferId] = useState("");
  const [manualProofFile, setManualProofFile] = useState<File | null>(null);
  const [manualSubmitting, setManualSubmitting] = useState(false);

  function goToPayment(offerId: string) {
    if (!offerId) return;
    if (!subscriptionAllowed) {
      router.push("/espace-abonne/support");
      return;
    }
    router.push(`/espace-abonne/paiement/abonnement/${offerId}`);
  }

  const subscriptionHistory = useMemo(
    () =>
      currentSubscriber
        ? subscriptions
            .filter((entry) => entry.subscriberId === currentSubscriber.id)
            .sort(
              (left, right) =>
                parseFrDate(right.startDate).getTime() - parseFrDate(left.startDate).getTime()
            )
        : [],
    [subscriptions, currentSubscriber]
  );

  const pendingRenewalPayments = useMemo(() => {
    if (!currentSubscriber) return [];
    return paymentTransactions
      .filter(
        (transaction) =>
          transaction.subscriberId === currentSubscriber.id &&
          ["initiated", "pending_user_action", "pending_provider"].includes(transaction.status)
      )
      .map((transaction) => ({
        transaction,
        intent: renewalIntents.find((intent) => intent.id === transaction.renewalIntentId),
      }))
      .sort((left, right) => {
        const leftDate = new Date(left.transaction.createdAt || left.transaction.lastCheckedAt || 0).getTime();
        const rightDate = new Date(right.transaction.createdAt || right.transaction.lastCheckedAt || 0).getTime();
        return rightDate - leftDate;
      });
  }, [currentSubscriber, paymentTransactions, renewalIntents]);

  const pendingRenewalIntents = useMemo(() => {
    if (!currentSubscriber) return [];
    return renewalIntents.filter(
      (intent) =>
        intent.subscriberId === currentSubscriber.id &&
        ["draft", "pending_payment", "paid"].includes(intent.status)
    );
  }, [currentSubscriber, renewalIntents]);

  const pendingManualSubscriptions = useMemo(() => {
    if (!currentSubscriber) return [];
    return subscriptions.filter(
      (subscription) =>
        subscription.subscriberId === currentSubscriber.id &&
        subscription.status === "en_attente"
    );
  }, [currentSubscriber, subscriptions]);

  const hasPendingRenewal =
    pendingRenewalPayments.length > 0 ||
    pendingRenewalIntents.length > 0 ||
    pendingManualSubscriptions.length > 0;

  const renewalStrategy = useMemo(() => {
    if (!currentSubscriber) return null;
    return resolveRenewalStrategy({
      subscriberId: currentSubscriber.id,
      subscriptions,
      subscriberStatus: currentSubscriber.status,
      hasPendingRenewal,
    });
  }, [currentSubscriber, hasPendingRenewal, subscriptions]);

  const expiryInDays = currentSubscription
    ? Math.ceil(
        (parseFrDate(currentSubscription.endDate).getTime() - Date.now()) / 86400000
      )
    : null;

  const totalDays = currentSubscription
    ? Math.max(
        1,
        Math.ceil(
          (parseFrDate(currentSubscription.endDate).getTime() -
            parseFrDate(currentSubscription.startDate).getTime()) /
            86400000
        )
      )
    : 0;

  const remainingPct =
    expiryInDays !== null && totalDays > 0
      ? Math.max(0, Math.min(100, Math.round((expiryInDays / totalDays) * 100)))
      : 0;

  const expiryTone =
    expiryInDays === null
      ? "muted"
      : expiryInDays <= 7
        ? "rose"
        : expiryInDays <= 30
          ? "amber"
          : "emerald";

  const renewalMessage =
    expiryInDays === null
      ? "Aucune offre active n'est rattachée à votre compte. Choisissez une formule ci-dessous."
      : expiryInDays <= 7
        ? `Votre accès expire dans ${Math.max(expiryInDays, 0)} jour(s). Un renouvellement est recommandé.`
        : `Votre abonnement reste actif pour encore ${expiryInDays} jour(s).`;

  const recommendedId = useMemo(() => {
    const yearly = activeOffers.find((o) => o.durationMonths === 12);
    return yearly?.id || activeOffers[0]?.id;
  }, [activeOffers]);

  const selectedManualOfferId = manualOfferId || recommendedId || "";
  const canSubmitManualRenewal =
    subscriptionAllowed &&
    !hasPendingRenewal &&
    renewalStrategy?.mode !== "blocked" &&
    activeOffers.length > 0;

  async function submitManualRenewalRequest() {
    if (!currentSubscriber) {
      toast.error("Session abonné expirée.");
      return;
    }
    if (!selectedManualOfferId) {
      toast.error("Choisissez une formule.");
      return;
    }
    if (!manualProofFile) {
      toast.error("Ajoutez une preuve de paiement.");
      return;
    }

    setManualSubmitting(true);
    try {
      const proof = await uploadFile(manualProofFile);
      const intent = await apiRenewalIntents.start({
        subscriberId: currentSubscriber.id,
        offerId: selectedManualOfferId,
        sourceChannel: "support",
      });
      await apiRenewalIntents.initiatePayment(intent.id, {
        method: "manual",
        provider: "manual",
        idempotencyKey: `${currentSubscriber.id}:${selectedManualOfferId}:manual-proof:${Date.now()}`,
        rawProviderPayload: {
          proofUrl: proof.url,
          proofName: manualProofFile.name,
          submittedBy: "subscriber",
          submittedAt: new Date().toISOString(),
        },
      });
      setManualProofFile(null);
      await refreshData();
      toast.success("Demande de réabonnement envoyée. Elle sera vérifiée par l'administration.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Impossible d'envoyer la demande.");
    } finally {
      setManualSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 pb-12">
      {/* ── Hero with current subscription ── */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <div
          className={cn(
            "relative overflow-hidden rounded-3xl border p-6 sm:p-8",
            expiryTone === "rose"
              ? "border-rose-200/60 bg-gradient-to-br from-rose-500/[0.06] via-amber-500/[0.04] to-secondary/40"
              : expiryTone === "amber"
                ? "border-amber-200/60 bg-gradient-to-br from-amber-500/[0.06] via-ct-gold/[0.06] to-secondary/30"
                : expiryTone === "emerald"
                  ? "border-ct-green/30 bg-gradient-to-br from-ct-green/[0.06] via-emerald-500/[0.03] to-secondary/30"
                  : "border-border bg-secondary/30"
          )}
        >
          <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-ct-green/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-10 h-48 w-48 rounded-full bg-ct-gold/10 blur-3xl" />

          <div className="relative">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
              <div className="max-w-xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-ct-green/30 bg-white/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-ct-green backdrop-blur">
                  <Sparkles className="h-3 w-3" />
                  Mon abonnement
                </div>
                <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                  {currentSubscription
                    ? `Cameroon Tribune · ${currentSubscription.offer}`
                    : "Choisissez votre formule"}
                </h1>
                <p className="mt-2 text-sm text-muted-foreground">{renewalMessage}</p>
              </div>

              {currentSubscription && subscriptionAllowed && (
                <div className="flex flex-col items-start gap-3 lg:items-end">
                  <span
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-xs font-bold",
                      currentSubscription.status === "actif"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : currentSubscription.status === "suspendu"
                          ? "border-amber-200 bg-amber-50 text-amber-700"
                          : "border-rose-200 bg-rose-50 text-rose-700"
                    )}
                  >
                    {currentSubscription.status}
                  </span>
                  <Button
                    className="gap-2 bg-ct-green font-semibold text-white shadow-sm hover:bg-ct-green-light"
                    onClick={() =>
                      goToPayment(currentSubscription?.offerId || recommendedId || "")
                    }
                  >
                    <Zap className="h-4 w-4" />
                    Renouveler maintenant
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              )}
              {currentSubscription && !subscriptionAllowed && (
                <div className="flex flex-col items-start gap-3 lg:items-end">
                  <span
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-xs font-bold",
                      currentSubscription.status === "actif"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : currentSubscription.status === "suspendu"
                          ? "border-amber-200 bg-amber-50 text-amber-700"
                          : "border-rose-200 bg-rose-50 text-rose-700"
                    )}
                  >
                    {currentSubscription.status}
                  </span>
                </div>
              )}
            </div>

            {/* Expiry gauge */}
            {currentSubscription && expiryInDays !== null && (
              <div className="mt-6 rounded-2xl border border-white/60 bg-white/70 p-4 backdrop-blur">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold uppercase tracking-wider text-muted-foreground">
                    Période en cours
                  </span>
                  <span
                    className={cn(
                      "font-bold",
                      expiryTone === "rose" && "text-rose-600",
                      expiryTone === "amber" && "text-amber-600",
                      expiryTone === "emerald" && "text-emerald-700"
                    )}
                  >
                    {Math.max(expiryInDays, 0)} jour(s) restant(s)
                  </span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${remainingPct}%` }}
                    transition={{ duration: 0.6, ease: "easeOut" }}
                    className={cn(
                      "h-full rounded-full",
                      expiryTone === "rose" && "bg-gradient-to-r from-rose-400 to-rose-500",
                      expiryTone === "amber" && "bg-gradient-to-r from-amber-400 to-amber-500",
                      expiryTone === "emerald" && "bg-gradient-to-r from-ct-green to-emerald-400"
                    )}
                  />
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    { label: "Début", value: currentSubscription.startDate, icon: Calendar },
                    { label: "Expiration", value: currentSubscription.endDate, icon: Clock },
                    { label: "Montant", value: currentSubscription.amount, icon: CreditCard },
                    {
                      label: "Mode de paiement",
                      value: currentSubscription.paymentMethod,
                      icon: CheckCircle2,
                    },
                  ].map((item) => (
                    <div key={item.label} className="min-w-0">
                      <div className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                        <item.icon className="h-3 w-3" />
                        {item.label}
                      </div>
                      <div className="mt-0.5 truncate text-sm font-semibold text-foreground">
                        {item.value || "-"}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </motion.div>

      {/* ── Subscription disabled notice ── */}
      {!subscriptionAllowed && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
        >
          <Card className="border-amber-200/70 bg-gradient-to-br from-amber-50 via-orange-50/50 to-secondary/30">
            <CardContent className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:gap-6">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                <Lock className="h-6 w-6" />
              </div>
              <div className="flex-1">
                <h3 className="text-base font-bold text-foreground">Réabonnement inactif</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  La souscription et le renouvellement en ligne sont temporairement
                  désactivés. Veuillez contacter le support pour toute demande relative à
                  votre abonnement.
                </p>
              </div>
              <Button
                className="gap-2 bg-amber-600 font-semibold text-white hover:bg-amber-700"
                onClick={() => router.push("/espace-abonne/support")}
              >
                <LifeBuoy className="h-4 w-4" />
                Contacter le support
                <ArrowRight className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {subscriptionAllowed && pendingRenewalPayments.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
        >
          <Card className="border-amber-200/70 bg-gradient-to-br from-amber-50 via-orange-50/50 to-secondary/30">
            <CardContent className="p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-white/80 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-700">
                    <Clock className="h-3.5 w-3.5" />
                    Paiement en attente
                  </div>
                  <h3 className="mt-3 text-lg font-bold text-foreground">
                    Votre renouvellement est en cours de confirmation
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Si votre compte Mobile Money a été débité, gardez la référence ci-dessous.
                    Le support peut l’utiliser pour finaliser l’activation.
                  </p>
                </div>
                <Button
                  variant="outline"
                  className="shrink-0 font-semibold"
                  onClick={() => router.push("/espace-abonne/support")}
                >
                  <LifeBuoy className="mr-2 h-4 w-4" />
                  Contacter le support
                </Button>
              </div>

              <div className="mt-5 grid gap-3">
                {pendingRenewalPayments.slice(0, 3).map(({ transaction, intent }) => (
                  <div
                    key={transaction.id}
                    className="rounded-2xl border border-white/70 bg-white/80 p-4 shadow-sm"
                  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-sm font-black text-foreground">
                          {intent?.offerName ?? "Renouvellement"} · {transaction.amount}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Référence {transaction.internalReference}
                          {transaction.phoneNumber ? ` · ${transaction.phoneNumber}` : ""}
                        </p>
                      </div>
                      <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
                        {transaction.status === "pending_user_action"
                          ? "À confirmer sur téléphone"
                          : "En attente opérateur"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {subscriptionAllowed && hasPendingRenewal && pendingRenewalPayments.length === 0 && (
        <Card className="border-amber-200/70 bg-gradient-to-br from-amber-50 via-orange-50/50 to-secondary/30">
          <CardContent className="p-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-white/80 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-700">
              <Clock className="h-3.5 w-3.5" />
              Réabonnement en cours
            </div>
            <h3 className="mt-3 text-lg font-bold text-foreground">
              Une demande de réabonnement est déjà en vérification
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Votre commercial ou le support a déjà soumis une demande. Le formulaire reste fermé jusqu'à la validation ou l'annulation de cette demande.
            </p>
          </CardContent>
        </Card>
      )}

      {/* ── Offers ── */}
      {subscriptionAllowed && (
      <section>
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              Formules disponibles
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Choisissez la formule qui correspond à votre rythme de lecture.
            </p>
          </div>
        </div>

        {renewalStrategy?.mode === "blocked" && renewalStrategy.blockedReason === "renewal_too_early" ? (
          <Card className="border-sky-200 bg-sky-50">
            <CardContent className="p-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-white/80 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-sky-700">
                <Lock className="h-3.5 w-3.5" />
                Renouvellement trop tôt
              </div>
              <h3 className="mt-3 text-lg font-bold text-foreground">
                Renouvellement possible à partir du {renewalStrategy.eligibleRenewalDate}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Votre abonnement est encore valide pour plus de 2 mois. Pour éviter les doublons et les erreurs de facturation, le réabonnement s'ouvrira à J-60.
              </p>
            </CardContent>
          </Card>
        ) : hasPendingRenewal ? null : (
        <>
          {canSubmitManualRenewal && (
            <Card className="mb-4 border-border/60 bg-secondary/20">
              <CardContent className="p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-end">
                  <div className="flex-1">
                    <h3 className="text-sm font-bold text-foreground">Demande manuelle avec preuve de paiement</h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Utilisez cette option si vous avez déjà payé au siège ou via un commercial et souhaitez envoyer la preuve pour validation.
                    </p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <select
                        value={selectedManualOfferId}
                        onChange={(event) => setManualOfferId(event.target.value)}
                        className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                      >
                        {activeOffers.map((offer) => (
                          <option key={offer.id} value={offer.id}>
                            {offer.name} · {offer.price}
                          </option>
                        ))}
                      </select>
                      <label className="flex h-10 cursor-pointer items-center rounded-md border border-input bg-background px-3 text-sm font-medium hover:bg-accent">
                        <FileUp className="mr-2 h-4 w-4" />
                        {manualProofFile ? manualProofFile.name : "Joindre la preuve"}
                        <input
                          type="file"
                          accept="image/*,.pdf"
                          className="hidden"
                          onChange={(event) => setManualProofFile(event.target.files?.[0] ?? null)}
                        />
                      </label>
                    </div>
                  </div>
                  <Button
                    className="bg-ct-green text-white hover:bg-ct-green-light"
                    disabled={manualSubmitting}
                    onClick={submitManualRenewalRequest}
                  >
                    {manualSubmitting ? "Envoi..." : "Soumettre pour validation"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {activeOffers.map((offer, index) => {
            const isRecommended = offer.id === recommendedId;
            return (
              <motion.div
                key={offer.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 + index * 0.05 }}
              >
                <Card
                  className={cn(
                    "group relative h-full overflow-hidden border-border/60 transition-all",
                    "hover:-translate-y-1 hover:shadow-xl",
                    isRecommended && "border-ct-gold/60 ring-2 ring-ct-gold/30"
                  )}
                >
                  {isRecommended && (
                    <div className="absolute right-0 top-0 z-10">
                      <div className="flex items-center gap-1 rounded-bl-2xl bg-gradient-to-r from-ct-gold to-amber-400 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-ct-green-dark shadow-md">
                        <Star className="h-3 w-3 fill-current" />
                        Recommandé
                      </div>
                    </div>
                  )}
                  <CardContent className="flex h-full flex-col p-6">
                    <div className="mb-4">
                      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        <Newspaper className="h-3.5 w-3.5" />
                        {offer.name}
                      </div>
                      <div className="mt-3 flex items-baseline gap-1">
                        <span className="text-4xl font-bold text-foreground">{offer.price}</span>
                      </div>
                      <p className="mt-1.5 text-sm text-muted-foreground">{offer.description}</p>
                    </div>

                    <div className="my-4 h-px bg-border" />

                    <ul className="space-y-2.5 text-sm text-foreground/90">
                      {OFFER_FEATURES.map((feature) => (
                        <li key={feature} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-ct-green" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>

                    <Button
                      className={cn(
                        "mt-6 w-full gap-2 font-semibold",
                        isRecommended
                          ? "bg-gradient-to-r from-ct-gold to-amber-400 text-ct-green-dark hover:from-ct-gold-light hover:to-amber-300"
                          : "bg-ct-green text-white hover:bg-ct-green-light"
                      )}
                      onClick={() => goToPayment(offer.id)}
                    >
                      Choisir cette formule
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
        </>
        )}
      </section>
      )}

      {/* ── How it works ── */}
      {subscriptionAllowed && (
      <section>
        <Card className="border-border/60">
          <CardContent className="p-6 sm:p-8">
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-ct-green/10 text-ct-green">
                <TrendingUp className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-foreground">Comment ça marche ?</h3>
                <p className="text-sm text-muted-foreground">
                  Trois étapes simples pour profiter de Cameroon Tribune.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {[
                {
                  step: "01",
                  title: "Choisir l'offre",
                  text: "Sélectionnez la durée adaptée à votre usage ou conservez la formule actuelle.",
                },
                {
                  step: "02",
                  title: "Valider le récapitulatif",
                  text: "Le système recalcule automatiquement les dates, le montant et la facture associée.",
                },
                {
                  step: "03",
                  title: "Continuer sans coupure",
                  text: "Une confirmation est ajoutée à votre espace et la facture est disponible immédiatement.",
                },
              ].map((step) => (
                <div
                  key={step.step}
                  className="relative rounded-2xl border border-border/60 bg-secondary/20 p-5"
                >
                  <div className="text-3xl font-bold text-ct-green/30">{step.step}</div>
                  <div className="mt-2 text-sm font-bold text-foreground">{step.title}</div>
                  <p className="mt-1 text-sm text-muted-foreground">{step.text}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>
      )}

      {/* ── History ── */}
      <section>
        <Card className="border-border/60">
          <CardContent className="p-0">
            <div className="border-b border-border px-6 py-4">
              <h3 className="text-base font-bold text-foreground">Historique de mes abonnements</h3>
              <p className="text-xs text-muted-foreground">
                Toutes vos souscriptions et leur statut.
              </p>
            </div>
            {subscriptionHistory.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-muted-foreground">
                Aucun abonnement n&apos;est encore enregistré sur votre compte.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-secondary/40">
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Offre
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Début
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Fin
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Montant
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Statut
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {subscriptionHistory.map((subscription) => (
                      <tr key={subscription.id} className="hover:bg-secondary/30">
                        <td className="px-6 py-3.5 font-medium text-foreground">
                          {subscription.offer}
                        </td>
                        <td className="px-6 py-3.5 text-muted-foreground">
                          {subscription.startDate}
                        </td>
                        <td className="px-6 py-3.5 text-muted-foreground">{subscription.endDate}</td>
                        <td className="px-6 py-3.5 font-semibold text-foreground">
                          {subscription.amount}
                        </td>
                        <td className="px-6 py-3.5">
                          <span
                            className={cn(
                              "rounded-full border px-2.5 py-1 text-[11px] font-bold",
                              subscription.status === "actif"
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : subscription.status === "suspendu"
                                  ? "border-amber-200 bg-amber-50 text-amber-700"
                                  : "border-rose-200 bg-rose-50 text-rose-700"
                            )}
                          >
                            {subscription.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="border-t border-border bg-secondary/20 px-6 py-3">
              <Button variant="ghost" size="sm" onClick={() => router.push("/espace-abonne/facturation")}>
                Voir la facturation détaillée
                <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* ── FAQ ── */}
      <section>
        <Card className="border-border/60">
          <CardContent className="p-6 sm:p-8">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                <HelpCircle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-foreground">Questions fréquentes</h3>
                <p className="text-sm text-muted-foreground">
                  Les réponses aux questions les plus posées.
                </p>
              </div>
            </div>
            <div className="space-y-2">
              {FAQ.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full rounded-xl border border-border bg-white p-4 text-left transition-colors hover:bg-secondary/30"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-foreground">{item.q}</span>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
                        openFaq === idx && "rotate-180"
                      )}
                    />
                  </div>
                  {openFaq === idx && (
                    <motion.p
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      className="mt-2 text-sm text-muted-foreground"
                    >
                      {item.a}
                    </motion.p>
                  )}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
