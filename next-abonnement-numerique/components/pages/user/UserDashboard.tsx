"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bell,
  BookOpen,
  Calendar,
  Clock,
  Coffee,
  CreditCard,
  Eye,
  Monitor,
  Newspaper,
  Search,
  ShoppingCart,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useApp } from "@/contexts/AppContext";
import { ASSETS, formatFrDate, getNextInvoiceId, parseFrDate } from "@/lib/data";
import DeviceBlockedBanner from "@/components/pages/user/DeviceBlockedBanner";
import { getCtBaseUrl } from "@/lib/ct-links";
import {
  resolveSubscriberEntitlements,
} from "@/lib/subscriber-hub";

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

export default function UserDashboard() {
  const {
    editions,
    editionTypes,
    currentSubscriber,
    currentSubscription,
    currentSubscriberId,
    subscriptions,
    offers,
    organizations,
    currentInvoices,
    currentDevices,
    currentNotifications,
    settings,
    setReadingEdition,
    persistEntity,
    deviceLimitBlocked,
    setUserSection,
  } = useApp();
  const router = useRouter();
  const activeTypeCodes = new Set(
    editionTypes.filter((type) => type.active).map((type) => type.code)
  );
  const readablePublishedEditions = editions.filter(
    (edition) =>
      !edition.deletedAt &&
      edition.status === "published" &&
      activeTypeCodes.has(edition.type) &&
      (edition.processingStatus === "ready" || Boolean(edition.pdfUrl))
  );
  const todayLabel = formatFrDate(new Date());
  const todayDayOfWeek = new Date().getDay(); // 0=Sun, 6=Sat
  const isWeekend = todayDayOfWeek === 0 || todayDayOfWeek === 6;
  const hasTodayEdition = readablePublishedEditions.some((e) => e.date === todayLabel);
  const todayEdition = readablePublishedEditions.find((e) => e.date === todayLabel) ?? readablePublishedEditions[0] ?? null;
  const recentEditions = readablePublishedEditions
    .filter((edition) => !todayEdition || edition.id !== todayEdition.id)
    .slice(0, 4);
  const canRead = currentSubscriber?.status === "actif" && currentSubscription?.status === "actif";
  const unreadCount = currentNotifications.filter((item) => !item.read).length;
  const deviceUsage = settings.deviceLimit === 0 ? 0 : Math.round((currentDevices.length / settings.deviceLimit) * 100);
  const daysUntilExpiry = currentSubscription
    ? Math.ceil((parseFrDate(currentSubscription.endDate).getTime() - Date.now()) / 86400000)
    : null;
  const subscriptionTone =
    daysUntilExpiry !== null && daysUntilExpiry <= 7
      ? "border-amber-200 bg-amber-50 text-amber-700"
      : "border-emerald-200 bg-emerald-50 text-emerald-700";

  const currentOffer = useMemo(
    () =>
      offers.find(
        (offer) =>
          offer.id === currentSubscription?.offerId ||
          offer.name === currentSubscription?.offer
      ) ?? null,
    [offers, currentSubscription]
  );

  const organization = useMemo(() => {
    const orgId = currentSubscriber?.organizationId;
    if (!orgId) return null;
    return organizations.find((org) => org.id === orgId) ?? null;
  }, [currentSubscriber?.organizationId, organizations]);

  const entitlements = useMemo(
    () =>
      resolveSubscriberEntitlements({
        subscription: currentSubscription,
        offer: currentOffer,
        invoices: currentInvoices,
      }),
    [currentSubscription, currentOffer, currentInvoices]
  );

  function canReadEdition(editionDate: string, editionId: string): boolean {
    if (!currentSubscriberId) return false;
    const hasPeriodAccess = subscriptions
      .filter((sub) => sub.subscriberId === currentSubscriberId)
      .some((sub) => {
        if (sub.status === "suspendu" || sub.status === "en_attente") return false;
        return isDateWithinSubscriptionPeriod(editionDate, sub.startDate, sub.endDate);
      });
    const hasSinglePurchase = currentInvoices.some(
      (inv) => inv.status === "Payée" && inv.subscriptionId === `single-edition:${editionId}`
    );
    return hasPeriodAccess || hasSinglePurchase;
  }

  function hasPendingPurchase(editionId: string): boolean {
    return currentInvoices.some(
      (inv) => inv.status === "En attente" && inv.subscriptionId === `single-edition:${editionId}`
    );
  }

  async function handleSingleEditionPurchase(editionId: string) {
    if (!currentSubscriberId) {
      toast.error("Session abonné invalide.");
      return;
    }
    const edition = readablePublishedEditions.find((e) => e.id === editionId);
    if (!edition) return;
    const existing = currentInvoices.find(
      (inv) => inv.status === "Payée" && inv.subscriptionId === `single-edition:${edition.id}`
    );
    if (existing) {
      toast.info("Cette édition unique est déjà achetée.");
      return;
    }

    router.push(`/espace-abonne/paiement/${edition.id}`);
  }

  function prepareEditionReading(editionId: string) {
    router.prefetch(`/espace-abonne/lecture/${editionId}`);
    void import("@/lib/pdf-prefetch").then(({ prefetchEditionPdf }) =>
      prefetchEditionPdf(editionId)
    );
  }

  function handleOpenEdition(editionId: string) {
    void import("@/lib/pdf-prefetch").then(({ abortEditionPdfPrefetch }) =>
      abortEditionPdfPrefetch(editionId)
    );

    if (!canRead) {
      toast.error("Un abonnement actif est necessaire pour lire une edition.");
      router.push("/espace-abonne/abonnement");
      return;
    }
    if (deviceLimitBlocked) {
      toast.error(
        "Vous avez atteint le nombre maximum d'appareils. Retirez un appareil pour acceder au contenu sur celui-ci."
      );
      setUserSection("devices");
      router.push("/espace-abonne/appareils");
      return;
    }
    const edition = readablePublishedEditions.find((e) => e.id === editionId);
    if (!edition) return;
    if (!canReadEdition(edition.date, edition.id)) {
      toast.error("Cette édition n'est pas incluse dans votre période d'abonnement. Achetez l'édition unique.");
      return;
    }
    fetch(`/api/strapi/api/editions/${editionId}/view`, {
      method: "POST",
      credentials: "include",
    }).catch(() => { });
    setReadingEdition(editionId);
    router.push(`/espace-abonne/lecture/${editionId}`);
  }

  function handlePrimaryAction() {
    if (entitlements.pdfEditions && canRead) {
      router.push("/espace-abonne/kiosque");
      return;
    }
    if (entitlements.digitalArticles) {
      window.open(getCtBaseUrl(), "_blank", "noopener,noreferrer");
      return;
    }
    router.push("/espace-abonne/abonnement");
  }

  return (
    <div className="space-y-8">
      <DeviceBlockedBanner />
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative overflow-hidden rounded-2xl"
      >
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${ASSETS.dashboardBanner})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#1B4332]/95 via-[#1B4332]/80 to-[#1B4332]/40" />
        <div className="relative z-10 p-5 sm:p-8 lg:p-10">
          <div className="max-w-lg">
            <h2 className="font-serif text-xl font-bold text-white sm:text-2xl lg:text-3xl">
              Bienvenue, {currentSubscriber?.name?.split(" ")[0] || "abonne"}
            </h2>
            <p className="mb-4 mt-2 text-xs text-white/75 sm:mb-6 sm:mt-3 sm:text-sm lg:text-base">
              {organization
                ? canRead
                  ? `Licence ${organization.name} active${currentSubscription?.endDate ? ` jusqu'au ${currentSubscription.endDate}` : ""}.`
                  : `Licence organisation — activez ou renouvelez votre accès pour l'équipe.`
                : canRead
                  ? entitlements.digitalArticles && entitlements.pdfEditions
                    ? isWeekend
                      ? `Bon week-end ! Votre offre ${currentSubscription?.offer || ""} couvre les articles CT et le kiosque PDF.`
                      : `Votre offre ${currentSubscription?.offer || ""} est active jusqu'au ${currentSubscription?.endDate}.`
                    : entitlements.pdfEditions
                      ? `Kiosque PDF actif jusqu'au ${currentSubscription?.endDate}.`
                      : entitlements.digitalArticles
                        ? `Accès articles premium actif jusqu'au ${currentSubscription?.endDate}.`
                        : `Abonnement ${currentSubscription?.offer || ""} actif jusqu'au ${currentSubscription?.endDate}.`
                  : "Aucun accès actif — consultez les offres pour activer le kiosque PDF et/ou les articles premium."}
            </p>
            <Button
              onClick={handlePrimaryAction}
              className="gap-2 bg-ct-gold font-semibold text-ct-green-dark hover:bg-ct-gold-light"
            >
              {entitlements.pdfEditions && canRead
                ? "Accéder au kiosque"
                : entitlements.digitalArticles
                  ? "Voir le site CT"
                  : "Voir mon abonnement"}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </motion.div>

      {!hasTodayEdition && (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.06, duration: 0.5 }}
        >
          {isWeekend ? (
            <Card className="overflow-hidden border-blue-200/50 bg-gradient-to-br from-blue-50 to-indigo-50">
              <CardContent className="flex flex-col items-center gap-3 p-6 text-center sm:flex-row sm:gap-5 sm:text-left">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-blue-100">
                  <Coffee className="h-8 w-8 text-blue-500" />
                </div>
                <div>
                  <h3 className="mb-1 text-base font-bold text-foreground sm:text-lg">
                    Bon {todayDayOfWeek === 6 ? "samedi" : "dimanche"} !
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Le Cameroon Tribune parait du lundi au vendredi. Profitez du week-end pour decouvrir ou relire les editions de la semaine. La prochaine edition sera disponible lundi.
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="overflow-hidden border-ct-gold/30 bg-gradient-to-br from-amber-50 to-orange-50">
              <CardContent className="flex flex-col items-center gap-3 p-6 text-center sm:flex-row sm:gap-5 sm:text-left">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-ct-gold/15">
                  <Clock className="h-8 w-8 text-ct-gold" />
                </div>
                <div>
                  <h3 className="mb-1 text-base font-bold text-foreground sm:text-lg">
                    L&apos;edition du jour n&apos;est pas encore disponible
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    L&apos;edition du {todayLabel} est en cours de preparation. Elle sera mise en ligne prochainement. Consultez en attendant les editions precedentes.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </motion.div>
      )}

      {todayEdition ? (
        (() => {
          const featuredAccessible = canReadEdition(todayEdition.date, todayEdition.id);
          const featuredPending = hasPendingPurchase(todayEdition.id);
          return (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.06, duration: 0.5 }}
            >
              <Card
                className="group cursor-pointer overflow-hidden border-ct-green/20 transition-all duration-300 hover:shadow-xl"
                onClick={() => handleOpenEdition(todayEdition.id)}
              >
                <CardContent className="p-0">
                  <div className="flex flex-col sm:flex-row">
                    <div className="relative aspect-[3/4] w-full shrink-0 overflow-hidden bg-secondary sm:w-44 md:w-52">
                      <img
                        src={todayEdition.cover || ASSETS.ctCover1}
                        alt={todayEdition.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        onMouseEnter={() => prepareEditionReading(todayEdition.id)}
                      />
                      <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-ct-green px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow">
                        <Newspaper className="h-3 w-3" />
                        {todayEdition.date === todayLabel ? "Edition du jour" : isWeekend ? "A lire ce week-end" : "Derniere parution"}
                      </div>
                      {!featuredAccessible && (
                        <div className="absolute right-3 top-3">
                          <span className="rounded-md bg-amber-500/95 px-2 py-1 text-[10px] font-bold text-white">
                            Hors abonnement
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col justify-between gap-4 p-5 sm:p-6">
                      <div>
                        <h3 className="mb-2 text-xl font-bold text-foreground lg:text-2xl">{todayEdition.title}</h3>
                        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" />{todayEdition.date}</span>
                          <span className="flex items-center gap-1"><BookOpen className="h-3.5 w-3.5" />{todayEdition.pages} pages</span>
                          <span className="flex items-center gap-1"><Eye className="h-3.5 w-3.5" />{todayEdition.views} vues</span>
                        </div>
                        {todayEdition.summary ? (
                          <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{todayEdition.summary}</p>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-3">
                        {featuredAccessible ? (
                          <Button
                            className="gap-2 bg-ct-green font-semibold text-white hover:bg-ct-green-light"
                            onClick={(event) => { event.stopPropagation(); handleOpenEdition(todayEdition.id); }}
                          >
                            <BookOpen className="h-4 w-4" />
                            Lire maintenant
                          </Button>
                        ) : (
                          <>
                            <Button
                              variant="outline"
                              className="gap-2 border-amber-300 text-amber-700 hover:bg-amber-50"
                              onClick={(event) => { event.stopPropagation(); void handleSingleEditionPurchase(todayEdition.id); }}
                              disabled={featuredPending}
                            >
                              <ShoppingCart className="h-4 w-4" />
                              {featuredPending ? "Achat en attente" : "Acheter cette édition"}
                            </Button>
                            <span className="text-xs text-amber-700">Non inclus dans votre période</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })()
      ) : null}

      <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card className="border-border/60 transition-shadow hover:shadow-md">
            <CardContent className="p-3.5 sm:p-5">
              <div className="mb-3 flex items-start justify-between sm:mb-4">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 sm:h-10 sm:w-10">
                  <CreditCard className="h-5 w-5 text-emerald-600" />
                </div>
                <span className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${canRead
                  ? subscriptionTone
                  : "border-amber-200 bg-amber-50 text-amber-700"
                  }`}>
                  {canRead ? "Actif" : currentSubscription?.status || "A verifier"}
                </span>
              </div>
              <div className="mb-1 text-sm text-muted-foreground">Mon abonnement</div>
              <div className="text-xl font-bold text-foreground">
                {currentSubscription?.offer || "Aucune offre active"}
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                <Calendar className="h-3.5 w-3.5" />
                {currentSubscription
                  ? daysUntilExpiry !== null && daysUntilExpiry <= 7
                    ? `Expire dans ${Math.max(daysUntilExpiry, 0)} jour(s)`
                    : `Expire le ${currentSubscription.endDate}`
                  : "Choisissez une offre"}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <Card className="border-border/60 transition-shadow hover:shadow-md">
            <CardContent className="p-3.5 sm:p-5">
              <div className="mb-3 flex items-start justify-between sm:mb-4">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 sm:h-10 sm:w-10">
                  <BookOpen className="h-5 w-5 text-blue-600" />
                </div>
                <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
                  Catalogue actif
                </span>
              </div>
              <div className="mb-1 text-sm text-muted-foreground">Editions disponibles</div>
              <div className="text-xl font-bold text-foreground">
                {readablePublishedEditions.length}
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                <Sparkles className="h-3.5 w-3.5" />
                {recentEditions.length} editions recentes a consulter
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card className="border-border/60 transition-shadow hover:shadow-md">
            <CardContent className="col-span-2 p-3.5 sm:col-span-1 sm:p-5">
              <div className="mb-3 flex items-start justify-between sm:mb-4">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 sm:h-10 sm:w-10">
                  <Bell className="h-5 w-5 text-amber-600" />
                </div>
                <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700">
                  {unreadCount} nouvelles
                </span>
              </div>
              <div className="mb-1 text-sm text-muted-foreground">Notifications</div>
              <div className="text-xl font-bold text-foreground">
                {unreadCount} non lues
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                <Clock className="h-3.5 w-3.5" />
                Derniere mise a jour recente
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.1fr,0.9fr]">
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.24 }}>
          <Card className="border-border/60">
            <CardContent className="p-5">
              <div className="mb-4 flex items-center gap-2">
                <TriangleAlert className="h-4 w-4 text-amber-600" />
                <h3 className="text-base font-bold text-foreground">A surveiller</h3>
              </div>
              <div className="space-y-3">
                <div className="rounded-2xl border border-border bg-secondary/30 p-4">
                  <div className="mb-1 text-sm font-semibold text-foreground">Statut d'abonnement</div>
                  <p className="text-sm text-muted-foreground">
                    {canRead
                      ? daysUntilExpiry !== null && daysUntilExpiry <= 7
                        ? `Votre acces expire bientot. Un renouvellement est recommande pour eviter toute interruption.`
                        : `Votre acces kiosque est actif et aucun blocage n'est detecte.`
                      : "Votre acces au kiosque est limite tant qu'un abonnement actif n'est pas disponible."}
                  </p>
                </div>
                <div className="rounded-2xl border border-border bg-secondary/30 p-4">
                  <div className="mb-1 flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Monitor className="h-4 w-4 text-ct-green" />
                    Appareils connectes
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {currentDevices.length} appareil(s) actifs sur {settings.deviceLimit}. Vous utilisez {deviceUsage}% de votre quota.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.28 }}>
          <Card className="border-border/60">
            <CardContent className="p-5">
              <h3 className="mb-4 text-base font-bold text-foreground">Actions rapides</h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-1">
                <Button variant="outline" className="justify-between" onClick={() => router.push("/espace-abonne/abonnement")}>
                  Mon abonnement
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Button variant="outline" className="justify-between" onClick={() => router.push("/espace-abonne/appareils")}>
                  Gerer mes appareils
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Button variant="outline" className="justify-between" onClick={() => router.push("/espace-abonne/recherche")}>
                  Recherche globale
                  <Search className="h-4 w-4" />
                </Button>
                <Button variant="outline" className="justify-between" onClick={() => router.push("/espace-abonne/support")}>
                  Contacter le support
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      <div>
        <div className="mb-5 flex items-center justify-between">
          <h3 className="text-lg font-bold text-foreground">Dernieres editions</h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/espace-abonne/kiosque")}
            className="gap-1 text-sm font-semibold text-ct-green hover:text-ct-green-light"
          >
            Voir tout
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
          {recentEditions.map((edition, index) => {
            const accessible = canReadEdition(edition.date, edition.id);
            const pending = hasPendingPurchase(edition.id);
            return (
              <motion.div
                key={edition.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + index * 0.05 }}
              >
                <Card
                  className="group cursor-pointer overflow-hidden border-border/60 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
                  onClick={() => handleOpenEdition(edition.id)}
                >
                  <div className="relative aspect-[3/4] overflow-hidden bg-secondary">
                    <img
                      src={edition.cover || ASSETS.ctCover1}
                      alt={edition.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                    {!accessible && (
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
                        {accessible ? "Lire maintenant" : "Édition unique requise"}
                      </Button>
                    </div>
                  </div>
                  <CardContent className="p-3.5">
                    <div className="mb-1.5 truncate text-sm font-semibold text-foreground">
                      {edition.title}
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {edition.date}
                      </span>
                      <span className="flex items-center gap-1">
                        <Eye className="h-3 w-3" />
                        {edition.views}
                      </span>
                    </div>
                    {!accessible && (
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-amber-700">
                          Non inclus
                        </span>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-7 gap-1 border-amber-300 text-[11px] text-amber-700 hover:bg-amber-50"
                          onClick={(event) => {
                            event.stopPropagation();
                            void handleSingleEditionPurchase(edition.id);
                          }}
                        >
                          <ShoppingCart className="h-3 w-3" />
                          Acheter
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      </div>

      <div>
        <div className="mb-5 flex items-center justify-between">
          <h3 className="text-lg font-bold text-foreground">Notifications recentes</h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/espace-abonne/notifications")}
            className="gap-1 text-sm font-semibold text-ct-green hover:text-ct-green-light"
          >
            Tout voir
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
        <Card className="border-border/60">
          <CardContent className="divide-y divide-border p-0">
            {currentNotifications.slice(0, 3).map((notification) => (
              <div
                key={notification.id}
                className={`flex items-start gap-4 p-4 ${!notification.read ? "bg-ct-gold/5" : ""}`}
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  <Bell className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="mb-0.5 flex items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">{notification.title}</span>
                    {!notification.read && <span className="h-2 w-2 shrink-0 rounded-full bg-ct-green" />}
                  </div>
                  <p className="line-clamp-1 text-xs text-muted-foreground">{notification.message}</p>
                </div>
                <span className="shrink-0 text-[11px] text-muted-foreground">
                  {(notification.date ?? "").split(" ")[0]}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
