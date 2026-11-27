"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";

const SESSION_CHECK_MS = 5 * 60 * 1000;
const REMEMBER_KEY = "ct_admin_remember_me";

function redirectToLogin(reason: "expired" | "unauthorized") {
  const suffix = reason === "expired" ? "?expired=1" : "";
  window.location.href = `/connexion${suffix}`;
}

export default function AdminAuthGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!pathname?.startsWith("/admin")) return;

    let disposed = false;

    async function checkSession(silent = true) {
      try {
        const res = await fetch("/api/auth/session", { cache: "no-store" });
        if (res.ok) return;

        const data = await res.json().catch(() => ({}));
        if (disposed) return;

        if (data?.code === "SESSION_EXPIRED" || res.status === 401) {
          if (!silent) {
            toast.error("Session expirée", {
              description: "Reconnectez-vous pour continuer.",
            });
          }
          redirectToLogin("expired");
        }
      } catch {
        // réseau : ne pas déconnecter brutalement
      }
    }

    void checkSession(true);

    const interval = window.setInterval(() => {
      void checkSession(true);
    }, SESSION_CHECK_MS);

    function onVisibility() {
      if (document.visibilityState === "visible") {
        void checkSession(true);
      }
    }
    document.addEventListener("visibilitychange", onVisibility);

    const originalFetch = window.fetch.bind(window);
    window.fetch = async (...args) => {
      const response = await originalFetch(...args);
      const input = args[0];
      const url =
        typeof input === "string"
          ? input
          : input instanceof Request
            ? input.url
            : "";

      if (
        url.includes("/api/") &&
        !url.includes("/api/auth/login") &&
        !url.includes("/api/auth/logout") &&
        response.status === 401
      ) {
        const clone = response.clone();
        const data = await clone.json().catch(() => ({}));
        if (data?.code === "SESSION_EXPIRED") {
          toast.error("Session expirée", {
            description: "Reconnectez-vous pour continuer.",
          });
          redirectToLogin("expired");
        }
      }

      return response;
    };

    return () => {
      disposed = true;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
      window.fetch = originalFetch;
    };
  }, [pathname, router]);

  return <>{children}</>;
}

export { REMEMBER_KEY };
