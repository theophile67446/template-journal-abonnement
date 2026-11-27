import { useEffect } from "react";
import { Stack, router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import "react-native-reanimated";
import * as Linking from "expo-linking";
import { AppProvider } from "@/contexts/app-context";
import { ErrorBoundary } from "@/components/error-boundary";

const BG = "#f6f3ed";

// Hôtes du site web dont les liens doivent être ouverts dans l'app
// quand celle-ci est installée (cf. android.intentFilters / ios.associatedDomains).
const WEB_HOSTS = new Set([
  "srv1603650.hstgr.cloud",
  "abonnement.cameroon-tribune.cm",
]);

/**
 * Convertit une URL du site (ex: https://srv1603650.hstgr.cloud/espace-abonne/lecture/42?x=1)
 * vers une route interne expo-router (ex: /(subscriber)/lecteur/42?x=1).
 * Retourne null si l'URL ne doit pas être interceptée.
 */
function mapWebUrlToAppRoute(rawUrl: string): string | null {
  try {
    const parsed = Linking.parse(rawUrl);
    const hostname = (parsed.hostname || "").toLowerCase();
    // Schéma natif (expo-abonnement-numerique://...) : expo-router gère déjà.
    if (parsed.scheme && parsed.scheme !== "https" && parsed.scheme !== "http") {
      return null;
    }
    if (!WEB_HOSTS.has(hostname)) return null;

    const path = "/" + (parsed.path || "").replace(/^\/+/, "");
    const qs = parsed.queryParams
      ? Object.entries(parsed.queryParams)
        .filter(([, v]) => v !== undefined && v !== null)
        .map(
          ([k, v]) =>
            `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`
        )
        .join("&")
      : "";
    const suffix = qs ? `?${qs}` : "";

    // Lecture d'une édition : /espace-abonne/lecture/:id
    const lectureMatch = path.match(/^\/espace-abonne\/lecture\/([^/?#]+)/);
    if (lectureMatch) {
      return `/(subscriber)/lecteur/${encodeURIComponent(lectureMatch[1])}${suffix}`;
    }

    // Kiosque
    if (path.startsWith("/espace-abonne/kiosque")) {
      return `/(subscriber)/(tabs)/kiosque${suffix}`;
    }

    // Autres sections de l'espace abonné -> accueil onglets
    if (path.startsWith("/espace-abonne")) {
      return `/(subscriber)/(tabs)${suffix}`;
    }

    // Pages publiques mappées 1-1
    if (path.startsWith("/reinitialiser-mot-de-passe")) {
      return `/reinitialiser-mot-de-passe${suffix}`;
    }
    if (path.startsWith("/first-login") || path.startsWith("/premiere-connexion")) {
      return `/premiere-connexion${suffix}`;
    }
    if (path.startsWith("/connexion") || path.startsWith("/inscription")) {
      return `/connexion${suffix}`;
    }
    if (path === "/" || path === "") {
      return `/`;
    }

    // Fallback : ouvrir l'app sur l'accueil plutôt qu'écran blanc.
    return "/";
  } catch {
    return null;
  }
}

export default function RootLayout() {
  const url = Linking.useURL();

  // Global unhandled promise rejection handler to prevent silent crashes
  useEffect(() => {
    const handler = (id: string, error: any) => {
      console.error(`[UNHANDLED REJECTION] id=${id}`, error);
    };
    const tracking = require("promise/setimmediate/rejection-tracking");
    tracking.enable({ allRejections: true, onUnhandled: handler });
    return () => {
      tracking.disable();
    };
  }, []);

  // Intercepte les liens https du site et route vers l'écran natif correspondant.
  useEffect(() => {
    if (!url) return;
    const target = mapWebUrlToAppRoute(url);
    console.log(`[DEEP-LINK] url=${url} -> target=${target}`);
    if (target) {
      // Léger délai pour s'assurer que le navigator est monté.
      const t = setTimeout(() => {
        try {
          router.replace(target as never);
        } catch (e) {
          console.warn("[DEEP-LINK] navigation failed", e);
        }
      }, 50);
      return () => clearTimeout(t);
    }
  }, [url]);

  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <AppProvider>
          <StatusBar style="dark" backgroundColor={BG} />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: BG } }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="connexion" />
            <Stack.Screen name="premiere-connexion" />
            <Stack.Screen name="reinitialiser-mot-de-passe" />
            <Stack.Screen name="onboarding" />
            <Stack.Screen name="(subscriber)" />
            <Stack.Screen name="(admin)" />
          </Stack>
        </AppProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}

