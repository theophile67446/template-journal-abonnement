import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Dimensions, Pressable, ScrollView, StyleSheet, Text, View, TextInput } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { Input, Screen } from "@/components/ct-ui";
import { PageHeader } from "@/components/page-header";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { useApp } from "@/contexts/app-context";
import { useRefreshOnFocus } from "@/hooks/use-refresh-on-focus";
import { ASSETS, formatFrDate, isDateWithinSubscriptionPeriod, parseFrDate, resolveAssetUrl } from "@/lib/helpers";
import { incrementEditionView } from "@/lib/api";

const GRID_GAP = 10;
const SCREEN_PADDING = 16;
const NUM_COLUMNS = 2;
const CARD_WIDTH = (Dimensions.get("window").width - SCREEN_PADDING * 2 - GRID_GAP * (NUM_COLUMNS - 1)) / NUM_COLUMNS;

export default function BibliothequeScreen() {
  const router = useRouter();
  const { type } = useLocalSearchParams();
  const {
    editions,
    editionTypes,
    currentSubscriber,
    subscriptions,
    currentInvoices,
    settings,
    getLocalProgress,
    isFavorite,
    toggleFavorite,
  } = useApp();
  useRefreshOnFocus();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");

  const [isFilterOpen, setIsFilterOpen] = useState(false);

  // Sync search param with typeFilter
  useEffect(() => {
    if (typeof type === "string") {
      setTypeFilter(type);
    }
  }, [type]);

  const [periodFilter, setPeriodFilter] = useState("all");
  const [progressMap, setProgressMap] = useState<Record<string, number | null>>({});

  const activeEditionTypes = useMemo(
    () => editionTypes.filter((t) => t.active).sort((a, b) => a.displayOrder - b.displayOrder),
    [editionTypes],
  );

  const activeTypeCodes = useMemo(
    () => new Set(activeEditionTypes.map((t) => t.code)),
    [activeEditionTypes],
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

  // Load reading progress for all editions
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const map: Record<string, number | null> = {};
      for (const edition of readableEditions) {
        map[edition.id] = await getLocalProgress(edition.id);
      }
      if (!cancelled) setProgressMap(map);
    })();
    return () => { cancelled = true; };
  }, [readableEditions, getLocalProgress]);

  const filtered = useMemo(() => {
    const now = new Date();
    return readableEditions.filter((edition) => {
      const editionDate = parseFrDate(edition.date);
      const diffDays = Math.floor((now.getTime() - editionDate.getTime()) / 86400000);

      const matchesSearch =
        !search ||
        edition.title.toLowerCase().includes(search.toLowerCase()) ||
        edition.summary?.toLowerCase().includes(search.toLowerCase());

      const matchesType = typeFilter === "all" || edition.type === typeFilter;

      const matchesPeriod =
        periodFilter === "all" ||
        (periodFilter === "today" && diffDays === 0) ||
        (periodFilter === "week" && diffDays >= 0 && diffDays <= 7) ||
        (periodFilter === "archives" && diffDays > 7);

      return matchesSearch && matchesType && matchesPeriod;
    });
  }, [readableEditions, search, typeFilter, periodFilter]);

  const periods = [
    { id: "all", label: "Toutes" },
    { id: "today", label: "Aujourd'hui" },
    { id: "week", label: "Cette semaine" },
    { id: "archives", label: "Archives" },
  ];

  const canReadEdition = useCallback(
    (editionDate: string, editionId: string) => {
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
    },
    [currentSubscriber, subscriptions, currentInvoices],
  );

  const hasPendingPurchase = useCallback(
    (editionId: string) => false, // Ancienne logique annulée
    [currentInvoices],
  );

  function handleRead(editionId: string) {
    if (!currentSubscriber) {
      Alert.alert("Erreur", "Session abonné invalide.");
      return;
    }
    if (currentSubscriber.status === "suspendu") {
      Alert.alert("Erreur", "Votre compte est suspendu.");
      return;
    }
    const edition = readableEditions.find((e) => e.id === editionId);
    if (!edition) return;

    if (!canReadEdition(edition.date, edition.id)) {
      Alert.alert(
        "Accès restreint",
        "Cette édition n'est pas incluse dans votre période d'abonnement. Achetez l'édition unique pour y accéder.",
      );
      return;
    }

    incrementEditionView(editionId);
    router.push(`/(subscriber)/(tabs)/lecteur/${editionId}` as any);
  }

  function handleSinglePurchase(editionId: string) {
    if (!currentSubscriber) return;
    const edition = readableEditions.find((e) => e.id === editionId);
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

  // Build rows of 2 for grid rendering
  const rows: (typeof filtered[0])[][] = [];
  for (let i = 0; i < filtered.length; i += NUM_COLUMNS) {
    rows.push(filtered.slice(i, i + NUM_COLUMNS));
  }

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <PageHeader title="Bibliothèque" />
      <Screen contentContainerStyle={{ zIndex: 1 }}>
        {/* ── Search & Filters ── */}
        <View style={{ zIndex: 10, position: "relative", marginBottom: Spacing.sm }}>
          <View style={s.searchBar}>
            {typeFilter !== "all" && (
              <Pressable style={s.searchChip} onPress={() => setTypeFilter("all")}>
                <Text style={s.searchChipText}>
                  {activeEditionTypes.find(t => t.code === typeFilter)?.name || typeFilter}
                </Text>
                <Ionicons name="close-circle" size={14} color={Colors.primary} />
              </Pressable>
            )}

            {periodFilter !== "all" && (
              <Pressable style={s.searchChipGold} onPress={() => setPeriodFilter("all")}>
                <Text style={s.searchChipGoldText}>
                  {periods.find(p => p.id === periodFilter)?.label || periodFilter}
                </Text>
                <Ionicons name="close-circle" size={14} color="#92400e" />
              </Pressable>
            )}

            <TextInput
              style={s.searchInput}
              placeholder="Rechercher..."
              placeholderTextColor={Colors.textMuted}
              value={search}
              onChangeText={setSearch}
            />

            <Pressable onPress={() => setIsFilterOpen(!isFilterOpen)} style={s.filterIconBtn}>
              <Ionicons name="filter" size={20} color={isFilterOpen ? Colors.primary : Colors.textMuted} />
            </Pressable>
          </View>

          {/* ── Dropdown Overlay ── */}
          {isFilterOpen && (
            <Pressable
              style={{ position: 'absolute', top: -1000, left: -1000, right: -1000, bottom: -1000, zIndex: 10, elevation: 10 }}
              onPress={() => setIsFilterOpen(false)}
            />
          )}
          {isFilterOpen && (
            <View style={s.dropdownCard}>
              <Text style={s.dropdownTitle}>Catégorie</Text>
              <View style={s.dropdownRow}>
                <Pressable
                  style={[s.chip, typeFilter === "all" && s.chipActive]}
                  onPress={() => setTypeFilter("all")}
                >
                  <Text style={[s.chipText, typeFilter === "all" && s.chipTextActive]}>Tous</Text>
                </Pressable>
                {activeEditionTypes.map((type) => (
                  <Pressable
                    key={type.id}
                    style={[s.chip, typeFilter === type.code && s.chipActive]}
                    onPress={() => setTypeFilter(type.code)}
                  >
                    <Text style={[s.chipText, typeFilter === type.code && s.chipTextActive]}>{type.name}</Text>
                  </Pressable>
                ))}
              </View>

              <Text style={s.dropdownTitle}>Période</Text>
              <View style={s.dropdownRow}>
                {periods.map((period) => (
                  <Pressable
                    key={period.id}
                    style={[s.chipGold, periodFilter === period.id && s.chipGoldActive]}
                    onPress={() => setPeriodFilter(period.id)}
                  >
                    <Text style={[s.chipGoldText, periodFilter === period.id && s.chipGoldTextActive]}>{period.label}</Text>
                  </Pressable>
                ))}
              </View>

              <Pressable style={s.closeButton} onPress={() => setIsFilterOpen(false)}>
                <Text style={s.closeButtonText}>Appliquer & Fermer</Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* ── Result count ── */}
        <Text style={s.resultCount}>
          {filtered.length} édition{filtered.length > 1 ? "s" : ""} trouvée{filtered.length > 1 ? "s" : ""}
        </Text>

        {/* ── Cover grid (like web) ── */}
        {filtered.length > 0 ? (
          rows.map((row, rowIdx) => (
            <View key={rowIdx} style={s.gridRow}>
              {row.map((edition) => {
                const accessible = canReadEdition(edition.date, edition.id);
                const pending = hasPendingPurchase(edition.id);
                const progress = progressMap[edition.id];

                return (
                  <Pressable
                    key={edition.id}
                    style={s.gridCard}
                    onPress={() => handleRead(edition.id)}
                  >
                    {/* Cover image */}
                    <View style={s.coverWrap}>
                      <Image
                        source={{ uri: resolveAssetUrl(edition.cover || ASSETS.ctCover1) }}
                        style={s.cover}
                        contentFit="cover"
                      />
                      {/* Type badge (top-left) */}
                      <View style={s.typeBadge}>
                        <Text style={s.typeBadgeText}>{edition.typeLabel}</Text>
                      </View>
                      {/* Hors abonnement badge (top-right) */}
                      {!accessible && (
                        <View style={s.outBadge}>
                          <Text style={s.outBadgeText}>Hors abonnement</Text>
                        </View>
                      )}
                      {/* Favorite button */}
                      <Pressable
                        style={s.favOverlay}
                        onPress={() => toggleFavorite(edition.id)}
                        hitSlop={8}
                      >
                        <Ionicons
                          name={isFavorite(edition.id) ? "heart" : "heart-outline"}
                          size={18}
                          color={isFavorite(edition.id) ? Colors.danger : "#fff"}
                        />
                      </Pressable>
                    </View>
                    {/* Card body */}
                    <View style={s.cardBody}>
                      <Text style={s.cardTitle} numberOfLines={1}>{edition.title}</Text>
                      {edition.summary ? (
                        <Text style={s.cardSummary} numberOfLines={2}>{edition.summary}</Text>
                      ) : null}
                      <View style={s.cardMeta}>
                        <Ionicons name="calendar-outline" size={11} color={Colors.textMuted} />
                        <Text style={s.cardMetaText}>{edition.date}</Text>
                        <Ionicons name="eye-outline" size={11} color={Colors.textMuted} />
                        <Text style={s.cardMetaText}>{edition.views}</Text>
                      </View>

                      {/* Reading progress (like web) */}
                      {progress != null ? (
                        <View style={s.progressRow}>
                          <View style={s.progressLabel}>
                            <Ionicons name="book-outline" size={11} color={Colors.textMuted} />
                            <Text style={s.progressText}>Page {progress}</Text>
                          </View>
                          <Pressable
                            style={s.resumeBtn}
                            onPress={() => handleRead(edition.id)}
                          >
                            <Text style={s.resumeBtnText}>Reprendre</Text>
                          </Pressable>
                        </View>
                      ) : accessible ? (
                        <Text style={s.readyLabel}>PDF prêt à lire</Text>
                      ) : null}

                      {/* Sommaire intelligent (like web) */}
                      {settings.enableStructuredView && accessible && (
                        <Pressable style={s.tocBtn}>
                          <Ionicons name="layers-outline" size={12} color={Colors.textMuted} />
                          <Text style={s.tocBtnText}>Sommaire intelligent</Text>
                        </Pressable>
                      )}

                      {/* Single edition purchase (like web) */}
                      {!accessible && (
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
                      )}
                    </View>
                  </Pressable>
                );
              })}
              {/* Fill empty space in last row */}
              {row.length < NUM_COLUMNS &&
                Array.from({ length: NUM_COLUMNS - row.length }).map((_, i) => (
                  <View key={`empty-${i}`} style={{ width: CARD_WIDTH }} />
                ))}
            </View>
          ))
        ) : (
          <View style={s.emptyWrap}>
            <Ionicons name="filter-outline" size={48} color={Colors.textMuted + "40"} />
            <Text style={s.emptyTitle}>Aucune édition trouvée</Text>
            <Text style={s.emptyDesc}>
              Essayez de modifier vos filtres ou votre recherche.
            </Text>
          </View>
        )}
      </Screen>
    </View>
  );
}

