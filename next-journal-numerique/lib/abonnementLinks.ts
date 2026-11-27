import { validateReturnUrl } from "@/lib/returnUrl";

export function getAbonnementBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_ABONNEMENT_URL ||
    process.env.ABONNEMENT_PUBLIC_URL ||
    "http://localhost:3001"
  ).replace(/\/$/, "");
}

export function getCtBaseUrl(): string {
  if (typeof window !== "undefined") {
    return window.location.origin.replace(/\/$/, "");
  }
  return (
    process.env.NEXT_PUBLIC_CT_URL ||
    process.env.CT_URL ||
    "http://localhost:3000"
  ).replace(/\/$/, "");
}

function resolveReturnTarget(returnPath?: string): string | null {
  if (returnPath?.trim()) {
    return validateReturnUrl(returnPath, {
      ctBaseUrl: getCtBaseUrl(),
      abonnementBaseUrl: getAbonnementBaseUrl(),
    });
  }

  if (typeof window !== "undefined") {
    const path =
      window.location.pathname + window.location.search + window.location.hash;
    return validateReturnUrl(path, {
      ctBaseUrl: getCtBaseUrl(),
      abonnementBaseUrl: getAbonnementBaseUrl(),
    });
  }

  return null;
}

/** URL de connexion next-journal-numerique avec `returnUrl` encodé. */
export function buildLoginUrl(returnPath?: string): string {
  const base = `${getCtBaseUrl()}/connexion`;
  const returnUrl = resolveReturnTarget(returnPath);
  if (!returnUrl) return base;
  return `${base}?returnUrl=${encodeURIComponent(returnUrl)}`;
}

/** Catalogue / landing abonnement sur next-journal-numerique (intégrée). */
export function buildSubscriptionUrl(anchor?: string): string {
  const base = `${getCtBaseUrl()}/welcome`;
  if (!anchor?.trim()) return base;
  return `${base}#${anchor.replace(/^#/, "")}`;
}

/** Ancre forfaits (paywall, modales premium). */
export function buildSubscriptionOffersUrl(): string {
  return "https://www.offresopecam.online/";
}

/** Achat unitaire d'une édition → connexion puis page de paiement. */
export function buildUnitEditionUrl(editionId: string): string {
  const base = getAbonnementBaseUrl();
  const purchasePath = `/espace-abonne/paiement/${encodeURIComponent(editionId)}`;
  return `${base}/connexion?redirect=${encodeURIComponent(purchasePath)}`;
}

/** Cible redirect 308 pour l'ancienne route CT `/subscription`. */
export function resolveLegacySubscriptionRedirect(
  searchParams: Record<string, string | string[] | undefined>
): string {
  const unit = searchParams.unit === "true";
  const editionRaw = searchParams.edition;
  const editionId = Array.isArray(editionRaw) ? editionRaw[0] : editionRaw;

  if (unit && editionId?.trim()) {
    return buildUnitEditionUrl(editionId.trim());
  }

  return buildSubscriptionUrl();
}

/** Espace abonné (compte CT). */
export function buildAccountUrl(): string {
  return `${getCtBaseUrl()}/mon-compte`;
}

/** Réinitialisation mot de passe (next-journal-numerique). */
export function buildForgotPasswordUrl(): string {
  return `${getCtBaseUrl()}/reinitialiser-mot-de-passe`;
}
