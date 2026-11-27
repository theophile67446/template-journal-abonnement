import * as Linking from "expo-linking";

import { ABONNEMENT_WEB_BASE_URL } from "@/lib/config";

const WEB_HOSTS = new Set([
  "srv1603650.hstgr.cloud",
  "abonnement.cameroon-tribune.cm",
]);

try {
  const aboHost = new URL(
    ABONNEMENT_WEB_BASE_URL.startsWith("http")
      ? ABONNEMENT_WEB_BASE_URL
      : `https://${ABONNEMENT_WEB_BASE_URL}`
  ).hostname.toLowerCase();
  if (aboHost) WEB_HOSTS.add(aboHost);
} catch {
  /* ignore */
}

/**
 * Convertit une URL du portail abonnement web vers une route expo-router interne.
 * Retourne `null` si l'URL ne correspond pas à l'app mobile.
 */
export function mapWebUrlToAppRoute(rawUrl: string): string | null {
  try {
    const parsed = Linking.parse(rawUrl);
    const hostname = (parsed.hostname || "").toLowerCase();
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

    const lectureMatch = path.match(/^\/espace-abonne\/lecture\/([^/?#]+)/);
    if (lectureMatch) {
      return `/(subscriber)/(tabs)/lecteur/${encodeURIComponent(lectureMatch[1])}${suffix}`;
    }

    if (path.startsWith("/espace-abonne/kiosque")) {
      return `/(subscriber)/(tabs)/kiosque${suffix}`;
    }

    if (path.startsWith("/espace-abonne")) {
      return `/(subscriber)/(tabs)${suffix}`;
    }

    if (path.startsWith("/reinitialiser-mot-de-passe")) {
      return `/reinitialiser-mot-de-passe${suffix}`;
    }
    if (path.startsWith("/first-login") || path.startsWith("/premiere-connexion")) {
      return `/premiere-connexion${suffix}`;
    }
    if (path.startsWith("/connexion") || path.startsWith("/inscription")) {
      return `/connexion${suffix}`;
    }

    const paymentOfferMatch = path.match(
      /^\/espace-abonne\/paiement\/abonnement\/([^/?#]+)/
    );
    if (paymentOfferMatch) {
      return `/(subscriber)/payment-abonnement?offerId=${encodeURIComponent(paymentOfferMatch[1])}`;
    }

    if (path.startsWith("/abonnement")) {
      return `/abonnement${suffix}`;
    }

    if (path === "/" || path === "") {
      return `/`;
    }

    return "/";
  } catch {
    return null;
  }
}