const s = StyleSheet.create({
  /* ── Dropdown & Search Wrapper ── */
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    minHeight: 48,
    gap: 6,
    flexWrap: "wrap",
    paddingVertical: 8,
  },
  searchInput: {
    flex: 1,
    color: Colors.text,
    minWidth: 100,
    fontSize: 15,
  },
  filterIconBtn: {
    paddingLeft: 8,
  },
  searchChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    gap: 4,
  },
  searchChipText: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: "700",
  },
  searchChipGold: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.accentSoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    gap: 4,
  },
  searchChipGoldText: {
    color: "#92400e",
    fontSize: 12,
    fontWeight: "700",
  },
  dropdownCard: {
    position: "absolute",
    top: 60,
    left: 0,
    right: 0,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.md,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
    borderWidth: 1,
    borderColor: Colors.border,
    zIndex: 20,
  },
  dropdownTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: Colors.text,
    marginBottom: 10,
    marginTop: 10,
  },
  dropdownRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  filterScroll: { flexGrow: 0 },
  filterRow: { gap: 8 },
  chip: {
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: Colors.surface,
  },
  closeButton: {
    marginTop: 20,
    backgroundColor: Colors.primary,
    paddingVertical: 10,
    borderRadius: Radius.md,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  closeButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  chipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  chipText: { fontSize: 13, color: Colors.textMuted },
  chipTextActive: { color: Colors.primary, fontWeight: "700" },
  chipGold: {
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: Colors.surface,
  },
  chipGoldActive: {
    borderColor: Colors.accent,
    backgroundColor: Colors.accentSoft,
  },
  chipGoldText: { fontSize: 13, color: Colors.textMuted },
  chipGoldTextActive: { color: "#92400e", fontWeight: "700" },
  resultCount: { fontSize: 13, color: Colors.textMuted },

  /* ── Grid ── */
  gridRow: {
    flexDirection: "row",
    gap: GRID_GAP,
  },
  gridCard: {
    width: CARD_WIDTH,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: Colors.border + "99",
  },
  coverWrap: {
    width: "100%",
    aspectRatio: 3 / 4,
    backgroundColor: Colors.surfaceMuted,
  },
  cover: {
    width: "100%",
    height: "100%",
  },
  typeBadge: {
    position: "absolute",
    top: 8,
    left: 8,
    backgroundColor: Colors.primary + "E6",
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  typeBadgeText: {
    color: "#fff",
    fontSize: 9,
    fontWeight: "800",
  },
  outBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    backgroundColor: "#f59e0bF0",
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  outBadgeText: {
    color: "#fff",
    fontSize: 9,
    fontWeight: "800",
  },
  favOverlay: {
    position: "absolute",
    bottom: 8,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(0,0,0,0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  cardBody: {
    padding: Spacing.sm,
    gap: 3,
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: Colors.text,
  },
  cardSummary: {
    fontSize: 11,
    color: Colors.textMuted,
    lineHeight: 15,
  },
  cardMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  cardMetaText: {
    fontSize: 10,
    color: Colors.textMuted,
    marginRight: 6,
  },
  progressRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 6,
  },
  progressLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  progressText: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  resumeBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  resumeBtnText: {
    color: "#fff",
    fontSize: 9,
    fontWeight: "700",
  },
  readyLabel: {
    fontSize: 11,
    color: Colors.primary,
    fontWeight: "600",
    marginTop: 6,
  },
  tocBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1,
    borderColor: Colors.border + "99",
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 5,
    marginTop: 4,
  },
  tocBtnText: {
    fontSize: 10,
    color: Colors.textMuted,
  },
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
  emptyWrap: {
    alignItems: "center",
    paddingVertical: 48,
    gap: Spacing.sm,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: Colors.text,
  },
  emptyDesc: {
    fontSize: 14,
    color: Colors.textMuted,
    textAlign: "center",
  },
});
