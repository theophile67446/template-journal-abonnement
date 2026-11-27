"use client";

/**
 * Déconnexion unifiée CT → abonnement (PROMPT 3.3).
 * Idempotent : appels multiples sans effet de bord.
 */
export async function performClientLogout(options?: {
  redirectTo?: string;
  reload?: boolean;
}): Promise<void> {
  const redirectTo = options?.redirectTo;
  const shouldReload = options?.reload ?? !redirectTo;

  try {
    await fetch("/api/auth/logout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        redirectTo ? { redirect: redirectTo } : {}
      ),
      cache: "no-store",
    });
  } catch {
    /* idempotent */
  }

  if (redirectTo && typeof window !== "undefined") {
    window.location.assign(redirectTo);
    return;
  }

  if (shouldReload && typeof window !== "undefined") {
    window.location.reload();
  }
}
