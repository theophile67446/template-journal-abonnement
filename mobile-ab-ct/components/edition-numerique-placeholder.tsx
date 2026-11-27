import { Alert, Linking, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Button, Card, Screen } from "@/components/ct-ui";
import { PageHeader } from "@/components/page-header";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { CT_PUBLIC_BASE_URL } from "@/lib/config";

type EditionNumeriquePlaceholderProps = {
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
};

async function openCtSite() {
  const url = CT_PUBLIC_BASE_URL;
  try {
    const supported = await Linking.canOpenURL(url);
    if (!supported) {
      Alert.alert("Erreur", "Impossible d'ouvrir le site Cameroon Tribune.");
      return;
    }
    await Linking.openURL(url);
  } catch {
    Alert.alert("Erreur", "Impossible d'ouvrir le site Cameroon Tribune.");
  }
}

/**
 * Empty state Phase 4.3 — en attente de persistance compte (Phase 5).
 */
export function EditionNumeriquePlaceholder({
  title,
  description,
  icon,
}: EditionNumeriquePlaceholderProps) {
  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <PageHeader title={title} back />
      <Screen>
        <Card style={s.card}>
          <View style={s.iconWrap}>
            <Ionicons name={icon} size={28} color={Colors.primary} />
          </View>
          <Text style={s.title}>{title}</Text>
          <Text style={s.description}>{description}</Text>
          <View style={s.badge}>
            <Text style={s.badgeText}>Bientôt synchronisé avec votre compte</Text>
          </View>
          <Text style={s.hint}>
            Vos favoris et votre historique seront partagés entre le site CT et cette
            application (Phase 5).
          </Text>
          <Button
            label="Lire sur Cameroon Tribune"
            onPress={openCtSite}
            style={{ marginTop: Spacing.md }}
          />
        </Card>
      </Screen>
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    alignItems: "center",
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: Radius.md,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.xs,
  },
  title: {
    fontSize: 18,
    fontWeight: "800",
    color: Colors.text,
    textAlign: "center",
  },
  description: {
    fontSize: 14,
    color: Colors.textMuted,
    textAlign: "center",
    lineHeight: 20,
  },
  badge: {
    marginTop: Spacing.sm,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: "#fde68a",
    backgroundColor: "#fef3c7",
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#92400e",
  },
  hint: {
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: "center",
    lineHeight: 18,
    marginTop: Spacing.xs,
  },
});
