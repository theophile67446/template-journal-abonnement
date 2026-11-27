import { useCallback, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, Alert } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { Badge, Button, Card, Screen } from "@/components/ct-ui";
import { PageHeader } from "@/components/page-header";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { useApp } from "@/contexts/app-context";
import { ASSETS, formatFrDate, isDateWithinSubscriptionPeriod, resolveAssetUrl } from "@/lib/helpers";
import type { ReaderSearchResult } from "@/lib/types";

const PER_PAGE = 20;

function HighlightedText({ text, highlight, style, numberOfLines }: { text: string; highlight: string; style: any; numberOfLines?: number }) {
  if (!highlight || highlight.trim().length < 2) {
    return <Text style={style} numberOfLines={numberOfLines}>{text}</Text>;
  }
  const escaped = highlight.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp(`(${escaped})`, "gi"));
  return (
    <Text style={style} numberOfLines={numberOfLines}>
      {parts.map((part, i) =>
        part.toLowerCase() === highlight.toLowerCase()
          ? <Text key={i} style={{ backgroundColor: "#fef08a", fontWeight: "700" }}>{part}</Text>
          : part
      )}
    </Text>
  );
}

export default function SearchScreen() {
  const router = useRouter();
  const {
    editionTypes,
    subscriptions,
    currentSubscriber,
    currentInvoices,
    searchContent,
    persistEntity,
  } = useApp();

  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  const [results, setResults] = useState<ReaderSearchResult[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  const activeEditionTypes = useMemo(
    () => editionTypes.filter((t: any) => t.active),
    [editionTypes],
  );
  const totalPages = Math.ceil(total / PER_PAGE);
  const hasActiveFilters = Boolean(typeFilter || dateFrom || dateTo);

  const performSearch = useCallback(
    async (searchPage = 1) => {
      if (!query || query.trim().length < 2) return;
      setLoading(true);
      setHasSearched(true);
      setSearchError(null);
      setAiNotice(null);
      try {
        const params: Record<string, string> = { q: query.trim(), page: String(searchPage) };
        if (typeFilter) params.type = typeFilter;
        if (dateFrom) params.dateFrom = dateFrom;
        if (dateTo) params.dateTo = dateTo;
        const res = await searchContent(params as any);
        setResults(res);
        setTotal(res.length);
        setPage(searchPage);
      } catch (err: any) {
        const msg: string = err?.message ?? "";
        if (msg.includes("401") || msg.toLowerCase().includes("session") || msg.toLowerCase().includes("authentif")) {
          setSearchError("Votre session a expiré. Reconnectez-vous pour utiliser la recherche.");
        } else if (msg.includes("403") || msg.toLowerCase().includes("désactivé") || msg.toLowerCase().includes("disabled")) {
          setSearchError("La recherche avancée est désactivée par l'administration.");
        } else if (msg.toLowerCase().includes("ia") || msg.toLowerCase().includes("ai") || msg.toLowerCase().includes("quota") || msg.toLowerCase().includes("clé")) {
          setAiNotice(msg);
        } else if (msg) {
          setSearchError(msg);
        }
        setResults([]);
        setTotal(0);
      } finally {
        setLoading(false);
      }
    },
    [query, typeFilter, dateFrom, dateTo, searchContent],
  );

  function hasEditionAccess(editionDate: string): boolean {
    if (!currentSubscriber) return false;
    return subscriptions
      .filter((s: any) => s.subscriberId === currentSubscriber.id)
      .some((s: any) => {
        if (s.status === "suspendu" || s.status === "en_attente") return false;
        return isDateWithinSubscriptionPeriod(editionDate, s.startDate, s.endDate);
      });
  }

  function hasSingleEditionPurchase(editionId: string): boolean {
    return currentInvoices.some(
      (inv) => inv.status === "Payée" && inv.subscriptionId === `single-edition:${editionId}`,
    );
  }

  function hasPendingPurchase(editionId: string): boolean {
    return false; // Ancienne logique annulée
  }

  function canRead(result: ReaderSearchResult): boolean {
    return hasEditionAccess(result.editionDate) || hasSingleEditionPurchase(result.editionId);
  }

  function handleRead(result: ReaderSearchResult) {
    if (!currentSubscriber) return;
    router.push(`/(subscriber)/(tabs)/lecteur/${result.editionId}` as any);
  }

  function handlePurchase(result: ReaderSearchResult) {
    if (!currentSubscriber) return;
    const existing = currentInvoices.find(
      (inv) => inv.status === "Payée" && inv.subscriptionId === `single-edition:${result.editionId}`,
    );
    if (existing) {
      Alert.alert("Information", "Cette édition unique est déjà achetée.");
      return;
    }

    router.push({
      pathname: "/(subscriber)/payment",
      params: {
        editionId: result.editionId,
        editionTitle: result.editionTitle,
        editionDate: result.editionDate
      }
    });
  }

  function clearFilters() {
    setTypeFilter("");
    setDateFrom("");
    setDateTo("");
  }

  // ── Pagination helpers ──
  const pageResults = results.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <PageHeader title="Recherche" />
      <Screen>
        {/* ── Header ── */}
        <View style={s.header}>
          <Text style={s.title}>Recherche avancée</Text>
          <Text style={s.subtitle}>
            Explorez l'ensemble des éditions par mot-clé, rubrique, date ou numéro d'édition.
          </Text>
        </View>

        {/* ── Auth / AI notice banners ── */}
        {searchError && (
          <View style={s.errorBanner}>
            <Ionicons name="warning-outline" size={16} color="#92400e" style={{ marginTop: 1 }} />
            <View style={{ flex: 1 }}>
              <Text style={s.errorBannerText}>{searchError}</Text>
              {(searchError.toLowerCase().includes("session") || searchError.toLowerCase().includes("reconnectez")) && (
                <Pressable onPress={() => router.push("/(subscriber)/connexion" as any)} style={s.reconnectBtn}>
                  <Text style={s.reconnectBtnText}>Se reconnecter</Text>
                </Pressable>
              )}
            </View>
          </View>
        )}
        {aiNotice && !searchError && (
          <View style={s.aiNoticeBanner}>
            <Ionicons name="information-circle-outline" size={16} color="#0369a1" style={{ marginTop: 1 }} />
            <View style={{ flex: 1 }}>
              <Text style={s.aiNoticeText}>{aiNotice}</Text>
              <Text style={s.aiNoticeSubText}>La recherche par mots-clés continue de fonctionner.</Text>
            </View>
          </View>
        )}

        {/* ── Search bar ── */}
        <View style={s.searchRow}>
          <View style={s.searchInputWrap}>
            <Ionicons name="search-outline" size={18} color={Colors.textMuted} style={s.searchIcon} />
            <TextInput
              style={s.searchInput}
              value={query}
              onChangeText={setQuery}
              placeholder="Rechercher dans toutes les éditions…"
              placeholderTextColor={Colors.textMuted}
              returnKeyType="search"
              onSubmitEditing={() => performSearch(1)}
            />
          </View>
          <View style={s.searchActions}>
            <Pressable
              style={[s.filterBtn, hasActiveFilters && s.filterBtnActive]}
              onPress={() => setShowFilters(!showFilters)}
            >
              <Ionicons name="options-outline" size={16} color={hasActiveFilters ? Colors.primary : Colors.textMuted} />
              <Text style={[s.filterBtnText, hasActiveFilters && { color: Colors.primary }]}>Filtres</Text>
              {hasActiveFilters && (
                <View style={s.filterCount}>
                  <Text style={s.filterCountText}>
                    {[typeFilter, dateFrom, dateTo].filter(Boolean).length}
                  </Text>
                </View>
              )}
              <Ionicons
                name={showFilters ? "chevron-up" : "chevron-down"}
                size={12}
                color={Colors.textMuted}
              />
            </Pressable>
            <Pressable
              style={[s.searchBtn, (loading || query.trim().length < 2) && { opacity: 0.5 }]}
              onPress={() => performSearch(1)}
              disabled={loading || query.trim().length < 2}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={s.searchBtnText}>Rechercher</Text>
              )}
            </Pressable>
          </View>
        </View>

        {/* ── Filters panel ── */}
        {showFilters && (
          <Card style={s.filtersCard}>
            <Text style={s.filterLabel}>TYPE D'ÉDITION</Text>
            <View style={s.typeChips}>
              <Pressable
                style={[s.typeChip, !typeFilter && s.typeChipActive]}
                onPress={() => setTypeFilter("")}
              >
                <Text style={[s.typeChipText, !typeFilter && s.typeChipTextActive]}>Tous les types</Text>
              </Pressable>
              {activeEditionTypes.map((t: any) => (
                <Pressable
                  key={t.id}
                  style={[s.typeChip, typeFilter === t.code && s.typeChipActive]}
                  onPress={() => setTypeFilter(typeFilter === t.code ? "" : t.code)}
                >
                  <Text style={[s.typeChipText, typeFilter === t.code && s.typeChipTextActive]}>
                    {t.name}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View style={s.dateRow}>
              <View style={{ flex: 1 }}>
                <Text style={s.filterLabel}>DATE DÉBUT</Text>
                <TextInput
                  style={s.dateInput}
                  value={dateFrom}
                  onChangeText={setDateFrom}
                  placeholder="JJ/MM/AAAA"
                  placeholderTextColor={Colors.textMuted}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.filterLabel}>DATE FIN</Text>
                <TextInput
                  style={s.dateInput}
                  value={dateTo}
                  onChangeText={setDateTo}
                  placeholder="JJ/MM/AAAA"
                  placeholderTextColor={Colors.textMuted}
                />
              </View>
            </View>

            {hasActiveFilters && (
              <Pressable style={s.clearFilters} onPress={clearFilters}>
                <Ionicons name="close-outline" size={14} color={Colors.textMuted} />
                <Text style={s.clearFiltersText}>Réinitialiser les filtres</Text>
              </Pressable>
            )}
          </Card>
        )}

        {/* ── Results count ── */}
        {hasSearched && !loading && (
          <Text style={s.resultCount}>
            {total > 0
              ? `${total} résultat${total > 1 ? "s" : ""} trouvé${total > 1 ? "s" : ""} pour « ${query} »`
              : `Aucun résultat pour « ${query} »`}
          </Text>
        )}

        {/* ── Loading ── */}
        {loading && (
          <View style={s.loadingWrap}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        )}

        {/* ── Results ── */}
        {!loading && pageResults.length > 0 &&
          pageResults.map((result, idx) => {
            const accessible = canRead(result);
            const pending = hasPendingPurchase(result.editionId);

            return (
              <Card key={`${result.editionId}-${result.pageNumber}-${idx}`} style={s.resultCard}>
                <View style={s.resultBody}>
                  {/* Cover */}
                  <Image
                    source={{ uri: resolveAssetUrl(result.editionCover || ASSETS.ctCover1) }}
                    style={s.resultCover}
                    contentFit="cover"
                  />
                  {/* Content */}
                  <View style={{ flex: 1, minWidth: 0 }}>
                    {/* Title */}
                    {result.title ? (
                      <HighlightedText text={result.title} highlight={query} style={s.resultTitle} numberOfLines={1} />
                    ) : null}
                    {/* Meta */}
                    <View style={s.resultMeta}>
                      <View style={s.typeBadge}>
                        <Text style={s.typeBadgeText}>{result.editionTypeLabel}</Text>
                      </View>
                      <View style={s.metaItem}>
                        <Ionicons name="calendar-outline" size={11} color={Colors.textMuted} />
                        <Text style={s.metaText}>{result.editionDate}</Text>
                      </View>
                      <View style={s.metaItem}>
                        <Ionicons name="document-text-outline" size={11} color={Colors.textMuted} />
                        <Text style={s.metaText}>Page {result.pageNumber}</Text>
                      </View>
                      {result.section ? (
                        <View style={s.sectionTag}>
                          <Ionicons name="layers-outline" size={11} color={Colors.textMuted} />
                          <Text style={s.metaText}>{result.section}</Text>
                        </View>
                      ) : null}
                    </View>

                    {/* Out of subscription */}
                    {!accessible && (
                      <View style={s.outBadge}>
                        <Text style={s.outBadgeText}>Hors abonnement</Text>
                      </View>
                    )}

                    {/* Excerpt */}
                    <HighlightedText text={result.excerpt} highlight={query} style={s.excerpt} numberOfLines={3} />

                    {/* Actions */}
                    <View style={s.actionRow}>
                      {accessible ? (
                        <>
                          <Pressable style={s.readBtn} onPress={() => handleRead(result)}>
                            <Ionicons name="book-outline" size={14} color="#fff" />
                            <Text style={s.readBtnText}>Ouvrir à la page {result.pageNumber}</Text>
                          </Pressable>
                          <Pressable
                            style={s.secondaryBtn}
                            onPress={() => router.push(`/(subscriber)/(tabs)/lecteur/${result.editionId}` as any)}
                          >
                            <Text style={s.secondaryBtnText}>Lire l'édition</Text>
                          </Pressable>
                        </>
                      ) : (
                        <>
                          <Pressable
                            style={[s.purchaseBtn, pending && { opacity: 0.5 }]}
                            onPress={() => handlePurchase(result)}
                            disabled={pending}
                          >
                            <Ionicons name="cart-outline" size={14} color="#b45309" />
                            <Text style={s.purchaseBtnText}>
                              {pending ? "En attente" : "Acheter cette édition"}
                            </Text>
                          </Pressable>
                          <Text style={s.outLabel}>Non inclus dans votre abonnement</Text>
                        </>
                      )}
                    </View>
                  </View>
                </View>
              </Card>
            );
          })}

        {/* ── Empty state ── */}
        {!loading && hasSearched && results.length === 0 && (
          <View style={s.emptyWrap}>
            <Ionicons name="search-outline" size={48} color={Colors.textMuted + "40"} />
            <Text style={s.emptyTitle}>Aucun résultat</Text>
            <Text style={s.emptyDesc}>
              Essayez un autre mot-clé ou modifiez vos filtres de recherche.
            </Text>
          </View>
        )}

        {/* ── Initial state ── */}
        {!loading && !hasSearched && (
          <View style={s.emptyWrap}>
            <View style={s.initialIcon}>
              <Ionicons name="search" size={40} color={Colors.primary} />
            </View>
            <Text style={s.emptyTitle}>Explorez vos éditions</Text>
            <Text style={s.emptyDesc}>
              Saisissez un mot-clé pour rechercher dans toutes les éditions du journal.
              Retrouvez instantanément un article, un sujet ou une information archivée.
            </Text>
          </View>
        )}

        {/* ── Pagination ── */}
        {!loading && totalPages > 1 && (
          <View style={s.pagination}>
            <Pressable
              style={[s.pageBtn, page <= 1 && { opacity: 0.3 }]}
              onPress={() => { setPage(page - 1); performSearch(page - 1); }}
              disabled={page <= 1}
            >
              <Ionicons name="chevron-back" size={16} color={Colors.text} />
            </Pressable>
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
              let pageNum: number;
              if (totalPages <= 5) pageNum = i + 1;
              else if (page <= 3) pageNum = i + 1;
              else if (page >= totalPages - 2) pageNum = totalPages - 4 + i;
              else pageNum = page - 2 + i;
              return (
                <Pressable
                  key={pageNum}
                  style={[s.pageBtn, pageNum === page && s.pageBtnActive]}
                  onPress={() => { setPage(pageNum); performSearch(pageNum); }}
                >
                  <Text style={[s.pageBtnText, pageNum === page && s.pageBtnTextActive]}>
                    {pageNum}
                  </Text>
                </Pressable>
              );
            })}
            <Pressable
              style={[s.pageBtn, page >= totalPages && { opacity: 0.3 }]}
              onPress={() => { setPage(page + 1); performSearch(page + 1); }}
              disabled={page >= totalPages}
            >
              <Ionicons name="chevron-forward" size={16} color={Colors.text} />
            </Pressable>
          </View>
        )}
      </Screen>
    </View>
  );
}

