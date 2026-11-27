import { Alert, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Card, Screen } from "@/components/ct-ui";
import { PageHeader } from "@/components/page-header";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { CT_PUBLIC_BASE_URL } from "@/lib/config";

type MenuItem =
  | {
      id: string;
      label: string;
      icon: keyof typeof Ionicons.glyphMap;
      external: true;
    }
  | {
      id: string;
      label: string;
      icon: keyof typeof Ionicons.glyphMap;
      route: string;
    };

const MENU_ITEMS: MenuItem[] = [
  {
    id: "ct-site",
    label: "Lire sur Cameroon Tribune",
    icon: "open-outline",
    external: true,
  },
  {
    id: "favorites",
    label: "Mes favoris",
    icon: "bookmark-outline",
    route: "/(subscriber)/(tabs)/edition-numerique-favoris",
  },
  {
    id: "history",
    label: "Mon historique",
    icon: "time-outline",
    route: "/(subscriber)/(tabs)/edition-numerique-historique",
  },
  {
    id: "preferences",
    label: "Préférences de lecture",
    icon: "options-outline",
    route: "/(subscriber)/(tabs)/edition-numerique-preferences",
  },
];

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

export default function EditionNumeriqueScreen() {
  const router = useRouter();

  function handlePress(item: MenuItem) {
    if ("external" in item && item.external) {
      void openCtSite();
      return;
    }
    if ("route" in item) {
      router.push(item.route as any);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <PageHeader title="Édition numérique" back />
      <Screen>
        <Card style={{ padding: Spacing.lg, gap: Spacing.xs }}>
          <Text style={s.introTitle}>Cameroon Tribune en ligne</Text>
          <Text style={s.introText}>
            Articles premium, favoris et historique de lecture sur le site web — synchronisation
            compte à venir.
          </Text>
        </Card>

        <Card style={{ padding: 0 }}>
          {MENU_ITEMS.map((item, index) => (
            <Pressable
              key={item.id}
              onPress={() => handlePress(item)}
              style={({ pressed }) => [
                s.menuItem,
                index < MENU_ITEMS.length - 1 && s.menuItemBorder,
                pressed && { backgroundColor: Colors.surfaceMuted },
              ]}
            >
              <View style={s.menuIcon}>
                <Ionicons name={item.icon} size={20} color={Colors.primary} />
              </View>
              <Text style={s.menuLabel}>{item.label}</Text>
              <Ionicons
                name={"external" in item && item.external ? "open-outline" : "chevron-forward"}
                size={18}
                color={Colors.textMuted}
              />
            </Pressable>
          ))}
        </Card>
      </Screen>
    </View>
  );
}

const s = StyleSheet.create({
  introTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: Colors.text,
  },
  introText: {
    fontSize: 13,
    color: Colors.textMuted,
    lineHeight: 19,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  menuItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  menuIcon: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  menuLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: "600",
    color: Colors.text,
  },
});
