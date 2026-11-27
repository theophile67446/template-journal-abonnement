"use client";

import { useCallback, useEffect, useState } from "react";

import { performClientLogout } from "@/lib/auth-client";

export interface SubscriberSession {
  id: string;
  name: string;
  email: string;
  accountStatus: string;
}

export interface SubscriberEntitlements {
  digitalArticles: boolean;
  pdfEditions: boolean;
  status: string;
  expiresAt: string | null;
  planCode: string | null;
}

const DEFAULT_ENTITLEMENTS: SubscriberEntitlements = {
  digitalArticles: false,
  pdfEditions: false,
  status: "aucun",
  expiresAt: null,
  planCode: null,
};

export interface UseSubscriberSessionResult {
  /** @deprecated Utiliser `canReadPremium` — basé sur l'abonnement actif couvrant les articles. */
  isSubscribed: boolean;
  canReadPremium: boolean;
  entitlements: SubscriberEntitlements;
  subscriber: SubscriberSession | null;
  loading: boolean;
  refetch: () => void;
  logout: (redirectTo?: string) => Promise<void>;
}

/**
 * Hook client — session abonné via GET /api/auth/session.
 * `canReadPremium` = entitlements.digitalArticles (abonnement actif + offre numérique).
 */
export function useSubscriberSession(): UseSubscriberSessionResult {
  const [subscriber, setSubscriber] = useState<SubscriberSession | null>(null);
  const [entitlements, setEntitlements] =
    useState<SubscriberEntitlements>(DEFAULT_ENTITLEMENTS);
  const [loading, setLoading] = useState(true);

  const checkSession = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/session", {
        cache: "no-store",
        credentials: "include",
      });
      const data = await res.json();
      if (data.authenticated) {
        setSubscriber(data.subscriber as SubscriberSession);
        setEntitlements(
          (data.entitlements as SubscriberEntitlements) ?? DEFAULT_ENTITLEMENTS
        );
      } else {
        setSubscriber(null);
        setEntitlements(DEFAULT_ENTITLEMENTS);
      }
    } catch {
      setSubscriber(null);
      setEntitlements(DEFAULT_ENTITLEMENTS);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") {
        void checkSession();
      }
    };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [checkSession]);

  const logout = useCallback(async (redirectTo?: string) => {
    setSubscriber(null);
    setEntitlements(DEFAULT_ENTITLEMENTS);
    await performClientLogout({
      redirectTo,
      reload: !redirectTo,
    });
  }, []);

  const canReadPremium = entitlements.digitalArticles;

  return {
    isSubscribed: canReadPremium,
    canReadPremium,
    entitlements,
    subscriber,
    loading,
    refetch: checkSession,
    logout,
  };
}
