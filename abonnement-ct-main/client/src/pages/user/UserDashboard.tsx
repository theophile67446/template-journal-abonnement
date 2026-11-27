import { motion } from "framer-motion";
import {
  ArrowRight,
  Bell,
  BookOpen,
  Calendar,
  Clock,
  CreditCard,
  Eye,
  Monitor,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useApp } from "@/contexts/AppContext";
import { ASSETS, parseFrDate } from "@/lib/data";

export default function UserDashboard() {
  const {
    editions,
    currentSubscriber,
    currentSubscription,
    currentDevices,
    currentNotifications,
    settings,
    setUserSection,
    setReadingEdition,
    setData,
  } = useApp();
  const recentEditions = editions.filter((edition) => edition.status === "published").slice(0, 4);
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

  function handleOpenEdition(editionId: number) {
    if (!canRead) {
      toast.error("Un abonnement actif est necessaire pour lire une edition.");
      setUserSection("subscription");
      return;
    }

    setData((previous) => ({
      ...previous,
      editions: previous.editions.map((edition) =>
        edition.id === editionId ? { ...edition, views: edition.views + 1 } : edition
      ),
    }));
    setReadingEdition(editionId);
  }

  return (
    <div className="space-y-8">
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
        <div className="relative z-10 p-8 lg:p-10">
          <div className="max-w-lg">
            <h2 className="font-serif text-2xl font-bold text-white lg:text-3xl">
              Bienvenue, {currentSubscriber?.name?.split(" ")[0] || "abonne"}
            </h2>
            <p className="mb-6 mt-3 text-sm text-white/75 lg:text-base">
              {canRead
                ? `Votre abonnement ${currentSubscription?.offer || ""} est actif jusqu'au ${currentSubscription?.endDate}.`
                : "Votre acces au kiosque est limite tant qu'aucun abonnement actif n'est disponible."}
            </p>
            <Button
              onClick={() => setUserSection(canRead ? "kiosk" : "subscription")}
              className="gap-2 bg-ct-gold font-semibold text-ct-green-dark hover:bg-ct-gold-light"
            >
              {canRead ? "Acceder au kiosque" : "Voir mon abonnement"}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card className="border-border/60 transition-shadow hover:shadow-md">
            <CardContent className="p-5">
              <div className="mb-4 flex items-start justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50">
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
            <CardContent className="p-5">
              <div className="mb-4 flex items-start justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50">
                  <BookOpen className="h-5 w-5 text-blue-600" />
                </div>
                <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
                  Catalogue actif
                </span>
              </div>
              <div className="mb-1 text-sm text-muted-foreground">Editions disponibles</div>
              <div className="text-xl font-bold text-foreground">
                {editions.filter((edition) => edition.status === "published").length}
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
            <CardContent className="p-5">
              <div className="mb-4 flex items-start justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50">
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
                <Button className="justify-between bg-ct-green text-white hover:bg-ct-green-light" onClick={() => setUserSection("kiosk")}>
                  Ouvrir le kiosque
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Button variant="outline" className="justify-between" onClick={() => setUserSection("subscription")}>
                  Renouveler ou verifier mon offre
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Button variant="outline" className="justify-between" onClick={() => setUserSection("devices")}>
                  Gerer mes appareils
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Button variant="outline" className="justify-between" onClick={() => setUserSection("support")}>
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
            onClick={() => setUserSection("kiosk")}
            className="gap-1 text-sm font-semibold text-ct-green hover:text-ct-green-light"
          >
            Voir tout
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
          {recentEditions.map((edition, index) => (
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
                    src={edition.cover}
                    alt={edition.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                  <div className="absolute bottom-3 left-3 right-3 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                    <Button
                      size="sm"
                      className="w-full bg-white/90 text-xs font-semibold text-ct-green-dark hover:bg-white"
                    >
                      Lire maintenant
                    </Button>
                  </div>
                </div>
                <CardContent className="p-3.5">
                  <div className="mb-1 text-xs font-semibold text-ct-green">{edition.typeLabel}</div>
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
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>

      <div>
        <div className="mb-5 flex items-center justify-between">
          <h3 className="text-lg font-bold text-foreground">Notifications recentes</h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setUserSection("notifications")}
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
                  {notification.date.split(" ")[0]}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
