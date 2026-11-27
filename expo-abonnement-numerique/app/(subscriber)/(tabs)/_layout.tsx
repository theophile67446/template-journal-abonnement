import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const PRIMARY = "#1b4332";
const SURFACE = "#ffffff";
const BORDER = "#ded7ca";
const MUTED = "#647067";

export default function SubscriberTabsLayout() {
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
          title: "Accueil",
          tabBarIcon: ({ color, size }) => <Ionicons name="home-outline" color={color} size={size} />,
        }}
      />
      <Tabs.Screen name="kiosque" options={{ title: "Bibliothèque", tabBarIcon: ({ color, size }) => <Ionicons name="newspaper-outline" color={color} size={size} /> }} />
      <Tabs.Screen name="abonnement" options={{ title: "Abonnement", tabBarIcon: ({ color, size }) => <Ionicons name="card-outline" color={color} size={size} /> }} />
      <Tabs.Screen name="notifications" options={{ href: null }} />
      <Tabs.Screen name="compte" options={{ title: "Compte", tabBarIcon: ({ color, size }) => <Ionicons name="person-outline" color={color} size={size} /> }} />

      {/* Hidden pages — tab bar stays visible */}
      <Tabs.Screen name="lire" options={{ href: null }} />
      <Tabs.Screen name="recherche" options={{ href: null }} />
      <Tabs.Screen name="profil" options={{ href: null }} />
      <Tabs.Screen name="facturation" options={{ href: null }} />
      <Tabs.Screen name="appareils" options={{ href: null }} />
      <Tabs.Screen name="securite" options={{ href: null }} />
      <Tabs.Screen name="preferences-notifications" options={{ href: null }} />
      <Tabs.Screen name="support" options={{ href: null }} />
      <Tabs.Screen name="edition-numerique" options={{ href: null }} />
      <Tabs.Screen name="edition-numerique-favoris" options={{ href: null }} />
      <Tabs.Screen name="edition-numerique-historique" options={{ href: null }} />
      <Tabs.Screen name="edition-numerique-preferences" options={{ href: null }} />
      <Tabs.Screen name="payment" options={{ href: null }} />
      <Tabs.Screen name="lecteur/[editionId]" options={{ href: null, tabBarStyle: { display: 'none' } }} />
    </Tabs>
  );
}