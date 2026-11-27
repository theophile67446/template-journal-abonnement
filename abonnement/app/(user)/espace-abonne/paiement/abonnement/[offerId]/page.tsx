"use client";

import { use, useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  ArrowLeft,
  CalendarRange,
  CheckCircle2,
  Clock,
  CreditCard,
  Crown,
  Gem,
  Loader2,
  Newspaper,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useApp } from "@/contexts/AppContext";
import {
  addMonthsToDate,
  formatDateTime,
  formatFrDate,
  getNextInvoiceId,
  resolveSubscriptionStatus,
  type BillingScope,
  type PaymentTransaction,
  type RenewalIntent,
  type SubscriptionOffer,
} from "@/lib/data";
import { apiRenewalIntents } from "@/lib/api";
import { resolveRenewalStrategy } from "@/lib/renewal-strategy";
import {
  computeOrganizationOfferAmount,
  offerSupportsOrganizationBilling,
  resolveOrganizationRenewalStrategy,
  resolveOfferSeatCount,
} from "@/lib/organization-renewal-strategy";
import { canPayForOrganization } from "@/lib/organization-auth";
import { sendSubscriberNotificationRequest } from "@/lib/welcome-email";

const PAYMENT_METHODS_ALL = [
  {
    id: "om",
    name: "Orange Money",
    logoUri: "/images/operators/om.png",
    color: "#ff7900",
    flag: "paymentOrangeMoneyEnabled" as const,
  },
  {
    id: "momo",
    name: "MTN MoMo",
    logoUri: "/images/operators/momo.png",
    color: "#ffcc00",
    flag: "paymentMtnMomoEnabled" as const,
  },
  {
    id: "card",
    name: "Carte Bancaire",
    logoUri: "/images/operators/card.webp",
    icon: CreditCard,
    color: "#1e3a8a",
    flag: "paymentCreditCardEnabled" as const,
  },
];

const OFFER_FEATURES = [
  "Accès illimité au kiosque numérique",
  "Téléchargement et lecture hors-ligne",
  "Sommaire intelligent et lecture native",
  "Notifications de nouvelle édition",
];

function offerVisuals(offer: SubscriptionOffer) {
  if (offer.durationMonths >= 12) {
    return {
      icon: Crown,
      gradient: "from-amber-400 via-ct-gold to-orange-500",
      tone: "Premium",
      ringColor: "#f59e0b",
    };
  }
  if (offer.durationMonths >= 3) {
    return {
      icon: Gem,
      gradient: "from-emerald-500 via-ct-green to-teal-500",
      tone: "Avantageux",
      ringColor: "#10b981",
    };
  }
  return {
    icon: Sparkles,
    gradient: "from-sky-500 via-blue-500 to-indigo-500",
    tone: "Découverte",
    ringColor: "#3b82f6",
  };
}

