import { useState, useMemo } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { Badge, Button, Card, Hero, Screen, SectionTitle, StatCard } from "@/components/ct-ui";
import { PageHeader } from "@/components/page-header";
import { SideMenu } from "@/components/side-menu";
import { EditionCard } from "@/components/edition-card";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { useApp } from "@/contexts/app-context";
import { useRefreshOnFocus } from "@/hooks/use-refresh-on-focus";
import { ASSETS, formatFrDate, isDateWithinSubscriptionPeriod, parseFrDate, badgeTone } from "@/lib/helpers";
import { incrementEditionView } from "@/lib/api";

export default function SubscriberDashboardScreen() {
  const router = useRouter();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const {
    editions,
    editionTypes,
    currentSubscriber,
    currentSubscription,
    subscriptions,
    currentInvoices,
    currentDevices,
    currentNotifications,
    settings,
  } = useApp();
  useRefreshOnFocus();

  const activeTypeCodes = useMemo(
    () => new Set(editionTypes.filter((t) => t.active).map((t) => t.code)),
    [editionTypes],
  );

  const readablePublishedEditions = useMemo(
    () =>
      editions.filter(
        (e) =>
          !e.deletedAt &&
          e.status === "published" &&
          activeTypeCodes.has(e.type) &&
          (e.processingStatus === "ready" || Boolean(e.pdfUrl)),
      ),
    [editions, activeTypeCodes],
  );

  const todayLabel = formatFrDate(new Date());
  const todayDayOfWeek = new Date().getDay();
  const isWeekend = todayDayOfWeek === 0 || todayDayOfWeek === 6;

  const hasTodayEdition = readablePublishedEditions.some((e) => e.date === todayLabel);
  const todayEdition =
    readablePublishedEditions.find((e) => e.date === todayLabel) ??
    readablePublishedEditions[0] ??
    null;

  const recentEditions = useMemo(
    () =>
      readablePublishedEditions
        .filter((e) => !todayEdition || e.id !== todayEdition.id)
        .slice(0, 4),
    [readablePublishedEditions, todayEdition],
  );

  const recentRows = useMemo(() => {
    const rows = [];
    for (let i = 0; i < recentEditions.length; i += 2) {
      rows.push(recentEditions.slice(i, i + 2));
    }
    return rows;
  }, [recentEditions]);

  const canRead =
    currentSubscriber?.status === "actif" &&
    currentSubscription?.status === "actif";

  const unreadCount = currentNotifications.filter((n) => !n.read).length;

  const deviceUsage =
    settings.deviceLimit === 0
      ? 0
      : Math.round((currentDevices.length / settings.deviceLimit) * 100);

  const daysUntilExpiry = currentSubscription
    ? Math.ceil(
      (parseFrDate(currentSubscription.endDate).getTime() - Date.now()) / 86400000,
    )
    : null;

  function canReadEdition(editionDate: string, editionId: string) {
    if (!currentSubscriber) return false;
    const hasPeriodAccess = subscriptions
      .filter((sub) => sub.subscriberId === currentSubscriber.id)
      .some((sub) => {
        if (sub.status === "suspendu" || sub.status === "en_attente") return false;
        return isDateWithinSubscriptionPeriod(editionDate, sub.startDate, sub.endDate);
      });
    const hasSinglePurchase = currentInvoices.some(
      (inv) => inv.status === "Payée" && inv.subscriptionId === `single-edition:${editionId}`,
    );
    return hasPeriodAccess || hasSinglePurchase;
  }

  function hasPendingPurchase(editionId: string) {
    return false; // Ancienne logique de mise en attente annulée
  }

  function handleSinglePurchase(editionId: string) {
    if (!currentSubscriber) return;
    const edition = readablePublishedEditions.find((e) => e.id === editionId);
    if (!edition) return;
    const existing = currentInvoices.find(
      (inv) => inv.status === "Payée" && inv.subscriptionId === `single-edition:${edition.id}`,
    );
    if (existing) {
      Alert.alert(
        "Information",
        "Cette édition unique est déjà achetée."
      );
      return;
    }

    router.push({
      pathname: "/(subscriber)/(tabs)/payment",
      params: {
        editionId: edition.id,
        editionTitle: edition.title,
        editionDate: edition.date
      }
    });
  }

  function handleOpenEdition(editionId: string) {
    if (!currentSubscriber) {
      router.push("/(subscriber)/(tabs)/abonnement" as any);
      return;
    }
    if (currentSubscriber.status === "suspendu") {
      Alert.alert("Erreur", "Votre compte est suspendu.");
      return;
    }
    const edition = readablePublishedEditions.find((e) => e.id === editionId);
    if (!edition) return;
    if (!canReadEdition(edition.date, edition.id)) {
      Alert.alert(
        "Accès restreint",
        "Cette édition n'est pas incluse dans votre période d'abonnement. Rendez-vous dans la Bibliothèque pour acheter l'édition unique.",
        [
          { text: "Annuler", style: "cancel" },
          { text: "Bibliothèque", onPress: () => router.push("/(subscriber)/(tabs)/kiosque" as any) },
        ],
      );
      return;
    }
    incrementEditionView(editionId);
    router.push(`/(subscriber)/(tabs)/lecteur/${editionId}` as any);
  }

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <PageHeader
        title=""
        left={
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <Pressable onPress={() => setIsMenuOpen(true)}>
              <Ionicons name="menu-outline" size={26} color={Colors.text} />
            </Pressable>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Text
                style={{
                  fontSize: 21,
                  fontWeight: "900",
                  color: Colors.primary, // Vert (logo)
                  textShadowColor: "rgba(255, 255, 255, 0.9)",
                  textShadowOffset: { width: 1, height: 1 },
                  textShadowRadius: 2,
                }}
              >
                Cameroon
              </Text>
              <Text
                style={{
                  fontSize: 21,
                  fontWeight: "900",
                  color: "#e11d48", // Rouge
                  marginLeft: 4,
                  textShadowColor: "rgba(255, 255, 255, 0.9)",
                  textShadowOffset: { width: 1, height: 1 },
                  textShadowRadius: 2,
                }}
              >
                Tribune
              </Text>
            </View>
          </View>
        }
        right={
          <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
            <Pressable onPress={() => router.push("/(subscriber)/(tabs)/notifications" as any)} style={{ position: "relative" }}>
              <Ionicons name="notifications-outline" size={22} color={Colors.text} />
              {unreadCount > 0 && (
                <View style={s.notifBadge}>
                  <Text style={s.notifBadgeText}>{unreadCount > 9 ? "9+" : unreadCount}</Text>
                </View>
              )}
            </Pressable>
            <Pressable onPress={() => router.push("/(subscriber)/(tabs)/recherche" as any)}>
              <Ionicons name="search" size={20} color={Colors.text} />
            </Pressable>
          </View>
        }
      />
      <SideMenu visible={isMenuOpen} onClose={() => setIsMenuOpen(false)} />
      <Screen>
        {/* ── Hero banner ── */}
        <View style={s.heroContainer}>
          <Image source={{ uri: ASSETS.dashboardBanner }} style={s.heroImage} contentFit="cover" />
          <View style={s.heroOverlay} />
          <View style={s.heroContent}>
            <Text style={s.heroTitle}>
              Bienvenue, {currentSubscriber?.name?.split(" ")[0] || "abonné"}
            </Text>
            <Text style={s.heroSubtitle}>
              {canRead
                ? isWeekend
                  ? `Bon week-end ! Votre abonnement ${currentSubscription?.offer || ""} est actif. Profitez-en pour relire vos éditions de la semaine.`
                  : `Votre abonnement ${currentSubscription?.offer || ""} est actif jusqu'au ${currentSubscription?.endDate}.`
                : "Votre accès au kiosque est limité tant qu'aucun abonnement actif n'est disponible."}
            </Text>
            <Pressable
              style={s.heroBtn}
              onPress={() =>
                router.push(
                  canRead ? "/(subscriber)/(tabs)/kiosque" : ("/(subscriber)/(tabs)/abonnement" as any),
                )
              }
            >
              <Text style={s.heroBtnText}>
                {canRead ? "Accéder au kiosque" : "Voir mon abonnement"}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* ── Info banner (weekend or not-yet-available) ── */}
        {!hasTodayEdition && (
          <Card style={isWeekend ? s.bannerBlue : s.bannerAmber}>
            <View style={s.bannerRow}>
              <View
                style={[
                  s.bannerIcon,
                  { backgroundColor: isWeekend ? "#dbeafe" : "#fef3c7" },
                ]}
              >
                <Ionicons
                  name={isWeekend ? "cafe-outline" : "time-outline"}
                  size={28}
                  color={isWeekend ? "#3b82f6" : Colors.accent}
                />
              </View>
              <View style={s.bannerText}>
                <Text style={s.bannerTitle}>
                  {isWeekend
                    ? `Bon ${todayDayOfWeek === 6 ? "samedi" : "dimanche"} !`
                    : "L'édition du jour n'est pas encore disponible"}
                </Text>
                <Text style={s.bannerDesc}>
                  {isWeekend
                    ? "Le Cameroon Tribune paraît du lundi au vendredi. Profitez du week-end pour découvrir ou relire les éditions de la semaine. La prochaine édition sera disponible lundi."
                    : `L'édition du ${todayLabel} est en cours de préparation. Elle sera mise en ligne prochainement. Consultez en attendant les éditions précédentes.`}
                </Text>
              </View>
            </View>
          </Card>
        )}

        {/* ── Featured edition (À la une) ── */}
        {todayEdition && (() => {
          const featuredAccessible = canReadEdition(todayEdition.date, todayEdition.id);
          const featuredPending = hasPendingPurchase(todayEdition.id);
          return (
            <Pressable onPress={() => handleOpenEdition(todayEdition.id)}>
              <Card style={{ padding: Spacing.md, overflow: "hidden" }}>
                <View style={s.featuredCoverContainer}>
                  <Image
                    source={{ uri: todayEdition.cover || ASSETS.ctCover1 }}
                    style={s.featuredCover}
                    contentFit="cover"
                  />
                  <View style={s.featuredBadge}>
                    <Ionicons name="newspaper-outline" size={12} color="#fff" />
                    <Text style={s.featuredBadgeText}>
                      {todayEdition.date === todayLabel
                        ? "Édition du jour"
                        : isWeekend
                          ? "À lire ce week-end"
                          : "Dernière parution"}
                    </Text>
                  </View>
                  {!featuredAccessible && (
                    <View style={s.outBadge}>
                      <Text style={s.outBadgeText}>Hors abonnement</Text>
                    </View>
                  )}
                </View>
                <View style={s.featuredBody}>
                  <Text style={s.featuredTitle}>{todayEdition.title}</Text>
                  <View style={s.metaRow}>
                    <Ionicons name="calendar-outline" size={13} color={Colors.textMuted} />
                    <Text style={s.metaText}>{todayEdition.date}</Text>
                    <Ionicons name="book-outline" size={13} color={Colors.textMuted} />
                    <Text style={s.metaText}>{todayEdition.pages} pages</Text>
                    <Ionicons name="eye-outline" size={13} color={Colors.textMuted} />
                    <Text style={s.metaText}>{todayEdition.views} vues</Text>
                  </View>
                  {todayEdition.summary ? (
                    <Text style={s.featuredSummary} numberOfLines={2}>
                      {todayEdition.summary}
                    </Text>
                  ) : null}
                  {featuredAccessible ? (
                    <Button
                      label="Lire maintenant"
                      onPress={() => handleOpenEdition(todayEdition.id)}
                    />
                  ) : (
                    <View style={s.purchaseRow}>
                      <Text style={s.purchaseLabel}>
                        {featuredPending ? "Achat en attente" : "Non inclus dans votre période"}
                      </Text>
                      <Pressable
                        style={[s.purchaseBtn, featuredPending && { opacity: 0.5 }]}
                        onPress={() => handleSinglePurchase(todayEdition.id)}
                        disabled={featuredPending}
                      >
                        <Text style={s.purchaseBtnText}>
                          {featuredPending ? "En attente" : "Acheter"}
                        </Text>
                      </Pressable>
                    </View>
                  )}
                </View>
              </Card>
            </Pressable>
          );
        })()}

        {/* ── 3 Stat cards (matching web) ── */}
        <View style={s.statGrid}>
          <StatCard
            label="Mon abonnement"
            value={currentSubscription?.offer || "Aucune offre"}
            meta={
              currentSubscription
                ? daysUntilExpiry !== null && daysUntilExpiry <= 7
                  ? `Expire dans ${Math.max(daysUntilExpiry, 0)} jour(s)`
                  : `Expire le ${currentSubscription.endDate}`
                : "Choisissez une offre"
            }
          />
          <StatCard
            label="Éditions disponibles"
            value={readablePublishedEditions.length}
            meta={`${recentEditions.length} récentes`}
          />
          <StatCard
            label="Notifications"
            value={`${unreadCount} non lues`}
            meta="Dernière mise à jour"
          />
        </View>

        {/* ── À surveiller ── */}
        <Card>
          <View style={s.watchRow}>
            <Ionicons name="alert-circle-outline" size={18} color="#d97706" />
            <Text style={s.watchTitle}>À surveiller</Text>
          </View>
          <View style={s.watchItem}>
            <Text style={s.watchItemTitle}>Statut d'abonnement</Text>
            <Text style={s.watchItemText}>
              {canRead
                ? daysUntilExpiry !== null && daysUntilExpiry <= 7
                  ? "Votre accès expire bientôt. Un renouvellement est recommandé pour éviter toute interruption."
                  : "Votre accès kiosque est actif et aucun blocage n'est détecté."
                : "Votre accès au kiosque est limité tant qu'un abonnement actif n'est pas disponible."}
            </Text>
          </View>
          <View style={s.watchItem}>
            <View style={s.metaRow}>
              <Ionicons name="desktop-outline" size={16} color={Colors.primary} />
              <Text style={s.watchItemTitle}>Appareils connectés</Text>
            </View>
            <Text style={s.watchItemText}>
              {currentDevices.length} appareil(s) actifs sur {settings.deviceLimit}.
              Vous utilisez {deviceUsage}% de votre quota.
            </Text>
          </View>
        </Card>

        {/* ── Actions rapides ── */}
        <Card>
          <Text style={[s.watchTitle, { marginBottom: Spacing.md }]}>Actions rapides</Text>
          <View style={{ gap: Spacing.sm }}>
            {[
              { label: "Mon abonnement", route: "/(subscriber)/(tabs)/abonnement" },
              { label: "Gérer mes appareils", route: "/(subscriber)/(tabs)/appareils" },
              { label: "Recherche globale", route: "/(subscriber)/(tabs)/recherche", icon: "search-outline" },
              { label: "Contacter le support", route: "/(subscriber)/(tabs)/support" },
            ].map((item) => (
              <Pressable key={item.label} onPress={() => router.push(item.route as any)} style={s.quickActionBtn}>
                <Text style={s.quickActionText}>{item.label}</Text>
                <Ionicons name={item.icon as any || "arrow-forward"} size={16} color={Colors.text} />
              </Pressable>
            ))}
          </View>
        </Card>

        {/* ── Dernières éditions ── */}
        <SectionTitle
          title="Dernières éditions"
          right={
            <Pressable onPress={() => router.push("/(subscriber)/(tabs)/kiosque" as any)} style={s.rowCenter}>
              <Text style={[s.link, { marginRight: 2 }]}>Voir tout</Text>
              <Ionicons name="arrow-forward" size={14} color={Colors.primary} />
            </Pressable>
          }
        />
        <View style={s.editionsGrid}>
          {recentRows.map((row, rowIdx) => (
            <View key={rowIdx} style={s.editionRow}>
              {row.map((edition) => {
                const accessible = canReadEdition(edition.date, edition.id);
                const pending = hasPendingPurchase(edition.id);
                return (
                  <View key={edition.id} style={s.editionGridItem}>
                    <EditionCard
                      edition={edition}
                      onPress={() => handleOpenEdition(edition.id)}
                      footer={
                        !accessible ? (
                          <View style={s.purchaseRow}>
                            <Text style={s.purchaseLabel}>
                              {pending ? "Achat en attente" : "Non inclus dans votre période"}
                            </Text>
                            <Pressable
                              style={[s.purchaseBtn, pending && { opacity: 0.5 }]}
                              onPress={() => handleSinglePurchase(edition.id)}
                              disabled={pending}
                            >
                              <Text style={s.purchaseBtnText}>
                                {pending ? "En attente" : "Acheter"}
                              </Text>
                            </Pressable>
                          </View>
                        ) : undefined
                      }
                    />
                  </View>
                );
              })}
              {/* Add dummy view if row has only 1 item to prevent full stretch */}
              {row.length === 1 && <View style={s.editionGridItem} />}
            </View>
          ))}
        </View>

        {/* ── Notifications récentes ── */}
        <SectionTitle
          title="Notifications récentes"
          right={
            <Pressable
              onPress={() => router.push("/(subscriber)/(tabs)/notifications")}
              style={s.rowCenter}
            >
              <Text style={[s.link, { marginRight: 2 }]}>Tout voir</Text>
              <Ionicons name="arrow-forward" size={14} color={Colors.primary} />
            </Pressable>
          }
        />
        <Card style={{ padding: 0, overflow: "hidden" }}>
          {currentNotifications.slice(0, 3).map((notification, idx) => (
            <View
              key={notification.id}
              style={[
                s.notifRow,
                idx !== 0 && { borderTopWidth: 1, borderTopColor: Colors.border },
                !notification.read && { backgroundColor: "rgba(216, 177, 91, 0.05)" },
              ]}
            >
              <View style={s.notifIconWrap}>
                <Ionicons name="notifications" size={16} color="#2563eb" />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <View style={s.notifTitleRow}>
                  <Text style={s.notifTitle} numberOfLines={1}>
                    {notification.title}
                  </Text>
                  {!notification.read && <View style={s.notifDot} />}
                </View>
                <Text style={s.notifMsg} numberOfLines={1}>
                  {notification.message}
                </Text>
              </View>
              <Text style={s.notifDate}>
                {(notification.date ?? "").split(" ")[0]}
              </Text>
            </View>
          ))}
        </Card>
      </Screen>
    </View>
  );
}

