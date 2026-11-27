import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Card, Screen } from "@/components/ct-ui";
import { PageHeader } from "@/components/page-header";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { useApp } from "@/contexts/app-context";
import { useRefreshOnFocus } from "@/hooks/use-refresh-on-focus";
import { parseFrDate } from "@/lib/helpers";

function parseAmount(raw: string) {
  return Number(String(raw).replace(/[^\d]/g, "")) || 0;
}
function formatCurrency(v: number) {
  return v.toLocaleString("fr-FR") + " FCFA";
}
function getCategoryLabel(c: string) {
  const m: Record<string, string> = {
    personnel: "Personnel",
    institution: "Institution",
    entreprise: "Entreprise",
    diaspora: "Diaspora",
    organisation_internationale: "Org. internationale",
  };
  return m[c] || c;
}

const PERIOD_PRESETS = [
  { id: "7d", label: "7j", days: 7 },
  { id: "30d", label: "30j", days: 30 },
  { id: "90d", label: "3m", days: 90 },
  { id: "6m", label: "6m", days: 180 },
  { id: "12m", label: "12m", days: 365 },
  { id: "all", label: "Tout", days: 99999 },
] as const;

const TABS = [
  { id: "ventes" as const, label: "Ventes & CA", icon: "wallet-outline" as const },
  { id: "audience" as const, label: "Audience", icon: "people-outline" as const },
];
type TabId = "ventes" | "audience";

const BAR_COLORS = ["#1B4332", "#2D6A4F", "#40916C", "#52B788", "#74C69D", "#95D5B2", "#B7E4C7", "#D8F3DC"];
const MONTHS_FR = ["Jan", "Fév", "Mars", "Avr", "Mai", "Juin", "Juil", "Août", "Sep", "Oct", "Nov", "Déc"];

