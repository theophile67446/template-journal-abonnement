import { useMemo } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { Button, Card, EmptyState, Screen, SectionTitle, Skeleton } from "@/components/ct-ui";
import { PageHeader } from "@/components/page-header";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { useApp } from "@/contexts/app-context";
import { ASSETS, formatFrDate, isDateWithinSubscriptionPeriod, parseFrDate } from "@/lib/helpers";
import { incrementEditionView } from "@/lib/api";

export default function LireScreen() {
  const router = useRouter();
  const {
    editions,
    editionTypes,
    currentSubscriber,
    currentSubscription,
    subscriptions,
    currentInvoices,
    dataReady,
  } = useApp();

  const canRead =
    currentSubscriber?.status === "actif" &&
    currentSubscription?.status === "actif";

  const activeTypeCodes = useMemo(
    () => new Set(editionTypes.filter((t) => t.active).map((t) => t.code)),
    [editionTypes],
  );

  const readableEditions = useMemo(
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
  const todayEdition = readableEditions.find((e) => e.date === todayLabel) ?? null;
  const latestEdition = todayEdition ?? readableEditions[0] ?? null;

  const recentEditions = useMemo(
    () =>
      readableEditions
        .filter((e) => !latestEdition || e.id !== latestEdition.id)
        .slice(0, 5),
    [readableEditions, latestEdition],
  );

  function handleRead(editionId: string) {
    if (!currentSubscriber) {
      router.push("/(subscriber)/(tabs)/abonnement");
      return;
    }
    if (currentSubscriber.status === "suspendu") {
      Alert.alert("Erreur", "Votre compte est suspendu.");
      return;
    }
    const edition = readableEditions.find((e) => e.id === editionId);
    if (!edition) return;
    const hasPeriodAccess = subscriptions
      .filter((sub) => sub.subscriberId === currentSubscriber.id)
      .some((sub) => {
        if (sub.status === "suspendu" || sub.status === "en_attente") return false;
        return isDateWithinSubscriptionPeriod(edition.date, sub.startDate, sub.endDate);
      });
    const hasSinglePurchase = currentInvoices.some(
      (inv) => inv.status === "Payée" && inv.subscriptionId === `single-edition:${editionId}`,
    );
    if (!hasPeriodAccess && !hasSinglePurchase) {
      Alert.alert(
        "Accès restreint",
        "Cette édition n'est pas incluse dans votre période d'abonnement.",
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

  if (!dataReady) {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.bg }}>
        <PageHeader title="Lire" />
        <Screen>
          <Skeleton width="100%" height={300} borderRadius={Radius.lg} />
          <Skeleton width="60%" height={20} />
          <Skeleton width="100%" height={48} borderRadius={Radius.md} />
        </Screen>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <PageHeader title="Lire" />
      <Screen>
        {/* ── Today / latest edition ── */}
        {latestEdition ? (
          <Pressable onPress={() => handleRead(latestEdition.id)}>
            <Card style={{ padding: 0, overflow: "hidden" }}>
              <Image
                source={{ uri: latestEdition.cover || ASSETS.ctCover1 }}
                style={s.cover}
                contentFit="cover"
              />
              <View style={s.badgeOverlay}>
                <Ionicons name="newspaper-outline" size={12} color="#fff" />
                <Text style={s.badgeText}>
                  {latestEdition.date === todayLabel ? "Édition du jour" : "Dernière édition"}
                </Text>
              </View>
              <View style={s.body}>
                <Text style={s.title}>{latestEdition.title}</Text>
                <View style={s.metaRow}>
                  <Ionicons name="calendar-outline" size={13} color={Colors.textMuted} />
                  <Text style={s.meta}>{latestEdition.date}</Text>
                  <Ionicons name="book-outline" size={13} color={Colors.textMuted} />
                  <Text style={s.meta}>{latestEdition.pages} pages</Text>
                </View>
                {latestEdition.summary ? (
                  <Text style={s.summary} numberOfLines={3}>{latestEdition.summary}</Text>
                ) : null}
                <Button
                  label={canRead ? "Lire maintenant" : "S'abonner pour lire"}
                  onPress={() => handleRead(latestEdition.id)}
                />
              </View>
            </Card>
          </Pressable>
        ) : (
          <EmptyState
            title="Aucune édition disponible"
            subtitle="L'édition du jour n'est pas encore publiée. Revenez plus tard."
          />
        )}

        {/* ── Reading tips ── */}
        <Card>
          <View style={s.tipRow}>
            <Ionicons name="bulb-outline" size={18} color={Colors.accent} />
            <Text style={s.tipTitle}>Lecture optimale</Text>
          </View>
          <Text style={s.tipText}>
            Utilisez la synthèse vocale pour écouter les articles. Votre progression de lecture est sauvegardée automatiquement.
          </Text>
        </Card>

        {/* ── Recent editions ── */}
        {recentEditions.length > 0 && (
          <>
            <SectionTitle
              title="Éditions récentes"
              right={
                <Pressable onPress={() => router.push("/(subscriber)/(tabs)/kiosque")}>
                  <Text style={s.link}>Voir tout</Text>
                </Pressable>
              }
            />
            {recentEditions.map((edition) => (
              <Pressable key={edition.id} onPress={() => handleRead(edition.id)}>
                <Card style={s.recentCard}>
                  <Image
                    source={{ uri: edition.cover || ASSETS.ctCover1 }}
                    style={s.recentCover}
                    contentFit="cover"
                  />
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={s.recentTitle} numberOfLines={2}>{edition.title}</Text>
                    <Text style={s.recentMeta}>{edition.date} • {edition.pages} pages</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
                </Card>
              </Pressable>
            ))}
          </>
        )}
      </Screen>
    </View>
  );
}

const s = StyleSheet.create({
  cover: { width: "100%", aspectRatio: 16 / 10 },
  badgeOverlay: {
    position: "absolute", top: 12, left: 12,
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: Colors.primary, borderRadius: Radius.pill,
    paddingHorizontal: 10, paddingVertical: 5,
  },
  badgeText: { color: "#fff", fontSize: 11, fontWeight: "800", textTransform: "uppercase" },
  body: { padding: Spacing.lg, gap: Spacing.sm },
  title: { fontSize: 20, fontWeight: "800", color: Colors.text },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  meta: { fontSize: 12, color: Colors.textMuted },
  summary: { fontSize: 14, color: Colors.textMuted, lineHeight: 20 },

  tipRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  tipTitle: { fontSize: 14, fontWeight: "700", color: Colors.text },
  tipText: { fontSize: 13, color: Colors.textMuted, lineHeight: 19 },

  link: { color: Colors.primary, fontWeight: "700", fontSize: 14 },

  recentCard: { flexDirection: "row", alignItems: "center", gap: Spacing.md },
  recentCover: { width: 56, height: 72, borderRadius: Radius.sm, backgroundColor: Colors.surfaceMuted },
  recentTitle: { fontSize: 14, fontWeight: "700", color: Colors.text },
  recentMeta: { fontSize: 12, color: Colors.textMuted },
});
