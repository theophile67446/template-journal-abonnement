import "server-only";

import {
  CT_SESSION_COOKIE,
  LEGACY_FRONT_SESSION_COOKIE,
} from "@/lib/auth-cookies";
import {
  fetchSubscriberEntitlements,
  normalizeEntitlementsPayload,
  type SubscriberEntitlements,
} from "@/lib/entitlements";
import { verifyCtSession } from "@/lib/ct-session";
import { verifyLegacySession } from "@/lib/legacy-front-session";

export interface ResolvedSubscriber {
  id: string;
  email: string;
  name: string;
  accountStatus: string;
}

export interface ResolvedSubscription {
  status: string;
  planCode: string | null;
  coversDigital: boolean;
  coversPdf: boolean;
  expiresAt: string | null;
}

export type SsoAuthSource = "ct-session" | "legacy";

export type SsoResolveResult =
  | { authenticated: false }
  | {
      authenticated: true;
      source: SsoAuthSource;
      subscriber: ResolvedSubscriber;
      subscription?: ResolvedSubscription;
      entitlements?: SubscriberEntitlements;
    };

type CookieReader = {
  get: (name: string) => { value: string } | undefined;
};

/**
 * Résout l'authentification abonné pour next-journal-numerique.
 * Flux : cookie `ct-session` (JWT local) → entitlements strapi-journal-numerique → `ct_front_session` legacy.
 * L'appel SSO bootstrap vers abonnement a été supprimé (séparation des responsabilités).
 */
export async function resolveSsoAuth(
  cookieReader: CookieReader
): Promise<SsoResolveResult> {
  const ctSessionToken = cookieReader.get(CT_SESSION_COOKIE)?.value;

  if (ctSessionToken) {
    const jwtSession = await verifyCtSession(ctSessionToken);
    if (
      jwtSession?.accountType === "subscriber" &&
      !jwtSession.mustChangePassword
    ) {
      // Charger les entitlements depuis strapi-journal-numerique directement
      const entitlements = await fetchSubscriberEntitlements(jwtSession.userId);

      return {
        authenticated: true,
        source: "ct-session",
        subscriber: {
          id: jwtSession.userId,
          email: jwtSession.email,
          name: jwtSession.email,
          accountStatus: "actif",
        },
        entitlements,
      };
    }
  }

  // Fallback : cookie legacy ct_front_session (sessions antérieures)
  const legacyToken = cookieReader.get(LEGACY_FRONT_SESSION_COOKIE)?.value;
  if (legacyToken) {
    const legacy = verifyLegacySession(legacyToken);
    if (legacy) {
      const entitlements = await fetchSubscriberEntitlements(legacy.subscriberId);
      return {
        authenticated: true,
        source: "legacy",
        subscriber: {
          id: legacy.subscriberId,
          email: legacy.email,
          name: legacy.name,
          accountStatus: legacy.accountStatus,
        },
        entitlements,
      };
    }
  }

  return { authenticated: false };
}
