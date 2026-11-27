import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Card, Screen } from "@/components/ct-ui";
import { PageHeader } from "@/components/page-header";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { useApp } from "@/contexts/app-context";

const MENU_ITEMS = [
    { label: "Abonnements", icon: "wallet-outline" as const, route: "/(admin)/(tabs)/abonnements" },
    { label: "Campagnes e-mail", icon: "mail-outline" as const, route: "/(admin)/(tabs)/campagnes" },
    { label: "Notifications batch", icon: "notifications-outline" as const, route: "/(admin)/(tabs)/notifications" },
    { label: "Statistiques", icon: "bar-chart-outline" as const, route: "/(admin)/(tabs)/analytics" },
    { label: "Types d'éditions", icon: "layers-outline" as const, route: "/(admin)/(tabs)/types-editions" },
    { label: "Journal d'activité", icon: "time-outline" as const, route: "/(admin)/(tabs)/logs" },
    { label: "Paramètres plateforme", icon: "settings-outline" as const, route: "/(admin)/(tabs)/parametres" },
];

export default function AdminMenuScreen() {
    const router = useRouter();
    const { currentAdmin, logout } = useApp();

    async function handleLogout() {
        await logout();
        router.replace("/connexion");
    }

    return (
        <View style={{ flex: 1, backgroundColor: Colors.bg }}>
            <PageHeader title="Plus" />
            <Screen>
                {/* ── Admin info ── */}
                <Card>
                    <View style={s.adminRow}>
                        <View style={s.adminAvatar}>
                            <Ionicons name="shield-checkmark" size={24} color={Colors.white} />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={s.adminName}>{currentAdmin?.name || "Administrateur"}</Text>
                            <Text style={s.adminRole}>{currentAdmin?.role || "Admin"}</Text>
                        </View>
                    </View>
                </Card>

                {/* ── Menu links ── */}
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
    adminRow: { flexDirection: "row", alignItems: "center", gap: Spacing.md },
    adminAvatar: {
        width: 48, height: 48, borderRadius: 24,
        backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center",
    },
    adminName: { fontSize: 16, fontWeight: "800", color: Colors.text },
    adminRole: { fontSize: 13, color: Colors.textMuted },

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
