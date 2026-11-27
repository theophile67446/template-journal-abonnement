import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Card, Screen } from "@/components/ct-ui";
import { PageHeader } from "@/components/page-header";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { useApp } from "@/contexts/app-context";
import { useRefreshOnFocus } from "@/hooks/use-refresh-on-focus";
import { LinearGradient } from "expo-linear-gradient";

function getInitials(name: string) {
  return name
    .split(" ")
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

const MENU_ITEMS = [
  { label: "Mon profil", icon: "person-outline" as const, route: "/(subscriber)/(tabs)/profil" },
  { label: "Édition numérique", icon: "newspaper-outline" as const, route: "/(subscriber)/(tabs)/edition-numerique" },
  { label: "Mon abonnement", icon: "wallet-outline" as const, route: "/(subscriber)/(tabs)/abonnement" },
  { label: "Facturation", icon: "document-text-outline" as const, route: "/(subscriber)/(tabs)/facturation" },
  { label: "Appareils connectés", icon: "desktop-outline" as const, route: "/(subscriber)/(tabs)/appareils" },
  { label: "Sécurité", icon: "shield-checkmark-outline" as const, route: "/(subscriber)/(tabs)/securite" },
  { label: "Préférences notifications", icon: "notifications-outline" as const, route: "/(subscriber)/(tabs)/preferences-notifications" },
  { label: "Support & assistance", icon: "chatbubbles-outline" as const, route: "/(subscriber)/(tabs)/support" },
];

export default function CompteScreen() {
  const router = useRouter();
  const { currentSubscriber, currentSubscription, logout } = useApp();
  useRefreshOnFocus();

  async function handleLogout() {
    await logout();
    router.replace("/connexion");
  }

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <PageHeader title="Compte" />
      <Screen>
        {/* ── Profile header ── */}
        <Card style={{ padding: 0, overflow: "hidden" }}>
          <LinearGradient colors={["#1b4332", "#40916c"]} style={s.headerGradient} />
          <View style={s.avatarWrap}>
            <View style={s.avatar}>
              <Text style={s.avatarText}>
                {currentSubscriber ? getInitials(currentSubscriber.name) : "?"}
              </Text>
            </View>
          </View>
          <View style={s.profileInfo}>
            <Text style={s.profileName}>{currentSubscriber?.name || "Abonné"}</Text>
            <Text style={s.profileMeta}>{currentSubscriber?.email}</Text>
            {currentSubscription && (
              <Text style={s.profileSub}>
                Abonnement {currentSubscription.offer} • Actif jusqu'au {currentSubscription.endDate}
              </Text>
            )}
          </View>
        </Card>

        {/* ── Menu items ── */}
        <Card style={{ padding: 0 }}>
          {MENU_ITEMS.map((item, index) => (
            <Pressable
              key={item.label}
              onPress={() => router.push(item.route as any)}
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
              <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
            </Pressable>
          ))}
        </Card>

        {/* ── Logout ── */}
        <Card>
          <Pressable
            onPress={handleLogout}
            style={({ pressed }) => [s.logoutBtn, pressed && { opacity: 0.8 }]}
          >
            <Ionicons name="log-out-outline" size={20} color={Colors.danger} />
            <Text style={s.logoutText}>Se déconnecter</Text>
          </Pressable>
        </Card>
      </Screen>
    </View>
  );
}

const s = StyleSheet.create({
  headerGradient: { height: 80 },
  avatarWrap: { alignItems: "flex-start", marginTop: -32, paddingHorizontal: Spacing.lg },
  avatar: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: "#fff", alignItems: "center", justifyContent: "center",
    borderWidth: 3, borderColor: "#fff",
    shadowColor: "#000", shadowOpacity: 0.15, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 4,
  },
  avatarText: { fontSize: 20, fontWeight: "800", color: Colors.primary },
  profileInfo: { padding: Spacing.lg, paddingTop: Spacing.sm, gap: 2 },
  profileName: { fontSize: 18, fontWeight: "800", color: Colors.text },
  profileMeta: { fontSize: 13, color: Colors.textMuted },
  profileSub: { fontSize: 12, color: Colors.primary, fontWeight: "600", marginTop: 4 },

  menuItem: {
    flexDirection: "row", alignItems: "center", gap: Spacing.md,
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md,
  },
  menuItemBorder: { borderBottomWidth: 1, borderBottomColor: Colors.border },
  menuIcon: {
    width: 36, height: 36, borderRadius: Radius.sm,
    backgroundColor: Colors.primarySoft, alignItems: "center", justifyContent: "center",
  },
  menuLabel: { flex: 1, fontSize: 15, fontWeight: "600", color: Colors.text },

  logoutBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
  logoutText: { fontSize: 15, fontWeight: "700", color: Colors.danger },
});