const s = StyleSheet.create({
  header: { alignItems: "center", gap: 4 },
  title: { fontSize: 22, fontWeight: "800", color: Colors.text },
  subtitle: { fontSize: 13, color: Colors.textMuted, textAlign: "center" },

  // Search bar
  searchRow: { gap: Spacing.sm },
  searchInputWrap: { flexDirection: "row", alignItems: "center", borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface, paddingHorizontal: 12 },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, height: 48, fontSize: 14, color: Colors.text },
  searchActions: { flexDirection: "row", gap: Spacing.sm },
  filterBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 10, borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.border },
  filterBtnActive: { borderColor: Colors.primary },
  filterBtnText: { fontSize: 12, color: Colors.textMuted },
  filterCount: { width: 16, height: 16, borderRadius: 8, backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center" },
  filterCountText: { color: "#fff", fontSize: 9, fontWeight: "800" },
  searchBtn: { flex: 1, backgroundColor: Colors.primary, borderRadius: Radius.sm, alignItems: "center", justifyContent: "center", paddingVertical: 10 },
  searchBtnText: { color: "#fff", fontSize: 13, fontWeight: "700" },

  // Filters
  filtersCard: { gap: Spacing.md },
  filterLabel: { fontSize: 10, fontWeight: "700", color: Colors.textMuted, letterSpacing: 1, textTransform: "uppercase", marginBottom: 4 },
  typeChips: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.xs },
  typeChip: { borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: Colors.surface },
  typeChipActive: { borderColor: Colors.primary, backgroundColor: Colors.primarySoft },
  typeChipText: { fontSize: 12, color: Colors.textMuted },
  typeChipTextActive: { color: Colors.primary, fontWeight: "700" },
  dateRow: { flexDirection: "row", gap: Spacing.md },
  dateInput: { height: 36, borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 10, fontSize: 13, color: Colors.text, backgroundColor: Colors.surface },
  clearFilters: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start" },
  clearFiltersText: { fontSize: 12, color: Colors.textMuted },

  // Result count
  resultCount: { fontSize: 13, color: Colors.textMuted },

  // Loading
  loadingWrap: { paddingVertical: 48, alignItems: "center" },

  // Result card
  resultCard: { padding: 0, overflow: "hidden" },
  resultBody: { flexDirection: "row", gap: 0 },
  resultCover: { width: 72, minHeight: 120, backgroundColor: Colors.surfaceMuted },
  resultTitle: { fontSize: 14, fontWeight: "800", color: Colors.text },
  resultMeta: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6, marginTop: 4 },
  typeBadge: { backgroundColor: Colors.primarySoft, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  typeBadgeText: { fontSize: 10, fontWeight: "700", color: Colors.primary },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 3 },
  metaText: { fontSize: 10, color: Colors.textMuted },
  sectionTag: { flexDirection: "row", alignItems: "center", gap: 3, backgroundColor: Colors.surfaceMuted, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },

  outBadge: { alignSelf: "flex-start", backgroundColor: "#fef3c7", borderRadius: Radius.sm, paddingHorizontal: 8, paddingVertical: 3, marginTop: 4 },
  outBadgeText: { fontSize: 9, fontWeight: "800", color: "#b45309" },

  excerpt: { fontSize: 13, color: Colors.textMuted, lineHeight: 18, marginTop: 6, paddingRight: Spacing.sm },
  actionRow: { flexDirection: "row", alignItems: "center", gap: Spacing.sm, flexWrap: "wrap", marginTop: 8, paddingBottom: 4 },

  readBtn: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: Colors.primary, borderRadius: Radius.sm, paddingHorizontal: 10, paddingVertical: 6 },
  readBtnText: { fontSize: 11, fontWeight: "700", color: "#fff" },
  secondaryBtn: { borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 10, paddingVertical: 6 },
  secondaryBtnText: { fontSize: 11, color: Colors.text },
  purchaseBtn: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: Radius.sm, borderWidth: 1, borderColor: "#fcd34d", paddingHorizontal: 10, paddingVertical: 6 },
  purchaseBtnText: { fontSize: 11, fontWeight: "600", color: "#b45309" },
  outLabel: { fontSize: 10, color: Colors.textMuted },

  // Empty / initial
  emptyWrap: { paddingVertical: 48, alignItems: "center", gap: Spacing.md },
  initialIcon: { width: 72, height: 72, borderRadius: 16, backgroundColor: Colors.primarySoft, alignItems: "center", justifyContent: "center" },
  emptyTitle: { fontSize: 18, fontWeight: "800", color: Colors.text },
  emptyDesc: { fontSize: 13, color: Colors.textMuted, textAlign: "center", maxWidth: 300, lineHeight: 20 },

  // Pagination
  pagination: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6, paddingTop: Spacing.md },
  pageBtn: { width: 32, height: 32, borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.border, alignItems: "center", justifyContent: "center" },
  pageBtnActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  pageBtnText: { fontSize: 12, color: Colors.text },
  pageBtnTextActive: { color: "#fff", fontWeight: "700" },

  // Auth / AI banners
  errorBanner: { flexDirection: "row", alignItems: "flex-start", gap: 8, backgroundColor: "#fffbeb", borderWidth: 1, borderColor: "#fcd34d", borderRadius: Radius.md, padding: Spacing.md },
  errorBannerText: { fontSize: 13, color: "#92400e", lineHeight: 18, flex: 1 },
  reconnectBtn: { alignSelf: "flex-start", marginTop: 8, backgroundColor: "#92400e", borderRadius: Radius.sm, paddingHorizontal: 12, paddingVertical: 6 },
  reconnectBtnText: { fontSize: 12, fontWeight: "700", color: "#fff" },
  aiNoticeBanner: { flexDirection: "row", alignItems: "flex-start", gap: 8, backgroundColor: "#f0f9ff", borderWidth: 1, borderColor: "#bae6fd", borderRadius: Radius.md, padding: Spacing.md },
  aiNoticeText: { fontSize: 13, color: "#0369a1", lineHeight: 18, flex: 1 },
  aiNoticeSubText: { fontSize: 11, color: "#0284c7", marginTop: 3 },
});
