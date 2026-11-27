import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Button, Card, Screen } from "@/components/ct-ui";
import { PageHeader } from "@/components/page-header";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { useApp } from "@/contexts/app-context";
import { useRefreshOnFocus } from "@/hooks/use-refresh-on-focus";
import { parseFrDate } from "@/lib/helpers";

export default function AdminDashboardScreen() {
  const router = useRouter();
  const { currentAdmin, stats, editions, subscribers, subscriptions, supportTickets, activityLogs } = useApp();
  useRefreshOnFocus();

  const today = new Date();
  const publishedEditions = editions.filter((e) => e.status === "published").length;
  const expiringSoon = subscriptions.filter((s) => {
    const diff = Math.ceil((parseFrDate(s.endDate).getTime() - today.getTime()) / 86400000);
    return s.status === "actif" && diff >= 0 && diff <= 7;
  }).length;
  const blockedAccounts = subscribers.filter((s) => s.status === "suspendu").length;
  const pendingTickets = supportTickets.filter((t) => t.status !== "résolu").length;
  const draftEditions = editions.filter((e) => e.status === "draft").length;

  const categoryData = useMemo(() => {
    const acc: Record<string, number> = {};
    subscribers.forEach((s) => { acc[s.category] = (acc[s.category] || 0) + 1; });
    return Object.entries(acc).map(([name, value]) => ({ name, value }));
  }, [subscribers]);

  const kpiCards = [
    { label: "Abonnés actifs", value: stats.activeSubscriptions, icon: "people-outline" as const, color: "#059669" },
    { label: "Revenus mensuels", value: stats.monthlyRevenue, icon: "card-outline" as const, color: "#3b82f6" },
    { label: "Éditions publiées", value: publishedEditions, icon: "newspaper-outline" as const, color: "#8b5cf6" },
    { label: "Abonnements à relancer", value: expiringSoon, icon: "alert-circle-outline" as const, color: "#f59e0b" },
  ];

  const alerts = [
    { label: "Comptes bloqués à débloquer", value: blockedAccounts, detail: "Vérifier les dépassements d'appareils et les suspensions manuelles.", color: "#ef4444", bg: "#fef2f2" },
    { label: "Tickets support en attente", value: pendingTickets, detail: "Les demandes PDF et renouvellement doivent être traitées en priorité.", color: "#3b82f6", bg: "#eff6ff" },
    { label: "Éditions en brouillon", value: draftEditions, detail: "Compléter la validation éditoriale avant publication.", color: "#f59e0b", bg: "#fffbeb" },
  ];

  const recommendedActions = [
    { title: "Relancer les abonnements à risque", description: `${expiringSoon} abonnement(s) expirent dans les 7 prochains jours.`, action: "Ouvrir les notifications", target: "/(admin)/(tabs)/notifications" },
    { title: "Vider la file support", description: `${pendingTickets} ticket(s) nécessitent une action côté support.`, action: "Traiter les tickets", target: "/(admin)/(tabs)/support" },
    { title: "Publier ou corriger les brouillons", description: `${draftEditions} édition(s) sont encore hors kiosque.`, action: "Vérifier les éditions", target: "/(admin)/(tabs)/editions" },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <PageHeader title="Tableau de bord" />
      <Screen>
        {/* ── KPIs ── */}
        <View style={s.kpiGrid}>
          {kpiCards.map((card) => (
            <View key={card.label} style={s.kpiCard}>
              <View style={[s.kpiIcon, { backgroundColor: card.color + "15" }]}>
                <Ionicons name={card.icon} size={18} color={card.color} />
              </View>
              <Text style={s.kpiLabel}>{card.label}</Text>
              <Text style={s.kpiValue}>{typeof card.value === "number" ? card.value.toLocaleString("fr-FR") : card.value}</Text>
            </View>
          ))}
        </View>

        {/* ── Répartition par catégorie ── */}
        <Card>
          <Text style={s.sectionH}>Répartition par catégorie</Text>
          {categoryData.map((c) => (
            <View key={c.name} style={s.catRow}>
              <View style={s.catDot} />
              <Text style={s.catName}>{c.name}</Text>
              <Text style={s.catValue}>{c.value}</Text>
            </View>
          ))}
        </Card>

        {/* ── Points de vigilance ── */}
        <Card>
          <View style={s.sectionRow}>
            <Text style={s.sectionH}>Points de vigilance</Text>
            <View style={s.prioTag}><Text style={s.prioTagText}>Priorité opérationnelle</Text></View>
          </View>
          {alerts.map((a) => (
            <View key={a.label} style={[s.alertCard, { backgroundColor: a.bg, borderColor: a.color + "30" }]}>
              <View style={{ flex: 1 }}>
                <Text style={[s.alertLabel, { color: a.color }]}>{a.label}</Text>
                <Text style={[s.alertDetail, { color: a.color + "cc" }]}>{a.detail}</Text>
              </View>
              <Text style={[s.alertValue, { color: a.color }]}>{a.value}</Text>
            </View>
          ))}
        </Card>

        {/* ── Actions recommandées ── */}
        <Card>
          <View style={s.sectionRow}>
            <Ionicons name="headset-outline" size={16} color={Colors.primary} />
            <Text style={s.sectionH}>Actions recommandées</Text>
          </View>
          {recommendedActions.map((item) => (
            <View key={item.title} style={s.actionCard}>
              <Text style={s.actionTitle}>{item.title}</Text>
              <Text style={s.actionDesc}>{item.description}</Text>
              <Button label={item.action} variant="secondary" onPress={() => router.push(item.target as any)} />
            </View>
          ))}
        </Card>

        {/* ── Activité récente ── */}
        <Card style={{ padding: 0 }}>
          <View style={s.activityHeader}>
            <Text style={s.sectionH}>Activité récente</Text>
          </View>
          {activityLogs.slice(0, 6).map((log) => (
            <View key={log.id} style={s.logRow}>
              <View style={s.logIcon}>
                <Ionicons name="time-outline" size={14} color={Colors.primary} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={s.logText} numberOfLines={1}>
                  <Text style={{ fontWeight: "700" }}>{log.actor}</Text> — {log.action} → <Text style={{ fontWeight: "600" }}>{log.target}</Text>
                </Text>
              </View>
              <Text style={s.logDate}>{log.date}</Text>
            </View>
          ))}
        </Card>
      </Screen>
    </View>
  );
}

