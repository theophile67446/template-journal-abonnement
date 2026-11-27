import { Redirect, Stack } from "expo-router";
import { useApp } from "@/contexts/app-context";
import { useOfflineSync } from "@/hooks/use-offline-sync";

const BG = "#f6f3ed";

export default function SubscriberLayout() {
  useOfflineSync();
  const { isBooting, session } = useApp();

  if (!isBooting && session?.accountType !== "subscriber") {
    return <Redirect href="/connexion" />;
  }

  if (!isBooting && session?.mustChangePassword) {
    return <Redirect href="/changer-mot-de-passe" />;
  }

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: BG } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="payment-abonnement" />
    </Stack>
  );
}