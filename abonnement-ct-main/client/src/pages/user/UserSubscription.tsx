import { motion } from "framer-motion";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useApp } from "@/contexts/AppContext";
import {
  addMonthsToDate,
  formatDateTime,
  formatFrDate,
  getNextInvoiceId,
  getNextNumericId,
  parseFrDate,
  prependActivityLog,
} from "@/lib/data";

export default function UserSubscription() {
  const {
    offers,
    currentSubscriber,
    currentSubscription,
    setData,
    setUserSection,
  } = useApp();
  const expiryInDays = currentSubscription
    ? Math.ceil((parseFrDate(currentSubscription.endDate).getTime() - Date.now()) / 86400000)
    : null;
  const renewalMessage =
    expiryInDays === null
      ? "Aucune offre active n'est rattachee a ce compte."
      : expiryInDays <= 7
        ? `Votre acces expire dans ${Math.max(expiryInDays, 0)} jour(s). Un renouvellement est recommande immediatement.`
        : `Votre abonnement reste actif pour encore ${expiryInDays} jour(s).`;

  function handleRenew(offerId: number) {
    if (!currentSubscriber) {
      return;
    }

    const offer = offers.find((entry) => entry.id === offerId);
    if (!offer) {
      toast.error("Offre introuvable.");
      return;
    }

    const startDate = formatFrDate(new Date());
    const endDate = addMonthsToDate(startDate, offer.durationMonths);
    setData((previous) => {
      const nextSubscriptionId = getNextNumericId(previous.subscriptions);
      return {
        ...previous,
        subscribers: previous.subscribers.map((subscriber) =>
          subscriber.id === currentSubscriber.id
            ? {
              ...subscriber,
              status: "actif",
              subscription: offer.duration,
              expiry: endDate,
            }
            : subscriber
        ),
        subscriptions: [
          {
            id: nextSubscriptionId,
            subscriberId: currentSubscriber.id,
            subscriberName: currentSubscriber.name,
            offerId: offer.id,
            offer: offer.duration,
            startDate,
            endDate,
            status: "actif",
            amount: offer.price,
            paymentMethod: "Paiement en ligne",
          },
          ...previous.subscriptions,
        ],
        invoices: [
          {
            id: getNextInvoiceId(previous.invoices),
            subscriberId: currentSubscriber.id,
            subscriptionId: nextSubscriptionId,
            date: startDate,
            period: `${startDate} - ${endDate}`,
            amount: offer.price,
            status: "Payée",
          },
          ...previous.invoices,
        ],
        notifications: [
          {
            id: getNextNumericId(previous.notifications),
            subscriberId: currentSubscriber.id,
            title: "Abonnement renouvele",
            message: `Votre formule ${offer.duration} est active jusqu'au ${endDate}.`,
            type: "success",
            date: formatDateTime(new Date()),
            read: false,
          },
          ...previous.notifications,
        ],
        activityLogs: prependActivityLog(previous.activityLogs, {
          actor: `${currentSubscriber.name} (Abonne)`,
          action: "Renouvellement abonnement",
          target: `${offer.name} jusqu'au ${endDate}`,
          date: formatDateTime(new Date()),
          ip: "154.72.xxx.xxx",
        }),
      };
    });

    toast.success(`Votre offre ${offer.name} a ete activee.`);
  }

  return (
    <div className="max-w-3xl space-y-6">
      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="border-ct-green/20 bg-ct-green/[0.02]">
          <CardContent className="p-6">
            <div className="mb-5 flex items-start justify-between">
              <div>
                <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-ct-green">
                  Abonnement actuel
                </div>
                <div className="text-2xl font-bold text-foreground">
                  {currentSubscription ? `Cameroon Tribune - ${currentSubscription.offer}` : "Aucune offre active"}
                </div>
              </div>
              <span
                className={`rounded-full border px-3 py-1.5 text-xs font-bold ${currentSubscription?.status === "actif"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-amber-200 bg-amber-50 text-amber-700"
                  }`}
              >
                {currentSubscription?.status || "A verifier"}
              </span>
            </div>
            <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {[
                {
                  label: "Date de debut",
                  value: currentSubscription?.startDate || "-",
                  icon: Calendar,
                },
                {
                  label: "Date d'expiration",
                  value: currentSubscription?.endDate || "-",
                  icon: Clock,
                },
                {
                  label: "Montant",
                  value: currentSubscription?.amount || "-",
                  icon: CreditCard,
                },
                {
                  label: "Mode de paiement",
                  value: currentSubscription?.paymentMethod || "-",
                  icon: CheckCircle2,
                },
              ].map((item) => (
                <div key={item.label}>
                  <div className="mb-1 flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                    <item.icon className="h-3 w-3" />
                    {item.label}
                  </div>
                  <div className="text-sm font-semibold text-foreground">{item.value}</div>
                </div>
              ))}
            </div>
            <div className="mb-6 rounded-2xl border border-border bg-white/80 p-4">
              <div className="mb-1 text-sm font-semibold text-foreground">Lecture de votre situation</div>
              <p className="text-sm text-muted-foreground">{renewalMessage}</p>
            </div>
            <div className="flex gap-3">
              <Button
                className="gap-2 bg-ct-green font-semibold text-white hover:bg-ct-green-light"
                onClick={() => handleRenew(currentSubscription?.offerId || offers[0]?.id || 1)}
              >
                Renouveler
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button variant="outline" className="font-medium" onClick={() => setUserSection("billing")}>
                Historique
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <Card className="border-border/60">
        <CardContent className="p-5">
          <h3 className="mb-4 text-base font-bold text-foreground">Parcours de renouvellement</h3>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {[
              {
                title: "1. Choisir l'offre",
                text: "Selectionnez la duree adaptee a votre usage ou conservez la formule actuelle.",
              },
              {
                title: "2. Valider le recapitulatif",
                text: "Le systeme recalcule automatiquement les dates, le montant et la facture associee.",
              },
              {
                title: "3. Continuer sans coupure",
                text: "Une confirmation est ajoutee a votre espace et une facture est disponible en facturation.",
              },
            ].map((step) => (
              <div key={step.title} className="rounded-2xl border border-border bg-secondary/30 p-4">
                <div className="text-sm font-semibold text-foreground">{step.title}</div>
                <p className="mt-1 text-sm text-muted-foreground">{step.text}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div>
        <h3 className="mb-4 text-lg font-bold text-foreground">Offres disponibles</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {offers.map((offer, index) => (
            <motion.div
              key={offer.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + index * 0.05 }}
            >
              <Card className={`border-border/60 ${offer.durationMonths === 12 ? "border-ct-gold/40 ring-1 ring-ct-gold/20" : ""}`}>
                <CardContent className="p-5">
                  {offer.durationMonths === 12 && (
                    <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-ct-gold">
                      Recommande
                    </div>
                  )}
                  <div className="mb-1 text-lg font-bold text-foreground">{offer.name}</div>
                  <div className="mb-1 text-2xl font-bold text-ct-green">{offer.price}</div>
                  <div className="mb-4 text-xs text-muted-foreground">{offer.description}</div>
                  <Button
                    variant={offer.durationMonths === 12 ? "default" : "outline"}
                    className={`w-full font-semibold ${offer.durationMonths === 12 ? "bg-ct-gold text-ct-green-dark hover:bg-ct-gold-light" : ""
                      }`}
                    onClick={() => handleRenew(offer.id)}
                  >
                    Choisir cette offre
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
