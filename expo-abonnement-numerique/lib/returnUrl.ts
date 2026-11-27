import { ABONNEMENT_WEB_BASE_URL, CT_PUBLIC_BASE_URL } from "@/lib/config";
import { mapWebUrlToAppRoute } from "@/lib/deep-link";

const DEFAULT_CT_ORIGINS = [
  "https://www.cameroon-tribune.cm",
  "https://cameroon-tribune.cm",
  "https://srv1603650.hstgr.cloud:444",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
];

function getCtOrigins(): string[] {
  const fromEnv =
    process.env.EXPO_PUBLIC_ALLOWED_RETURN_ORIGINS?.split(",")
      .map((value) => value.trim())
      .filter(Boolean) ?? [];

  const ctBase = CT_PUBLIC_BASE_URL.replace(/\/$/, "");
  return [...new Set([...DEFAULT_CT_ORIGINS, ...fromEnv, ctBase])];
}

function getAbonnementOrigin(): string | null {
  try {
    const base = ABONNEMENT_WEB_BASE_URL.startsWith("http")
      ? ABONNEMENT_WEB_BASE_URL
      : `https://${ABONNEMENT_WEB_BASE_URL}`;
    return new URL(base).origin;
  } catch {
    return null;
  }
}

/**
 * Valide un `returnUrl` pointant vers le site CT public (ouvre le navigateur système).
 */
export function validateCtReturnUrl(raw: string | null | undefined): string | null {
  if (!raw?.trim()) return null;

  if (/%00/i.test(raw) || /%2f%2f/i.test(raw)) {
    console.warn("[returnUrl] rejected encoded bypass");
    return null;
  }

  let normalized = raw.trim();
  try {
    normalized = decodeURIComponent(normalized);
  } catch {
    return null;
  }

  if (/^(javascript|data|vbscript|blob):/i.test(normalized)) {
    console.warn("[returnUrl] rejected dangerous scheme");
    return null;
  }

  if (normalized.startsWith("//")) {
    console.warn("[returnUrl] rejected protocol-relative URL");
    return null;
  }

  const ctBase = CT_PUBLIC_BASE_URL.replace(/\/$/, "");
  const allowedOrigins = getCtOrigins();

  if (normalized.startsWith("/") && !normalized.startsWith("//")) {
    return `${ctBase}${normalized}`;
  }

  try {
    const url = new URL(normalized);
    if (url.username || url.password) {
      console.warn("[returnUrl] rejected URL with credentials");
      return null;
    }

    const origin = url.origin;
    const abonnementOrigin = getAbonnementOrigin();
    if (abonnementOrigin && origin === abonnementOrigin) {
      return null;
    }

    if (!allowedOrigins.includes(origin)) {
      console.warn("[returnUrl] rejected origin:", origin);
      return null;
    }

    return url.toString();
  } catch {
    return null;
  }
}

/** Tente de mapper un returnUrl abonnement web vers une route interne expo-router. */
export function resolveAbonnementReturnRoute(
  raw: string | null | undefined
): string | null {
  if (!raw?.trim()) return null;

  let normalized = raw.trim();
  try {
    normalized = decodeURIComponent(normalized);
  } catch {
    return null;
  }

  if (normalized.startsWith("/") && !normalized.startsWith("//")) {
    const aboBase = ABONNEMENT_WEB_BASE_URL.replace(/\/$/, "");
    return mapWebUrlToAppRoute(`${aboBase}${normalized}`);
  }

  return mapWebUrlToAppRoute(normalized);
}

export type MobilePostLoginAction =
  | { kind: "must-change-password" }
  | { kind: "admin" }
  | { kind: "open-ct-browser"; url: string }
  | { kind: "internal-route"; route: string }
  | { kind: "default-subscriber" };

export function resolveMobilePostLogin(input: {
  returnUrlRaw?: string | null;
  accountType?: "admin" | "subscriber";
  mustChangePassword?: boolean;
}): MobilePostLoginAction {
  if (input.mustChangePassword) {
    return { kind: "must-change-password" };
  }

  if (input.accountType === "admin") {
    return { kind: "admin" };
  }

  const ctUrl = validateCtReturnUrl(input.returnUrlRaw);
  if (ctUrl) {
    return { kind: "open-ct-browser", url: ctUrl };
  }

  const internalRoute = resolveAbonnementReturnRoute(input.returnUrlRaw);
  if (internalRoute) {
    return { kind: "internal-route", route: internalRoute };
  }

  if (input.returnUrlRaw?.trim()) {
    console.warn("[returnUrl] invalid mobile returnUrl — fallback in-app navigation");
  }

  return { kind: "default-subscriber" };
}
