import { Redirect, Stack } from "expo-router";
import { useApp } from "@/contexts/app-context";

const BG = "#f6f3ed";

export default function AdminLayout() {
  const { isBooting, session } = useApp();

  if (!isBooting && session?.accountType !== "admin") {
    return <Redirect href="/connexion" />;
  }

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: BG } }}>
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}