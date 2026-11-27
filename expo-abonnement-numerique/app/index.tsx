import { ActivityIndicator, View } from "react-native";
import { Redirect } from "expo-router";
import { Image } from "expo-image";
import { useApp } from "@/contexts/app-context";
import { ASSETS, getSessionHome } from "@/lib/helpers";

export default function IndexScreen() {
  const { isBooting, session } = useApp();

  if (isBooting) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#1b4332", gap: 24 }}>
        <Image source={{ uri: ASSETS.logo }} style={{ width: 100, height: 100, borderRadius: 0, overflow: 'visible' }} contentFit="contain" />
        <ActivityIndicator size="large" color="#ffffff" />
      </View>
    );
  }

  return <Redirect href={getSessionHome(session) as any} />;
}