import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const PRIMARY = "#1b4332";
const SURFACE = "#ffffff";
const BORDER = "#ded7ca";
const MUTED = "#647067";

export default function AdminTabsLayout() {
    const insets = useSafeAreaInsets();

    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarStyle: { backgroundColor: SURFACE, borderTopColor: BORDER, height: 60 + insets.bottom, paddingBottom: insets.bottom + 4, paddingTop: 8 },
                tabBarActiveTintColor: PRIMARY,
                tabBarInactiveTintColor: MUTED,
                tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
            }}
        >
            <Tabs.Screen
                name="index"
                options={{
                    title: "Tableau de bord",
                    tabBarIcon: ({ color, size }) => <Ionicons name="grid-outline" color={color} size={size} />,
                }}
            />
            <Tabs.Screen
                name="editions"
                options={{
                    title: "Éditions",
                    tabBarIcon: ({ color, size }) => <Ionicons name="newspaper-outline" color={color} size={size} />,
                }}
            />
            <Tabs.Screen
                name="abonnes"
                options={{
                    title: "Abonnés",
                    tabBarIcon: ({ color, size }) => <Ionicons name="people-outline" color={color} size={size} />,
                }}
            />
            <Tabs.Screen
                name="support"
                options={{
                    title: "Support",
                    tabBarIcon: ({ color, size }) => <Ionicons name="chatbubbles-outline" color={color} size={size} />,
                }}
            />
            <Tabs.Screen
                name="menu"
                options={{
                    title: "Plus",
                    tabBarIcon: ({ color, size }) => <Ionicons name="menu-outline" color={color} size={size} />,
                }}
            />

            {/* Hidden pages — tab bar stays visible */}
            <Tabs.Screen name="abonnements" options={{ href: null }} />
            <Tabs.Screen name="campagnes" options={{ href: null }} />
            <Tabs.Screen name="notifications" options={{ href: null }} />
            <Tabs.Screen name="logs" options={{ href: null }} />
            <Tabs.Screen name="parametres" options={{ href: null }} />
            <Tabs.Screen name="analytics" options={{ href: null }} />
            <Tabs.Screen name="types-editions" options={{ href: null }} />
        </Tabs>
    );
}