const s = StyleSheet.create({
  notifBadge: {
    position: "absolute",
    top: -5,
    right: -7,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#ef4444",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  notifBadgeText: {
    fontSize: 9,
    fontWeight: "800",
    color: "#fff",
  },
  heroContainer: {
    position: "relative",
    borderRadius: Radius.md,
    overflow: "hidden",
    minHeight: 180,
    marginBottom: Spacing.sm,
  },
  heroImage: {
    position: "absolute",
    width: "100%",
    height: "100%",
  },
  heroOverlay: {
    position: "absolute",
    width: "100%",
    height: "100%",
    backgroundColor: "rgba(27, 67, 50, 0.85)", // #1B4332 custom blend
  },
  heroContent: {
    padding: Spacing.xl,
    justifyContent: "center",
    minHeight: 180,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: "#fff",
    fontFamily: "serif", // Using serif roughly matches web
    marginBottom: 8,
  },
  heroSubtitle: {
    fontSize: 13,
    color: "rgba(255, 255, 255, 0.85)",
    lineHeight: 18,
    marginBottom: 20,
  },
  heroBtn: {
    backgroundColor: "#E2C37E", // ct-gold
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: Radius.sm,
    alignSelf: "flex-start",
  },
  heroBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0F281E", // ct-green-dark
  },
  statGrid: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm },
  rowCenter: { flexDirection: "row", alignItems: "center" },
  quickActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
  },
  quickActionText: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.text,
  },
  editionsGrid: {
    gap: Spacing.md,
  },
  editionRow: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  editionGridItem: {
    flex: 1, // Let both items take up equal space 
  },
  quickGrid: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm },
  quickItem: {
    width: "47%",
    flexGrow: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    alignItems: "center",
    gap: Spacing.sm,
  },
  quickIcon: {
    width: 44, height: 44, borderRadius: Radius.md,
    backgroundColor: Colors.primarySoft, alignItems: "center", justifyContent: "center",
  },
  quickLabel: { fontSize: 13, fontWeight: "700", color: Colors.text, textAlign: "center" },
  link: { color: Colors.primary, fontWeight: "700", fontSize: 14 },

  bannerBlue: {
    borderColor: "rgba(59,130,246,0.15)",
    backgroundColor: "#eff6ff",
  },
  bannerAmber: {
    borderColor: "rgba(216,177,91,0.3)",
    backgroundColor: "#fffbeb",
  },
  bannerRow: { flexDirection: "row", gap: Spacing.md, alignItems: "flex-start" },
  bannerIcon: {
    width: 56, height: 56, borderRadius: Radius.md,
    alignItems: "center", justifyContent: "center",
  },
  bannerText: { flex: 1 },
  bannerTitle: { fontSize: 16, fontWeight: "700", color: Colors.text, marginBottom: 4 },
  bannerDesc: { fontSize: 13, color: Colors.textMuted, lineHeight: 19 },

  featuredCoverContainer: {
    position: "relative",
    width: "100%",
    backgroundColor: "transparent",
    borderRadius: Radius.sm,
    overflow: "hidden",
  },
  featuredCover: {
    width: "100%",
    aspectRatio: 0.73, // Ensures height scales correctly with width, no empty side padding
  },
  featuredBadge: {
    position: "absolute", top: 12, left: 12,
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: Colors.primary, borderRadius: Radius.pill,
    paddingHorizontal: 10, paddingVertical: 5,
  },
  featuredBadgeText: { color: "#fff", fontSize: 11, fontWeight: "800", textTransform: "uppercase" },
  featuredBody: { paddingVertical: Spacing.md, gap: Spacing.sm },
  featuredTitle: { fontSize: 20, fontWeight: "800", color: Colors.text },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" },
  metaText: { fontSize: 12, color: Colors.textMuted },
  featuredSummary: { fontSize: 14, color: Colors.textMuted, lineHeight: 20 },

  outBadge: {
    position: "absolute", top: 12, right: 12,
    backgroundColor: "rgba(245,158,11,0.95)", borderRadius: Radius.sm,
    paddingHorizontal: 8, paddingVertical: 4,
  },
  outBadgeText: { color: "#fff", fontSize: 10, fontWeight: "800" },

  purchaseRow: {
    marginTop: 6,
    gap: 4,
  },
  purchaseLabel: {
    fontSize: 10,
    color: "#b45309",
  },
  purchaseBtn: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: "#fcd34d",
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  purchaseBtnText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#b45309",
  },

  watchRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 },
  watchTitle: { fontSize: 16, fontWeight: "800", color: Colors.text },
  watchItem: {
    borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border,
    backgroundColor: Colors.surfaceMuted + "60", padding: Spacing.md, gap: 4,
  },
  watchItemTitle: { fontSize: 14, fontWeight: "700", color: Colors.text },
  watchItemText: { fontSize: 13, color: Colors.textMuted, lineHeight: 19 },

  notifRow: {
    flexDirection: "row", alignItems: "flex-start", gap: Spacing.md,
    padding: Spacing.md,
  },
  notifIconWrap: {
    width: 36, height: 36, borderRadius: Radius.md,
    backgroundColor: "#eff6ff", alignItems: "center", justifyContent: "center",
  },
  notifTitleRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 2 },
  notifTitle: { fontSize: 13, fontWeight: "700", color: Colors.text, flexShrink: 1 },
  notifDot: {
    width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.primary,
  },
  notifMsg: { fontSize: 12, color: Colors.textMuted },
  notifDate: { fontSize: 11, color: Colors.textMuted },
});