export default function AdminAnalyticsScreen() {
  const { editions, subscribers, subscriptions, invoices, offers, stats } = useApp();
  useRefreshOnFocus();

  const [tab, setTab] = useState<TabId>("ventes");
  const [period, setPeriod] = useState("12m");

  const cutoff = useMemo(() => {
    const p = PERIOD_PRESETS.find((x) => x.id === period) || PERIOD_PRESETS[4];
    const d = new Date();
    d.setDate(d.getDate() - p.days);
    return d;
  }, [period]);

  const fSubs = useMemo(() => subscriptions.filter((s) => parseFrDate(s.startDate) >= cutoff), [subscriptions, cutoff]);
  const fInv = useMemo(() => invoices.filter((i) => parseFrDate(i.date) >= cutoff), [invoices, cutoff]);

  const kpis = useMemo(() => {
    const totalRevenue = fInv.filter((i) => i.status === "Payée").reduce((a, i) => a + parseAmount(i.amount), 0);
    const pendingRevenue = fInv.filter((i) => i.status === "En attente").reduce((a, i) => a + parseAmount(i.amount), 0);
    const totalSales = fSubs.length;
    const activeSubs = fSubs.filter((s) => s.status === "actif").length;
    const avgTicket = totalSales > 0 ? Math.round(totalRevenue / totalSales) : 0;
    return { totalRevenue, pendingRevenue, totalSales, activeSubs, avgTicket };
  }, [fSubs, fInv]);

  const revenueByOffer = useMemo(() => {
    const map = new Map<string, { name: string; revenue: number; count: number }>();
    fSubs.forEach((sub) => {
      const o = offers.find((x) => String(x.id) === sub.offerId);
      const name = o?.name || sub.offer || "Personnalisé";
      const p = map.get(name) || { name, revenue: 0, count: 0 };
      p.revenue += parseAmount(sub.amount);
      p.count += 1;
      map.set(name, p);
    });
    return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue);
  }, [fSubs, offers]);

  const revenueByCategory = useMemo(() => {
    const map = new Map<string, { name: string; revenue: number; count: number }>();
    fSubs.forEach((sub) => {
      const s = subscribers.find((x) => x.id === sub.subscriberId);
      const label = getCategoryLabel(s?.category || "non défini");
      const p = map.get(label) || { name: label, revenue: 0, count: 0 };
      p.revenue += parseAmount(sub.amount);
      p.count += 1;
      map.set(label, p);
    });
    return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue);
  }, [fSubs, subscribers]);

  const paymentMethods = useMemo(() => {
    const map = new Map<string, number>();
    fSubs.forEach((s) => {
      const m = s.paymentMethod || "Non renseigné";
      map.set(m, (map.get(m) || 0) + 1);
    });
    return Array.from(map.entries()).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
  }, [fSubs]);

  const topSubscribers = useMemo(() => {
    const map = new Map<string, { name: string; email: string; revenue: number; count: number }>();
    fSubs.forEach((sub) => {
      const s = subscribers.find((x) => x.id === sub.subscriberId);
      if (!s) return;
      const p = map.get(s.id) || { name: s.name, email: s.email, revenue: 0, count: 0 };
      p.revenue += parseAmount(sub.amount);
      p.count += 1;
      map.set(s.id, p);
    });
    return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 10);
  }, [fSubs, subscribers]);

  const editionViews = useMemo(
    () => editions.filter((e) => e.status === "published").slice(0, 10).reverse().map((e) => ({ title: e.title.slice(0, 20), views: e.views || 0 })),
    [editions],
  );

  const monthlyGrowth = useMemo(() => {
    const map = new Map<string, number>();
    subscriptions.forEach((s) => {
      const d = parseFrDate(s.startDate);
      const k = MONTHS_FR[d.getMonth()] + " " + String(d.getFullYear()).slice(2);
      map.set(k, (map.get(k) || 0) + 1);
    });
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b)).slice(-6).map(([label, count]) => ({ label, count }));
  }, [subscriptions]);

  const maxBar = (arr: any[], key: string) => Math.max(1, ...arr.map((x) => x[key] || 0));

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <PageHeader title="Statistiques" back />
      <Screen>
        <View style={st.tabs}>
          {TABS.map((t) => (
            <Pressable key={t.id} style={[st.tab, tab === t.id && st.tabActive]} onPress={() => setTab(t.id)}>
              <Ionicons name={t.icon} size={14} color={tab === t.id ? Colors.primary : Colors.textMuted} />
              <Text style={[st.tabText, tab === t.id && st.tabTextActive]}>{t.label}</Text>
            </Pressable>
          ))}
        </View>

        {tab === "ventes" && (
          <View style={st.chips}>
            {PERIOD_PRESETS.map((p) => (
              <Pressable key={p.id} style={[st.chip, period === p.id && st.chipActive]} onPress={() => setPeriod(p.id)}>
                <Text style={[st.chipText, period === p.id && st.chipTextActive]}>{p.label}</Text>
              </Pressable>
            ))}
          </View>
        )}

        {tab === "ventes" ? (
          <>
            <View style={st.kpiGrid}>
              {[
                { label: "CA total", value: formatCurrency(kpis.totalRevenue), color: "#059669" },
                { label: "En attente", value: formatCurrency(kpis.pendingRevenue), color: "#f59e0b" },
                { label: "Ventes", value: String(kpis.totalSales), color: "#3b82f6" },
                { label: "Actifs", value: String(kpis.activeSubs), color: "#8b5cf6" },
                { label: "Panier moyen", value: formatCurrency(kpis.avgTicket), color: "#ef4444" },
              ].map((k) => (
                <View key={k.label} style={st.kpiCard}>
                  <View style={[st.kpiDot, { backgroundColor: k.color }]} />
                  <Text style={st.kpiLabel}>{k.label}</Text>
                  <Text style={st.kpiValue}>{k.value}</Text>
                </View>
              ))}
            </View>

            <Card>
              <Text style={st.sectionH}>CA par type d'offre</Text>
              {revenueByOffer.length > 0 ? revenueByOffer.map((item, i) => (
                <View key={item.name} style={st.barRow}>
                  <Text style={st.barLabel} numberOfLines={1}>{item.name}</Text>
                  <View style={st.barTrack}>
                    <View style={[st.barFill, { width: `${(item.revenue / maxBar(revenueByOffer, "revenue")) * 100}%`, backgroundColor: BAR_COLORS[i % BAR_COLORS.length] }]} />
                  </View>
                  <Text style={st.barValue}>{formatCurrency(item.revenue)}</Text>
                </View>
              )) : <Text style={st.empty}>Aucune donnée</Text>}
            </Card>

            <Card>
              <Text style={st.sectionH}>Répartition par catégorie</Text>
              {revenueByCategory.length > 0 ? revenueByCategory.map((item, i) => {
                const total = revenueByCategory.reduce((a, b) => a + b.revenue, 0) || 1;
                const pct = Math.round((item.revenue / total) * 100);
                return (
                  <View key={item.name} style={st.barRow}>
                    <Text style={st.barLabel} numberOfLines={1}>{item.name}</Text>
                    <View style={st.barTrack}>
                      <View style={[st.barFill, { width: `${pct}%`, backgroundColor: BAR_COLORS[i % BAR_COLORS.length] }]} />
                    </View>
                    <Text style={st.barValue}>{pct}%</Text>
                  </View>
                );
              }) : <Text style={st.empty}>Aucune donnée</Text>}
            </Card>

            <Card>
              <Text style={st.sectionH}>Modes de paiement</Text>
              {paymentMethods.length > 0 ? paymentMethods.map((pm, i) => (
                <View key={pm.name} style={st.barRow}>
                  <Text style={st.barLabel}>{pm.name}</Text>
                  <View style={st.barTrack}>
                    <View style={[st.barFill, { width: `${(pm.count / maxBar(paymentMethods, "count")) * 100}%`, backgroundColor: BAR_COLORS[i % BAR_COLORS.length] }]} />
                  </View>
                  <Text style={st.barValue}>{pm.count}</Text>
                </View>
              )) : <Text style={st.empty}>Aucune donnée</Text>}
            </Card>

            <Card>
              <Text style={st.sectionH}>Top 10 abonnés (par CA)</Text>
              {topSubscribers.length > 0 ? topSubscribers.map((sub, i) => (
                <View key={sub.email} style={st.topRow}>
                  <Text style={st.topRank}>{i + 1}</Text>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={st.topName} numberOfLines={1}>{sub.name}</Text>
                    <Text style={st.topEmail} numberOfLines={1}>{sub.email}</Text>
                  </View>
                  <View style={{ alignItems: "flex-end" }}>
                    <Text style={st.topRevenue}>{formatCurrency(sub.revenue)}</Text>
                    <Text style={st.topCount}>{sub.count} abon.</Text>
                  </View>
                </View>
              )) : <Text style={st.empty}>Aucune donnée</Text>}
            </Card>
          </>
        ) : (
          <>
            <View style={st.kpiGrid}>
              {[
                { label: "Total abonnés", value: String(stats.totalSubscribers), color: "#8b5cf6" },
                { label: "Actifs", value: String(stats.activeSubscriptions), color: "#059669" },
                { label: "Taux renouvellement", value: stats.renewalRate + "%", color: "#3b82f6" },
                { label: "Vues moy./édition", value: String(stats.avgDailyViews), color: "#f59e0b" },
              ].map((k) => (
                <View key={k.label} style={st.kpiCard}>
                  <View style={[st.kpiDot, { backgroundColor: k.color }]} />
                  <Text style={st.kpiLabel}>{k.label}</Text>
                  <Text style={st.kpiValue}>{k.value}</Text>
                </View>
              ))}
            </View>

            <Card>
              <Text style={st.sectionH}>Vues (dernières éditions)</Text>
              {editionViews.length > 0 ? editionViews.map((e, i) => (
                <View key={e.title + i} style={st.barRow}>
                  <Text style={[st.barLabel, { maxWidth: 120 }]} numberOfLines={1}>{e.title}</Text>
                  <View style={st.barTrack}>
                    <View style={[st.barFill, { width: `${(e.views / maxBar(editionViews, "views")) * 100}%`, backgroundColor: BAR_COLORS[i % BAR_COLORS.length] }]} />
                  </View>
                  <Text style={st.barValue}>{e.views}</Text>
                </View>
              )) : <Text style={st.empty}>Aucune édition publiée</Text>}
            </Card>

            <Card>
              <Text style={st.sectionH}>Nouveaux abonnements / mois</Text>
              {monthlyGrowth.length > 0 ? monthlyGrowth.map((m, i) => (
                <View key={m.label} style={st.barRow}>
                  <Text style={st.barLabel}>{m.label}</Text>
                  <View style={st.barTrack}>
                    <View style={[st.barFill, { width: `${(m.count / maxBar(monthlyGrowth, "count")) * 100}%`, backgroundColor: BAR_COLORS[i % BAR_COLORS.length] }]} />
                  </View>
                  <Text style={st.barValue}>{m.count}</Text>
                </View>
              )) : <Text style={st.empty}>Aucune donnée</Text>}
            </Card>
          </>
        )}
      </Screen>
    </View>
  );
}

