import { useMemo, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Button, Card, EmptyState, Input, Screen } from "@/components/ct-ui";
import { PageHeader } from "@/components/page-header";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { useApp } from "@/contexts/app-context";
import { useRefreshOnFocus } from "@/hooks/use-refresh-on-focus";
import { formatDateTime } from "@/lib/helpers";

const AUDIENCE_MAP: Record<string, string> = {
  all: "Tous les abonnés",
  active: "Abonnés actifs",
  expired: "Abonnés expirés",
  manual: "Sélection manuelle",
};

function getAudienceCount(key: string, subscribers: any[]) {
  if (key === "active") return subscribers.filter((s) => s.status === "actif").length;
  if (key === "expired") return subscribers.filter((s) => s.status === "expiré").length;
  return subscribers.length;
}

export default function AdminNotificationsScreen() {
  const { subscribers, notificationBatches, persistEntity, refreshData } = useApp();
  useRefreshOnFocus();
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [audience, setAudience] = useState("all");
  const [manualSelected, setManualSelected] = useState<string[]>([]);

  const recipientCount = useMemo(() => {
    if (audience === "manual") return manualSelected.length;
    return getAudienceCount(audience, subscribers);
  }, [audience, manualSelected, subscribers]);

  function toggleManual(id: string) {
    setManualSelected((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  }

  function getRecipients() {
    if (audience === "manual") return subscribers.filter((s) => manualSelected.includes(s.id));
    if (audience === "active") return subscribers.filter((s) => s.status === "actif");
    if (audience === "expired") return subscribers.filter((s) => s.status === "expiré");
    return subscribers;
  }

  async function sendNow() {
    if (!title.trim() || !message.trim()) {
      Alert.alert("Erreur", "Veuillez remplir le titre et le message.");
      return;
    }
    const recipients = getRecipients();
    if (recipients.length === 0) {
      Alert.alert("Erreur", "Aucun destinataire ne correspond à cette sélection.");
      return;
    }

    const sentAt = formatDateTime(new Date());

    // 1. Create individual notification per subscriber
    for (const sub of recipients) {
      await persistEntity("notifications", "create", {
        subscriberId: sub.id,
        title: title.trim(),
        message: message.trim(),
        type: "info",
        date: sentAt,
        read: false,
      });
    }

    // 2. Create batch record
    await persistEntity("notificationBatches", "create", {
      title: title.trim(),
      message: message.trim(),
      audience,
      recipients: recipients.length,
      date: sentAt,
    });

    // 3. Create activity log
    await persistEntity("activityLogs", "create", {
      actor: "Admin",
      action: "Envoi notification",
      target: `${title.trim()} (${recipients.length} destinataires)`,
      date: sentAt,
    });

    await refreshData();
    setTitle("");
    setMessage("");
    Alert.alert("Notification", `Notification envoyée à ${recipients.length} destinataire(s).`);
  }

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <PageHeader title="Notifications" back />
      <Screen>
        <Text style={s.title}>Notifications</Text>

        {/* ── Send form ── */}
        <Card>
          <View style={s.cardHeader}>
            <Ionicons name="notifications-outline" size={18} color={Colors.primary} />
            <Text style={s.cardTitle}>Envoyer une notification</Text>
          </View>

          <Input label="Titre" value={title} onChangeText={setTitle} placeholder="Titre de la notification" />
          <Input label="Message" value={message} onChangeText={setMessage} placeholder="Contenu de la notification..." multiline />

          <Text style={s.fieldLabel}>DESTINATAIRES</Text>
          <View style={s.chips}>
            {Object.keys(AUDIENCE_MAP).map((key) => (
              <Pressable
                key={key}
                style={[s.chip, audience === key && s.chipActive]}
                onPress={() => setAudience(key)}
              >
                <Text style={[s.chipText, audience === key && s.chipTextActive]}>
                  {AUDIENCE_MAP[key]}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Manual selection */}
          {audience === "manual" && (
            <View style={s.manualGrid}>
              {subscribers.slice(0, 8).map((sub) => (
                <Pressable
                  key={sub.id}
                  style={[s.manualCard, manualSelected.includes(sub.id) && s.manualCardActive]}
                  onPress={() => toggleManual(sub.id)}
                >
                  <Ionicons
                    name={manualSelected.includes(sub.id) ? "checkbox" : "square-outline"}
                    size={16}
                    color={manualSelected.includes(sub.id) ? Colors.primary : Colors.textMuted}
                  />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={s.manualName} numberOfLines={1}>{sub.name}</Text>
                    <Text style={s.manualEmail} numberOfLines={1}>{sub.email}</Text>
                  </View>
                </Pressable>
              ))}
            </View>
          )}

          <Text style={s.recipientCount}>{recipientCount} destinataire(s) sélectionné(s)</Text>

          <View style={s.formActions}>
            <Button label="Envoyer maintenant" onPress={sendNow} />
          </View>
        </Card>

        {/* ── History ── */}
        <Card>
          <Text style={s.cardTitle}>Notifications envoyées récemment</Text>
          {notificationBatches.length > 0 ? (
            notificationBatches.map((batch) => (
              <View key={batch.id} style={s.batchRow}>
                <Ionicons name="notifications-outline" size={16} color={Colors.primary} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={s.batchTitle}>{batch.title}</Text>
                  <Text style={s.batchMeta}>
                    {batch.recipients} destinataires • {batch.date}
                  </Text>
                </View>
                <View style={s.audienceTag}>
                  <Text style={s.audienceTagText}>{AUDIENCE_MAP[batch.audience] || batch.audience}</Text>
                </View>
              </View>
            ))
          ) : (
            <EmptyState title="Aucune notification" subtitle="Les envois apparaîtront ici." />
          )}
        </Card>
      </Screen>
    </View>
  );
}

const s = StyleSheet.create({
  title: { fontSize: 20, fontWeight: "800", color: Colors.text },

  cardHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  cardTitle: { fontSize: 14, fontWeight: "800", color: Colors.text },

  fieldLabel: { fontSize: 10, fontWeight: "700", color: Colors.textMuted, letterSpacing: 1, textTransform: "uppercase", marginTop: Spacing.sm },

  chips: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.xs },
  chip: { borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: Colors.surface },
  chipActive: { borderColor: Colors.primary, backgroundColor: Colors.primarySoft },
  chipText: { fontSize: 12, color: Colors.textMuted },
  chipTextActive: { color: Colors.primary, fontWeight: "700" },

  manualGrid: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm },
  manualCard: { width: "47%", flexDirection: "row", alignItems: "center", gap: 6, padding: 8, borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.border },
  manualCardActive: { borderColor: Colors.primary, backgroundColor: Colors.primarySoft },
  manualName: { fontSize: 12, fontWeight: "600", color: Colors.text },
  manualEmail: { fontSize: 10, color: Colors.textMuted },

  recipientCount: { fontSize: 12, color: Colors.textMuted, fontWeight: "600" },
  formActions: { flexDirection: "row", gap: Spacing.sm },

  batchRow: { flexDirection: "row", alignItems: "center", gap: Spacing.sm, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.border + "40" },
  batchTitle: { fontSize: 13, fontWeight: "600", color: Colors.text },
  batchMeta: { fontSize: 11, color: Colors.textMuted },
  audienceTag: { backgroundColor: Colors.surfaceMuted, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  audienceTagText: { fontSize: 9, fontWeight: "700", color: Colors.textMuted, textTransform: "uppercase" },
});