const s = StyleSheet.create({
  kpiGrid: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm },
  kpiCard: { width: "48%", flexGrow: 1, backgroundColor: Colors.surface, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, padding: Spacing.md },
  kpiIcon: { width: 36, height: 36, borderRadius: Radius.md, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  kpiLabel: { fontSize: 12, color: Colors.textMuted },
  kpiValue: { fontSize: 20, fontWeight: "800", color: Colors.text, marginTop: 2 },

  sectionH: { fontSize: 14, fontWeight: "800", color: Colors.text },
  sectionRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 8 },

  catRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 4 },
  catDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.primary },
  catName: { flex: 1, fontSize: 12, color: Colors.textMuted },
  catValue: { fontSize: 13, fontWeight: "700", color: Colors.text },

  prioTag: { backgroundColor: Colors.surfaceMuted, borderRadius: Radius.pill, paddingHorizontal: 8, paddingVertical: 3 },
  prioTagText: { fontSize: 9, fontWeight: "700", color: Colors.textMuted, textTransform: "uppercase" },

  alertCard: { flexDirection: "row", alignItems: "center", gap: Spacing.md, padding: Spacing.md, borderRadius: Radius.md, borderWidth: 1 },
  alertLabel: { fontSize: 13, fontWeight: "700" },
  alertDetail: { fontSize: 11, marginTop: 2 },
  alertValue: { fontSize: 24, fontWeight: "800" },

  actionCard: { padding: Spacing.md, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surfaceMuted + "30", gap: 4 },
  actionTitle: { fontSize: 13, fontWeight: "700", color: Colors.text },
  actionDesc: { fontSize: 11, color: Colors.textMuted },

  activityHeader: { padding: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.border },
  logRow: { flexDirection: "row", alignItems: "center", gap: Spacing.sm, paddingHorizontal: Spacing.md, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.border + "50" },
  logIcon: { width: 28, height: 28, borderRadius: Radius.sm, backgroundColor: Colors.primarySoft, alignItems: "center", justifyContent: "center" },
  logText: { fontSize: 12, color: Colors.text },
  logDate: { fontSize: 10, color: Colors.textMuted },
});