export default function OfferPaymentPage({
  params,
}: {
  params: Promise<{ offerId: string }>;
}) {
  const router = useRouter();
  const { offerId } = use(params);
  const {
    offers,
    subscriptions,
    invoices,
    settings,
    currentSubscriber,
    renewalIntents,
    paymentTransactions,
    organizations,
    persistEntity,
    refreshData,
  } = useApp();

  const PAYMENT_METHODS = useMemo(
    () => PAYMENT_METHODS_ALL.filter((m) => settings?.[m.flag] !== false),
    [settings]
  );

  const offer = useMemo(
    () => offers.find((o) => o.id.toString() === offerId.toString() && o.active !== false),
    [offers, offerId]
  );

  const canBillOrganization = useMemo(
    () =>
      !!currentSubscriber?.organizationId &&
      !!offer &&
      offerSupportsOrganizationBilling(offer) &&
      canPayForOrganization(currentSubscriber.organizationRole),
    [currentSubscriber?.organizationId, currentSubscriber?.organizationRole, offer]
  );

  const organizationName = useMemo(() => {
    if (!currentSubscriber?.organizationId) return "";
    return (
      organizations.find((entry) => entry.id === currentSubscriber.organizationId)?.name ??
      currentSubscriber.company ??
      "Mon organisation"
    );
  }, [currentSubscriber, organizations]);

  const [billingScope, setBillingScope] = useState<BillingScope>("individual");
  const [seatCount, setSeatCount] = useState(1);

  useEffect(() => {
    if (!offer) return;
    setSeatCount(resolveOfferSeatCount(offer));
    if (!canBillOrganization) {
      setBillingScope("individual");
    }
  }, [offer, canBillOrganization]);

  const isOrganizationBilling = billingScope === "organization" && canBillOrganization;

  const displayPricing = useMemo(() => {
    if (!offer) return { amount: "", amountNum: 0 };
    if (isOrganizationBilling) {
      const seats = resolveOfferSeatCount(offer, seatCount);
      return computeOrganizationOfferAmount(offer, seats);
    }
    return { amount: offer.price, amountNum: offer.priceNum };
  }, [offer, isOrganizationBilling, seatCount]);

  const hasPendingRenewal = useMemo(() => {
    if (!currentSubscriber) return false;
    const orgId = currentSubscriber.organizationId;
    const pendingIntent = renewalIntents.some((intent) => {
      if (!["draft", "pending_payment", "paid"].includes(intent.status)) return false;
      if (isOrganizationBilling && orgId) {
        return intent.billingScope === "organization" && intent.organizationId === orgId;
      }
      return (
        intent.subscriberId === currentSubscriber.id &&
        (intent.billingScope ?? "individual") !== "organization"
      );
    });
    return (
      paymentTransactions.some(
        (transaction) =>
          transaction.subscriberId === currentSubscriber.id &&
          ["initiated", "pending_user_action", "pending_provider"].includes(transaction.status)
      ) || pendingIntent
    );
  }, [currentSubscriber, isOrganizationBilling, paymentTransactions, renewalIntents]);

  const renewalStrategy = useMemo(() => {
    if (!currentSubscriber || !offer) return null;
    if (isOrganizationBilling && currentSubscriber.organizationId) {
      return resolveOrganizationRenewalStrategy({
        subscriberId: currentSubscriber.id,
        organizationId: currentSubscriber.organizationId,
        subscriptions,
        today: new Date(),
        subscriberStatus: currentSubscriber.status,
        hasPendingRenewal,
        seatCount: resolveOfferSeatCount(offer, seatCount),
      });
    }
    return resolveRenewalStrategy({
      subscriberId: currentSubscriber.id,
      subscriptions,
      today: new Date(),
      subscriberStatus: currentSubscriber.status,
      hasPendingRenewal,
      billingScope: "individual",
    });
  }, [
    currentSubscriber,
    hasPendingRenewal,
    isOrganizationBilling,
    offer,
    seatCount,
    subscriptions,
  ]);

  const [method, setMethod] = useState<string>(PAYMENT_METHODS[0]?.id ?? "om");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<{ endDate: string } | null>(null);
  const [pendingPayment, setPendingPayment] = useState<{
    intent: RenewalIntent;
    transaction: PaymentTransaction;
  } | null>(null);

  const [phone, setPhone] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");

  // Si la méthode active est désactivée par l'admin, basculer.
  useEffect(() => {
    if (PAYMENT_METHODS.length === 0) return;
    if (!PAYMENT_METHODS.some((m) => m.id === method)) {
      setMethod(PAYMENT_METHODS[0].id);
    }
  }, [PAYMENT_METHODS, method]);

  async function handlePay() {
    if (!offer) {
      toast.error("Offre introuvable.");
      return;
    }
    if (!currentSubscriber) {
      toast.error("Session expirée. Veuillez vous reconnecter.");
      return;
    }
    if (renewalStrategy?.mode === "blocked") {
      toast.error(
        renewalStrategy.blockedReason === "subscriber_suspended"
          ? "Compte suspendu : contactez le support pour réactiver votre abonnement."
          : renewalStrategy.blockedReason === "renewal_too_early"
            ? `Renouvellement possible à partir du ${renewalStrategy.eligibleRenewalDate}.`
            : renewalStrategy.blockedReason === "renewal_pending"
              ? "Un réabonnement est déjà en cours de vérification."
              : "Abonnement en cours suspendu : contactez le support."
      );
      return;
    }

    if (method === "om" || method === "momo") {
      if (phone.length < 9) {
        toast.error("Numéro de téléphone invalide.");
        return;
      }
    } else {
      if (cardNumber.replace(/\s/g, "").length < 16) {
        toast.error("Numéro de carte invalide.");
        return;
      }
      if (cardExpiry.length < 5) {
        toast.error("Date d'expiration invalide.");
        return;
      }
      if (cardCvv.length < 3) {
        toast.error("CVV invalide.");
        return;
      }
    }

    setLoading(true);

    const useTransactionalRenewal =
      settings.renewalV2Enabled === true && settings.paymentTransactionsEnabled === true;

    if (useTransactionalRenewal) {
      try {
        const intent = await apiRenewalIntents.start({
          subscriberId: currentSubscriber.id,
          offerId: offer.id,
          sourceChannel: "web",
          billingScope: isOrganizationBilling ? "organization" : "individual",
          organizationId: isOrganizationBilling
            ? currentSubscriber.organizationId ?? undefined
            : undefined,
          seatCount: isOrganizationBilling
            ? resolveOfferSeatCount(offer, seatCount)
            : undefined,
        });
        const transaction = await apiRenewalIntents.initiatePayment(intent.id, {
          method: method as PaymentTransaction["method"],
          provider:
            method === "momo"
              ? "mtn_momo"
              : method === "om"
                ? "orange_money"
                : "stripe",
          phoneNumber: method === "om" || method === "momo" ? `+237${phone}` : undefined,
          idempotencyKey: `${currentSubscriber.id}:${offer.id}:${method}:${phone || "card"}`,
        });

        await persistEntity("notifications", "create", {
          subscriberId: currentSubscriber.id,
          title: "Paiement en attente",
          message: `Votre paiement ${transaction.internalReference} est en cours de confirmation. Votre abonnement sera activé après validation.`,
          notificationType: "info",
          date: formatDateTime(new Date()),
          read: false,
        });

        await refreshData();
        setPendingPayment({ intent, transaction });
      } catch (error) {
        console.error("[OfferPayment/transactional]", error);
        toast.error(
          error instanceof Error
            ? error.message
            : "Impossible d'initialiser le paiement Mobile Money."
        );
      } finally {
        setLoading(false);
      }
      return;
    }

    // Parcours historique conservé tant que le nouveau paiement transactionnel
    // n'est pas activé dans les paramètres de plateforme.
    await new Promise((resolve) => setTimeout(resolve, 3000));

    // Use the strategy-resolved start date: chains the new subscription
    // after the current one if active, otherwise starts today.
    const startDate = renewalStrategy?.startDate || formatFrDate(new Date());
    const endDate = addMonthsToDate(startDate, offer.durationMonths);
    const paymentStatus = "Payée" as const;
    const computedStatus = resolveSubscriptionStatus({
      startDate,
      endDate,
      paymentStatus,
    });
    const methodLabel =
      method === "om"
        ? "Orange Money"
        : method === "momo"
          ? "MTN Mobile Money"
          : "Carte bancaire";

    try {
      const orgSeats = isOrganizationBilling
        ? resolveOfferSeatCount(offer, seatCount)
        : undefined;
      const legacyAmount = displayPricing.amount;
      const newSubscription = await persistEntity("subscriptions", "create", {
        subscriberId: currentSubscriber.id,
        subscriberName: isOrganizationBilling ? organizationName : currentSubscriber.name,
        offerId: offer.id,
        offer: offer.duration,
        startDate,
        endDate,
        status: computedStatus,
        amount: legacyAmount,
        paymentMethod: methodLabel,
        billingScope: isOrganizationBilling ? "organization" : "individual",
        organizationId: isOrganizationBilling
          ? currentSubscriber.organizationId
          : null,
        seatCount: orgSeats,
      });

      // When stacking onto an active subscription, keep the active offer/status
      // on the subscriber profile but extend the expiry to the new endDate.
      // When starting fresh, activate immediately.
      const isStacking = renewalStrategy?.mode === "stack";
      if (!isOrganizationBilling) {
        await persistEntity(
          "subscribers",
          "update",
          {
            status: isStacking
              ? currentSubscriber.status
              : computedStatus === "actif"
                ? "actif"
                : currentSubscriber.status,
            subscription: isStacking
              ? currentSubscriber.subscription
              : offer.duration,
            expiry: endDate,
          },
          currentSubscriber.id
        );
      }

      await persistEntity("invoices", "create", {
        reference: getNextInvoiceId(invoices),
        subscriberId: currentSubscriber.id,
        subscriptionId: newSubscription?.id || "",
        organizationId: isOrganizationBilling
          ? currentSubscriber.organizationId
          : null,
        date: startDate,
        period: `${startDate} - ${endDate}`,
        amount: legacyAmount,
        status: paymentStatus,
      });

      await persistEntity("notifications", "create", {
        subscriberId: currentSubscriber.id,
        title: isStacking ? "Réabonnement enregistré" : "Abonnement activé",
        message: isStacking
          ? `Votre prochain abonnement (${offer.duration}) prendra effet le ${startDate} et restera valide jusqu'au ${endDate}.`
          : `Votre formule ${offer.duration} est active jusqu'au ${endDate}.`,
        notificationType: "success",
        date: formatDateTime(new Date()),
        read: false,
      });

      await persistEntity("activityLogs", "create", {
        actor: `${currentSubscriber.name} (Abonné)`,
        action: "Souscription d'une formule",
        target: `${offer.name} jusqu'au ${endDate} via ${methodLabel}`,
        date: formatDateTime(new Date()),
        ip: "154.72.xxx.xxx",
      });

      if (settings.notifications?.paymentConfirmation !== false) {
        try {
          await sendSubscriberNotificationRequest({
            to: currentSubscriber.email,
            subscriberName: currentSubscriber.name,
            subject: "Abonnement activé",
            body: `Votre formule ${offer.duration} est active jusqu'au ${endDate}. Merci de votre confiance!`,
            context: {
              platformName: settings.platformName || "Cameroon Tribune",
              expiryDate: endDate,
              subscriptionLabel: offer.name,
            },
          });
        } catch (emailError: unknown) {
          const msg = emailError instanceof Error ? emailError.message : String(emailError);
          console.warn("[OfferPayment] Failed to send confirmation email:", msg);
        }
      }

      await refreshData();
      setSuccess({ endDate });
    } catch (error) {
      console.error("[OfferPayment]", error);
      toast.error("Erreur lors de l'activation de votre abonnement.");
    } finally {
      setLoading(false);
    }
  }

  if (!offer && !success) {
    return (
      <div className="flex flex-col h-[70vh] items-center justify-center gap-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm font-medium text-muted-foreground">
          Préparation de votre paiement...
        </p>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center py-12 px-4">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
          <Card className="max-w-md w-full text-center p-12 shadow-2xl shadow-emerald-500/10 border-none rounded-[2.5rem] bg-white">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
            >
              <div className="mx-auto h-28 w-28 bg-emerald-50 rounded-full flex items-center justify-center mb-8">
                <CheckCircle2 className="h-14 w-14 text-emerald-500" />
              </div>
            </motion.div>
            <h2 className="text-4xl font-black text-slate-900 mb-4 tracking-tight">
              Bienvenue à bord !
            </h2>
            <p className="text-slate-500 mb-3 text-lg leading-relaxed px-4">
              Votre formule <span className="text-slate-900 font-bold">&laquo; {offer?.name} &raquo;</span> est désormais active.
            </p>
            <p className="text-slate-500 mb-10 text-sm leading-relaxed px-4">
              Accès illimité jusqu&apos;au <span className="text-slate-900 font-bold">{success.endDate}</span>.
            </p>
            <div className="space-y-3">
              <Button
                onClick={() => router.push("/espace-abonne/abonnement")}
                className="bg-emerald-600 hover:bg-emerald-700 w-full font-bold h-16 rounded-2xl text-lg shadow-xl shadow-emerald-200 border-none"
              >
                Voir mon abonnement
              </Button>
              <Button
                variant="ghost"
                onClick={() => router.push("/espace-abonne/kiosque")}
                className="text-slate-400 font-bold hover:text-emerald-600 transition-colors"
              >
                Découvrir le kiosque
              </Button>
            </div>
          </Card>
        </motion.div>
      </div>
    );
  }

  if (pendingPayment) {
    const paymentName =
      pendingPayment.transaction.method === "om"
        ? "Orange Money"
        : pendingPayment.transaction.method === "momo"
          ? "MTN MoMo"
          : "Carte bancaire";

    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center py-12 px-4">
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
          <Card className="max-w-lg w-full p-10 shadow-2xl shadow-amber-500/10 border-none rounded-[2.5rem] bg-white">
            <div className="mx-auto h-24 w-24 bg-amber-50 rounded-full flex items-center justify-center mb-8">
              <Clock className="h-12 w-12 text-amber-500" />
            </div>
            <h2 className="text-3xl font-black text-slate-900 mb-4 text-center tracking-tight">
              Paiement en attente
            </h2>
            <p className="text-slate-500 mb-8 text-center leading-relaxed">
              Confirmez la demande sur votre téléphone. Si votre compte est débité,
              l&apos;administration pourra valider la transaction avec la référence ci-dessous.
            </p>
            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-5 space-y-3 mb-8">
              <div className="flex justify-between gap-4 text-sm">
                <span className="font-bold text-slate-400">Référence</span>
                <span className="font-black text-slate-900 text-right">
                  {pendingPayment.transaction.internalReference}
                </span>
              </div>
              <div className="flex justify-between gap-4 text-sm">
                <span className="font-bold text-slate-400">Montant</span>
                <span className="font-black text-slate-900">{pendingPayment.intent.amount}</span>
              </div>
              <div className="flex justify-between gap-4 text-sm">
                <span className="font-bold text-slate-400">Moyen</span>
                <span className="font-black text-slate-900">{paymentName}</span>
              </div>
            </div>
            <div className="space-y-3">
              <Button
                onClick={async () => {
                  await refreshData();
                  router.push("/espace-abonne/abonnement");
                }}
                className="bg-primary hover:bg-primary/90 w-full font-bold h-14 rounded-2xl border-none"
              >
                Suivre mon abonnement
              </Button>
              <Button
                variant="ghost"
                onClick={() => router.push("/espace-abonne/facturation")}
                className="w-full font-bold text-slate-500"
              >
                Voir mes paiements
              </Button>
            </div>
          </Card>
        </motion.div>
      </div>
    );
  }

  if (!offer) return null;

  const visuals = offerVisuals(offer);
  const VisualIcon = visuals.icon;

  return (
    <div className="min-h-screen bg-[#fafaf9]">
      {/* ── Header ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex items-center justify-between">
        <button
          onClick={() => router.back()}
          className="flex items-center text-sm font-black text-slate-400 hover:text-primary transition-all group"
        >
          <div className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center mr-4 group-hover:scale-110 transition-transform">
            <ArrowLeft className="h-5 w-5" />
          </div>
          RETOUR AUX FORMULES
        </button>
        <div className="flex items-center gap-2 text-slate-400 font-bold text-xs uppercase tracking-[0.2em]">
          <ShieldCheck className="h-4 w-4 text-emerald-500" /> TRANSACTION SÉCURISÉE
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20">
        <div className="flex flex-col lg:flex-row gap-8 lg:gap-12 items-start">
          {/* ── Left Column: Payment Process ── */}
          <div className="flex-1 w-full order-2 lg:order-1">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black mb-4 text-slate-900 tracking-tighter">
              Activez votre abonnement
            </h1>
            <p className="text-slate-500 mb-8 text-lg font-medium max-w-xl">
              Choisissez votre moyen de paiement sécurisé pour profiter de Cameroon Tribune
              pendant {offer.duration.toLowerCase()}.
            </p>

            {canBillOrganization && (
              <div className="mb-10 rounded-2xl border-2 border-slate-200 bg-white p-5">
                <div className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-500 mb-4">
                  Facturation
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setBillingScope("individual")}
                    className={`rounded-xl border-2 p-4 text-left transition-all ${
                      billingScope === "individual"
                        ? "border-primary bg-primary/5"
                        : "border-slate-100 hover:border-slate-200"
                    }`}
                  >
                    <div className="font-black text-slate-900">Personnel</div>
                    <p className="mt-1 text-xs font-medium text-slate-500">
                      Abonnement lié à votre compte individuel.
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillingScope("organization")}
                    className={`rounded-xl border-2 p-4 text-left transition-all ${
                      billingScope === "organization"
                        ? "border-primary bg-primary/5"
                        : "border-slate-100 hover:border-slate-200"
                    }`}
                  >
                    <div className="font-black text-slate-900">Organisation</div>
                    <p className="mt-1 text-xs font-medium text-slate-500">
                      {organizationName} — pack multi-sièges.
                    </p>
                  </button>
                </div>
                {isOrganizationBilling && (
                  <div className="mt-4">
                    <label className="block text-[11px] font-black uppercase tracking-[0.2em] mb-2 text-slate-400">
                      Nombre de sièges
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={offer.maxSeats && offer.maxSeats > 0 ? offer.maxSeats : 500}
                      value={seatCount}
                      onChange={(event) =>
                        setSeatCount(
                          resolveOfferSeatCount(offer, Number(event.target.value) || 1)
                        )
                      }
                      className="w-full max-w-[160px] rounded-xl border-2 border-slate-100 bg-slate-50 px-4 py-2 font-bold text-slate-900"
                    />
                  </div>
                )}
              </div>
            )}

            {renewalStrategy?.mode === "stack" && renewalStrategy.anchorEndDate && (
              <div className="mb-10 rounded-2xl border-2 border-sky-200 bg-sky-50 p-5 text-sky-900">
                <div className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-5 w-5 shrink-0 text-sky-600" />
                  <div>
                    <div className="text-[11px] font-black uppercase tracking-[0.2em] text-sky-700">
                      Réabonnement par enchaînement
                    </div>
                    <p className="mt-2 text-sm font-semibold leading-relaxed">
                      Votre abonnement actuel reste valide jusqu&apos;au{" "}
                      <span className="font-black">{renewalStrategy.anchorEndDate}</span>.
                      Cette nouvelle période sera ajoutée automatiquement et démarrera
                      le <span className="font-black">{renewalStrategy.startDate}</span>.
                      Aucun jour ne sera perdu.
                    </p>
                  </div>
                </div>
              </div>
            )}
            {renewalStrategy?.mode === "blocked" && (
              <div className="mb-10 rounded-2xl border-2 border-rose-200 bg-rose-50 p-5 text-rose-900">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                  <div>
                    <div className="text-[11px] font-black uppercase tracking-[0.2em] text-rose-700">
                      Opération bloquée
                    </div>
                    <p className="mt-2 text-sm font-semibold leading-relaxed">
                      {renewalStrategy.blockedReason === "subscriber_suspended"
                        ? "Votre compte est actuellement suspendu. Contactez le support pour réactiver vos accès avant tout renouvellement."
                        : renewalStrategy.blockedReason === "renewal_too_early"
                          ? `Votre abonnement est encore trop loin de son expiration. Le renouvellement sera possible à partir du ${renewalStrategy.eligibleRenewalDate}.`
                          : renewalStrategy.blockedReason === "renewal_pending"
                            ? "Un réabonnement est déjà en cours de vérification. Vous serez notifié après validation."
                            : "Votre abonnement en cours est suspendu. Contactez le support avant tout renouvellement."}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}>
              <h3 className="text-xl font-black mb-6 text-slate-900 flex items-center uppercase tracking-widest text-[12px]">
                <span className="w-8 h-8 rounded-xl bg-primary text-white text-[14px] flex items-center justify-center mr-4 shadow-lg shadow-primary/30 font-black">
                  1
                </span>
                Moyen de paiement
              </h3>

              <div
                className={`grid gap-3 sm:gap-6 mb-10 sm:mb-12 ${PAYMENT_METHODS.length === 1
                    ? "grid-cols-1"
                    : PAYMENT_METHODS.length === 2
                      ? "grid-cols-2"
                      : "grid-cols-3"
                  }`}
              >
                {PAYMENT_METHODS.map((pm) => {
                  const isActive = method === pm.id;
                  return (
                    <button
                      key={pm.id}
                      onClick={() => setMethod(pm.id)}
                      className={`group relative flex flex-col items-center justify-center p-2 sm:p-4 rounded-2xl sm:rounded-[2rem] border transition-all duration-300 ${isActive
                          ? "bg-white shadow-2xl shadow-slate-200 ring-1 ring-slate-100"
                          : "border-transparent bg-slate-100/50 hover:bg-white hover:border-slate-200"
                        }`}
                      style={isActive ? { borderColor: pm.color } : {}}
                    >
                      <div className="relative h-8 w-8 sm:h-10 sm:w-10 mb-2 sm:mb-3 drop-shadow-sm transition-transform group-hover:scale-110">
                        <img
                          src={pm.logoUri}
                          alt={pm.name}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <span
                        className={`text-[11px] sm:text-[13px] font-black tracking-tighter ${isActive ? "" : "text-slate-400"
                          }`}
                        style={isActive ? { color: pm.color } : {}}
                      >
                        {pm.name}
                      </span>
                      {isActive && (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          className="absolute -top-3 -right-3 w-8 h-8 rounded-full flex items-center justify-center text-white border-4 border-white shadow-xl"
                          style={{ backgroundColor: pm.color }}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                        </motion.div>
                      )}
                    </button>
                  );
                })}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <h3 className="text-xl font-black mb-6 text-slate-900 flex items-center uppercase tracking-widest text-[12px]">
                <span className="w-8 h-8 rounded-xl bg-primary text-white text-[14px] flex items-center justify-center mr-4 shadow-lg shadow-primary/30 font-black">
                  2
                </span>
                Informations {method === "card" ? "Bancaires" : "Mobile Money"}
              </h3>

              <div className="bg-white p-6 sm:p-10 rounded-2xl sm:rounded-[2.5rem] shadow-xl shadow-slate-200/50 mb-10 sm:mb-12 border border-slate-100">
                {method === "om" || method === "momo" ? (
                  <div className="space-y-6">
                    <div>
                      <label className="block text-[11px] font-black uppercase tracking-[0.2em] mb-4 text-slate-400">
                        Numéro de téléphone affilié
                      </label>
                      <div className="flex bg-slate-50 border-2 border-slate-100 rounded-xl overflow-hidden focus-within:bg-white focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/5 transition-all">
                        <div className="bg-slate-100 px-5 py-3 text-slate-900 font-bold border-r border-slate-200 flex items-center text-sm">
                          <img
                            src="https://flagcdn.com/w40/cm.png"
                            alt="CM"
                            style={{ width: 22, height: 14 }}
                            className="mr-2 rounded-sm shadow-sm"
                          />
                          +237
                        </div>
                        <input
                          type="text"
                          placeholder="6XX XX XX XX"
                          className="flex-1 px-5 py-3 bg-transparent outline-none font-bold text-base text-slate-900 tracking-wider placeholder:text-slate-300"
                          value={phone}
                          onChange={(e) =>
                            setPhone(e.target.value.replace(/[^0-9]/g, ""))
                          }
                          maxLength={9}
                        />
                      </div>
                    </div>
                    <div className="p-5 bg-blue-50/50 rounded-2xl border border-blue-100 flex items-center">
                      <div className="w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center mr-4 shrink-0">
                        <CheckCircle2 className="h-3 w-3 text-white" />
                      </div>
                      <p className="text-[13px] text-blue-700 font-bold leading-snug">
                        Une invitation de confirmation apparaîtra sur votre mobile{" "}
                        {method === "om" ? "Orange" : "MTN"} dès validation.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-8">
                    <div>
                      <label className="block text-[11px] font-black uppercase tracking-[0.2em] mb-4 text-slate-400">
                        Numéro de la carte
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          placeholder="0000 0000 0000 0000"
                          className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-5 py-3 outline-none font-bold text-base tracking-wider text-slate-900 focus:bg-white focus:border-primary focus:ring-4 focus:ring-primary/5 transition-all pl-14 placeholder:text-slate-300"
                          value={cardNumber}
                          onChange={(e) =>
                            setCardNumber(
                              e.target.value
                                .replace(/[^0-9\s]/g, "")
                                .replace(/(.{4})/g, "$1 ")
                                .trim()
                            )
                          }
                          maxLength={19}
                        />
                        <CreditCard className="absolute left-5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-300" />
                      </div>
                    </div>

                    <div className="flex gap-8">
                      <div className="flex-[2]">
                        <label className="block text-[11px] font-black uppercase tracking-[0.2em] mb-4 text-slate-400">
                          Expiration
                        </label>
                        <input
                          type="text"
                          placeholder="MM / YY"
                          className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-5 py-3 outline-none font-bold text-base text-center tracking-wider text-slate-900 focus:bg-white focus:border-primary focus:ring-4 focus:ring-primary/5 transition-all placeholder:text-slate-300"
                          value={cardExpiry}
                          onChange={(e) => {
                            let val = e.target.value.replace(/[^0-9/]/g, "");
                            if (val.length === 2 && !val.includes("/")) val += "/";
                            setCardExpiry(val);
                          }}
                          maxLength={5}
                        />
                      </div>
                      <div className="flex-1">
                        <label className="block text-[11px] font-black uppercase tracking-[0.2em] mb-4 text-slate-400">
                          CVV
                        </label>
                        <input
                          type="password"
                          placeholder="•••"
                          className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl px-5 py-3 outline-none font-bold text-base text-center tracking-widest text-slate-900 focus:bg-white focus:border-primary focus:ring-4 focus:ring-primary/5 transition-all placeholder:text-slate-300"
                          value={cardCvv}
                          onChange={(e) =>
                            setCardCvv(e.target.value.replace(/[^0-9]/g, ""))
                          }
                          maxLength={4}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>

            <Button
              onClick={handlePay}
              disabled={loading || renewalStrategy?.mode === "blocked"}
              className="w-full h-12 sm:h-14 text-sm sm:text-base font-bold rounded-xl sm:rounded-2xl shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all active:scale-[0.98] bg-primary border-none text-white tracking-tight"
            >
              {loading ? (
                <div className="flex items-center gap-3">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>Activation Sécurisée...</span>
                </div>
              ) : (
                `ACTIVER MON ABONNEMENT (${displayPricing.amount})`
              )}
            </Button>

            <div className="mt-8 flex items-center justify-center gap-6 opacity-40">
              <div className="h-px bg-slate-300 flex-1" />
              <div className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 whitespace-nowrap">
                Certifié PCI-DSS Level 1
              </div>
              <div className="h-px bg-slate-300 flex-1" />
            </div>
          </div>

          {/* ── Right Column: Subscription Sidebar ── */}
          <div className="w-full lg:w-[400px] order-1 lg:order-2 lg:sticky lg:top-12">
            <div className="bg-white rounded-2xl sm:rounded-[2.5rem] p-6 sm:p-10 shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden relative">
              <h2 className="text-sm font-black tracking-[0.3em] uppercase text-primary mb-8 sm:mb-10">
                Votre Formule
              </h2>

              <div className="flex gap-5 sm:gap-6 mb-8 sm:mb-10 items-start">
                <div
                  className={`relative h-24 w-24 sm:h-28 sm:w-28 rounded-2xl bg-gradient-to-br ${visuals.gradient} shrink-0 flex items-center justify-center shadow-lg`}
                  style={{ boxShadow: `0 10px 30px -10px ${visuals.ringColor}66` }}
                >
                  <VisualIcon className="h-12 w-12 text-white drop-shadow" />
                </div>
                <div className="pt-1 sm:pt-2 min-w-0">
                  <div
                    className="inline-flex items-center px-2.5 py-0.5 text-[10px] font-black rounded-full uppercase tracking-widest text-white mb-2"
                    style={{ backgroundColor: visuals.ringColor }}
                  >
                    {visuals.tone}
                  </div>
                  <h3 className="text-lg sm:text-xl font-black leading-tight tracking-tight text-slate-900 truncate">
                    {offer.name}
                  </h3>
                  <p className="text-sm text-slate-400 font-bold mt-1 flex items-center gap-1.5">
                    <CalendarRange className="h-3.5 w-3.5" /> {offer.duration}
                  </p>
                </div>
              </div>

              {offer.description && (
                <p className="text-sm text-slate-500 leading-relaxed mb-8 italic">
                  &laquo; {offer.description} &raquo;
                </p>
              )}

              <ul className="space-y-3 mb-10 sm:mb-12">
                {OFFER_FEATURES.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5 text-sm">
                    <div className="w-5 h-5 rounded-full bg-emerald-50 flex items-center justify-center shrink-0 mt-0.5">
                      <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                    </div>
                    <span className="text-slate-700 font-medium">{feature}</span>
                  </li>
                ))}
              </ul>

              <div className="space-y-4 sm:space-y-5 mb-10 sm:mb-12">
                <div className="flex justify-between text-sm font-bold text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" /> Durée
                  </span>
                  <span className="text-slate-900">{offer.duration}</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <Newspaper className="h-3.5 w-3.5" /> Toutes éditions
                  </span>
                  <span className="text-slate-900">Incluses</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <Zap className="h-3.5 w-3.5" /> Activation
                  </span>
                  <span className="text-slate-900">Immédiate</span>
                </div>
                <div className="h-px bg-slate-100 w-full" />
                <div className="flex justify-between items-end pt-4">
                  <div className="space-y-1">
                    <span className="text-[10px] font-black text-primary uppercase tracking-[0.3em]">
                      Total Tax Inc.
                    </span>
                    <div className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tighter">
                      {displayPricing.amount}
                    </div>
                    {isOrganizationBilling && (
                      <p className="text-xs font-bold text-slate-400 mt-1">
                        {resolveOfferSeatCount(offer, seatCount)} siège
                        {resolveOfferSeatCount(offer, seatCount) > 1 ? "s" : ""}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="p-5 sm:p-6 bg-slate-50 rounded-2xl sm:rounded-3xl border border-slate-100">
                <p className="text-xs text-slate-500 font-bold leading-relaxed">
                  Aucun prélèvement automatique. Votre abonnement reste valide jusqu&apos;à
                  son terme et vous décidez librement de son renouvellement.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
