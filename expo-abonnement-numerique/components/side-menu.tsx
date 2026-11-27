import { useEffect } from "react";
import { Modal, Pressable, StyleSheet, Text, View, ScrollView } from "react-native";
import { useRouter, usePathname } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "@/contexts/app-context";
import { Colors } from "@/constants/theme";

type SideMenuProps = {
    visible: boolean;
    onClose: () => void;
};

const NAV_ITEMS = [
    { id: "dashboard", label: "Accueil", icon: "home-outline", href: "/(subscriber)/(tabs)" },
    { id: "kiosk", label: "Bibliothèque", icon: "newspaper-outline", href: "/(subscriber)/(tabs)/kiosque" },
    { id: "search", label: "Recherche", icon: "search-outline", href: "/(subscriber)/(tabs)/recherche" },
    { id: "subscription", label: "Mon Abonnement", icon: "card-outline", href: "/(subscriber)/(tabs)/abonnement" },
    { id: "billing", label: "Facturation", icon: "document-text-outline", href: "/(subscriber)/(tabs)/facturation" },
    { id: "profile", label: "Mon Profil", icon: "person-outline", href: "/(subscriber)/(tabs)/profil" },
    { id: "devices", label: "Appareils", icon: "desktop-outline", href: "/(subscriber)/(tabs)/appareils" },
    { id: "notifications", label: "Notifications", icon: "notifications-outline", href: "/(subscriber)/(tabs)/notifications" },
    { id: "support", label: "Support", icon: "headset-outline", href: "/(subscriber)/(tabs)/support" },
];

export function SideMenu({ visible, onClose }: SideMenuProps) {
    const router = useRouter();
    const pathname = usePathname();
    const insets = useSafeAreaInsets();
    const { currentSubscriber, editionTypes, logout, refreshData } = useApp();

    const activeEditionTypes = editionTypes.filter((t) => t.active).sort((a, b) => a.displayOrder - b.displayOrder);

    // Background refresh of edition types every time the menu opens
    useEffect(() => {
        if (visible && refreshData) {
            refreshData().catch(() => { });
        }
    }, [visible, refreshData]);

    const handleNavigate = (href: string) => {
        onClose();
        router.push(href as any);
    };

    const handleLogout = () => {
        onClose();
        logout();
        router.replace("/connexion");
    };

    // Get initials for avatar
    const getInitials = (name: string) => {
        return name
            .split(" ")
            .map((n) => n[0])
            .join("")
            .toUpperCase()
            .substring(0, 2);
    };

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            <View style={styles.overlay}>
                <Pressable style={styles.backdrop} onPress={onClose} />
                <View style={[styles.drawer, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
                    {/* Header */}
                    <View style={styles.header}>
                        <View style={styles.userInfo}>
                            <View style={styles.avatar}>
                                <Text style={styles.avatarText}>
                                    {getInitials(currentSubscriber?.name || "Abonné")}
                                </Text>
                            </View>
                            <View style={styles.userDetails}>
                                <Text style={styles.userName} numberOfLines={1}>
                                    {currentSubscriber?.name || "Compte abonné"}
                                </Text>
                                <Text style={styles.userRole}>
                                    Abonné {currentSubscriber?.category || "Standard"}
                                </Text>
                            </View>
                        </View>
                    </View>

                    {/* Nav Items */}
                    <ScrollView style={styles.scrollArea} contentContainerStyle={styles.navList}>
                        {NAV_ITEMS.map((item) => {
                            const isActive = pathname === item.href || (item.href !== "/(subscriber)/(tabs)" && pathname.startsWith(item.href));
                            const isKiosk = item.id === "kiosk";

                            return (
                                <View key={item.id}>
                                    <Pressable
                                        style={[styles.navItem, isActive && styles.navItemActive]}
                                        onPress={() => handleNavigate(item.href)}
                                    >
                                        <Ionicons
                                            name={item.icon as any}
                                            size={20}
                                            color={isActive ? "#ffffff" : Colors.textMuted}
                                            style={styles.navIcon}
                                        />
                                        <Text style={[styles.navLabel, isActive && styles.navLabelActive]}>
                                            {item.label}
                                        </Text>
                                    </Pressable>

                                    {isKiosk && activeEditionTypes.length > 0 && (
                                        <View style={styles.kioskSubMenu}>
                                            {activeEditionTypes.map((type) => (
                                                <Pressable
                                                    key={type.id}
                                                    style={styles.kioskSubItem}
                                                    onPress={() => handleNavigate(`${item.href}?type=${type.code}`)}
                                                >
                                                    <Text style={styles.kioskSubItemText}>{type.name}</Text>
                                                </Pressable>
                                            ))}
                                        </View>
                                    )}
                                </View>
                            );
                        })}
                    </ScrollView>

                    {/* Footer - Logout */}
                    <View style={styles.footer}>
                        <Pressable style={styles.logoutBtn} onPress={handleLogout}>
                            <Ionicons name="log-out-outline" size={20} color="#dc2626" />
                            <Text style={styles.logoutText}>Déconnexion</Text>
                        </Pressable>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const PRIMARY = "#1b4332";

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        flexDirection: "row",
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: "rgba(0, 0, 0, 0.5)",
    },
    drawer: {
        width: 280,
        backgroundColor: "#ffffff",
        height: "100%",
        shadowColor: "#000",
        shadowOffset: { width: 2, height: 0 },
        shadowOpacity: 0.25,
        shadowRadius: 5,
        elevation: 5,
    },
    header: {
        paddingHorizontal: 20,
        paddingVertical: 20,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    userInfo: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    avatar: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: "rgba(27, 67, 50, 0.1)",
        alignItems: "center",
        justifyContent: "center",
    },
    avatarText: {
        color: PRIMARY,
        fontWeight: "700",
        fontSize: 16,
    },
    userDetails: {
        flex: 1,
    },
    userName: {
        fontSize: 15,
        fontWeight: "600",
        color: Colors.text,
    },
    userRole: {
        fontSize: 12,
        color: Colors.textMuted,
        marginTop: 2,
    },
    scrollArea: {
        flex: 1,
    },
    navList: {
        padding: 12,
        gap: 4,
    },
    navItem: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 12,
        paddingVertical: 12,
        borderRadius: 8,
    },
    navItemActive: {
        backgroundColor: PRIMARY,
    },
    navIcon: {
        marginRight: 12,
    },
    navLabel: {
        fontSize: 15,
        fontWeight: "500",
        color: Colors.textMuted,
    },
    navLabelActive: {
        color: "#ffffff",
    },
    kioskSubMenu: {
        marginLeft: 32,
        marginTop: 4,
        borderLeftWidth: 1,
        borderLeftColor: Colors.border,
        paddingLeft: 12,
        gap: 2,
    },
    kioskSubItem: {
        paddingVertical: 10,
        paddingHorizontal: 8,
        borderRadius: 6,
    },
    kioskSubItemText: {
        fontSize: 14,
        color: Colors.textMuted,
        fontWeight: "500",
    },
    footer: {
        padding: 16,
        borderTopWidth: 1,
        borderTopColor: Colors.border,
    },
    logoutBtn: {
        flexDirection: "row",
        alignItems: "center",
        padding: 12,
        gap: 12,
        borderRadius: 8,
        backgroundColor: "#fef2f2",
    },
    logoutText: {
        fontSize: 15,
        fontWeight: "600",
        color: "#dc2626",
    },
});