import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Button, Card, Screen } from "@/components/ct-ui";
import { PageHeader } from "@/components/page-header";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { useApp } from "@/contexts/app-context";

const NOTIF_TYPES = [
  { key: "info", label: "Informations générales", desc: "Nouvelles éditions, mises à jour de la plateforme", icon: "information-circle-outline" as const, color: "#3b82f6" },
  { key: "warning", label: "Alertes & rappels", desc: "Expiration d'abonnement, problèmes de compte", icon: "alert-circle-outline" as const, color: "#d97706" },
  { key: "success", label: "Confirmations", desc: "Renouvellements, paiements, actions réussies", icon: "checkmark-circle-outline" as const, color: "#059669" },
];

export default function PreferencesNotificationsScreen() {
  const router = useRouter();
  const { notifPrefs, updateNotifPrefs } = useApp();
  const [prefs, setPrefs] = useState<Record<string, boolean>>({ ...notifPrefs });

  function toggle(key: string) {
    setPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function handleSave() {
    updateNotifPrefs(prefs);
    router.back();
  }

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <PageHeader title="Préférences notifications" back />
      <Screen>
      <Text style={s.desc}>
        Choisissez les types de notifications que vous souhaitez recevoir. Vous pouvez modifier ces préférences à tout moment.
      </Text>

      {NOTIF_TYPES.map((type) => (
        <Card key={type.key}>
          <View style={s.row}>
            <View style={[s.iconWrap, { backgroundColor: type.color + "15" }]}>
              <Ionicons name={type.icon} size={22} color={type.color} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.label}>{type.label}</Text>
              <Text style={s.subLabel}>{type.desc}</Text>
            </View>
            <Pressable onPress={() => toggle(type.key)} style={[s.toggle, prefs[type.key] && s.toggleActive]}>
              <View style={[s.toggleThumb, prefs[type.key] && s.toggleThumbActive]} />
            </Pressable>
          </View>
        </Card>
      ))}

      <Button label="Enregistrer les préférences" onPress={handleSave} />
    </Screen>
    </View>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: Spacing.md },
  headerTitle: { fontSize: 18, fontWeight: "800", color: Colors.text },
  desc: { fontSize: 13, color: Colors.textMuted, lineHeight: 19 },
  row: { flexDirection: "row", alignItems: "center", gap: Spacing.md },
  iconWrap: {
    width: 44, height: 44, borderRadius: Radius.sm,
    alignItems: "center", justifyContent: "center",
  },
  label: { fontSize: 15, fontWeight: "700", color: Colors.text },
  subLabel: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  toggle: {
    width: 50, height: 28, borderRadius: 14,
    backgroundColor: Colors.border, justifyContent: "center",
    paddingHorizontal: 3,
  },
  toggleActive: { backgroundColor: Colors.primary },
  toggleThumb: {
    width: 22, height: 22, borderRadius: 11,
    backgroundColor: "#fff",
  },
  toggleThumbActive: { alignSelf: "flex-end" },
});
