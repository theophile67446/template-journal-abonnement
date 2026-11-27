import { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Card, EmptyState, Input, Screen } from "@/components/ct-ui";
import { PageHeader } from "@/components/page-header";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { useApp } from "@/contexts/app-context";
import { useRefreshOnFocus } from "@/hooks/use-refresh-on-focus";
import { normalizeSearch } from "@/lib/helpers";

export default function AdminLogsScreen() {
  const { activityLogs } = useApp();
  useRefreshOnFocus();
  const [query, setQuery] = useState("");

  const filtered = useMemo(() =>
    activityLogs.filter((log) =>
      !query || normalizeSearch(`${log.actor} ${log.action} ${log.target} ${log.ip}`).includes(normalizeSearch(query)),
    ),
    [activityLogs, query],
  );

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <PageHeader title="Journal d'activité" back />
      <Screen>
        <Text style={s.title}>Journal d'activité</Text>

        <Input value={query} onChangeText={setQuery} placeholder="Rechercher dans les logs..." />

        {filtered.length > 0 ? (
          filtered.map((log) => (
            <Card key={log.id} style={s.logCard}>
              <View style={s.logHeader}>
                <View style={s.logIconWrap}>
                  <Ionicons name="time-outline" size={14} color={Colors.primary} />
                </View>
                <Text style={s.actorText} numberOfLines={1}>{log.actor}</Text>
                <Text style={s.dateText}>{log.date}</Text>
              </View>
              <Text style={s.actionText} numberOfLines={2}>
                {log.action} → <Text style={s.targetText}>{log.target}</Text>
              </Text>
              {log.ip ? (
                <View style={s.ipWrap}>
                  <Ionicons name="globe-outline" size={10} color={Colors.textMuted} />
                  <Text style={s.ipText}>{log.ip}</Text>
                </View>
              ) : null}
            </Card>
          ))
        ) : (
          <EmptyState title="Aucune activité" subtitle="Le journal ne contient aucun événement." />
        )}
      </Screen>
    </View>
  );
}

const s = StyleSheet.create({
  title: { fontSize: 20, fontWeight: "800", color: Colors.text },

  logCard: { padding: Spacing.sm, gap: 6 },
  logHeader: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  logIconWrap: { width: 28, height: 28, borderRadius: Radius.sm, backgroundColor: Colors.primarySoft, alignItems: "center", justifyContent: "center" },
  dateText: { fontSize: 10, color: Colors.textMuted, marginLeft: "auto" },
  actorText: { fontSize: 13, fontWeight: "700", color: Colors.text, flex: 1 },
  actionText: { fontSize: 12, color: Colors.text, lineHeight: 18 },
  targetText: { fontWeight: "600", color: Colors.textMuted },

  ipWrap: { flexDirection: "row", alignItems: "center", gap: 3 },
  ipText: { fontSize: 9, color: Colors.textMuted },
});