const st = StyleSheet.create({
  tabs: { flexDirection: "row", borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surfaceMuted, padding: 3, gap: 3 },
  tab: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 8, borderRadius: Radius.sm },
  tabActive: { backgroundColor: Colors.surface, shadowColor: "#000", shadowOpacity: 0.06, shadowOffset: { width: 0, height: 1 }, shadowRadius: 2, elevation: 1 },
  tabText: { fontSize: 12, fontWeight: "600", color: Colors.textMuted },
  tabTextActive: { color: Colors.primary, fontWeight: "700" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.xs },
  chip: { borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: Colors.surface },
  chipActive: { borderColor: Colors.primary, backgroundColor: Colors.primarySoft },
  chipText: { fontSize: 12, color: Colors.textMuted },
  chipTextActive: { color: Colors.primary, fontWeight: "700" },
  kpiGrid: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm },
  kpiCard: { width: "47%" as any, flexGrow: 1, backgroundColor: Colors.surface, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, padding: Spacing.md },
  kpiDot: { width: 8, height: 8, borderRadius: 4, marginBottom: 6 },
  kpiLabel: { fontSize: 11, color: Colors.textMuted },
  kpiValue: { fontSize: 16, fontWeight: "800", color: Colors.text, marginTop: 2 },
  sectionH: { fontSize: 14, fontWeight: "800", color: Colors.text, marginBottom: 8 },
  barRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 6 },
  barLabel: { fontSize: 11, color: Colors.text, fontWeight: "600", width: 90 },
  barTrack: { flex: 1, height: 8, borderRadius: 4, backgroundColor: Colors.surfaceMuted, overflow: "hidden" },
  barFill: { height: 8, borderRadius: 4 },
  barValue: { fontSize: 11, fontWeight: "700", color: Colors.text, width: 70, textAlign: "right" },
  topRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.border + "30" },
  topRank: { fontSize: 14, fontWeight: "800", color: Colors.textMuted, width: 20 },
  topName: { fontSize: 13, fontWeight: "700", color: Colors.text },
  topEmail: { fontSize: 10, color: Colors.textMuted },
  topRevenue: { fontSize: 12, fontWeight: "700", color: Colors.text },
  topCount: { fontSize: 10, color: Colors.textMuted },
  empty: { fontSize: 12, color: Colors.textMuted, textAlign: "center", paddingVertical: 20 },
});
