import type { LandingViewer } from "@/lib/landing-session";

/** Connexion avec redirection interne vers le tunnel paiement (après auth). */
function buildPurchaseLoginUrl(purchasePath: string): string {
  return `/connexion?redirect=${encodeURIComponent(purchasePath)}`;
}

/** Login puis page de paiement abonnement pour l'offre choisie. */
export function buildSubscribeUrl(offerId: string): string {
  const path = `/espace-abonne/paiement/abonnement/${encodeURIComponent(offerId)}`;
  return buildPurchaseLoginUrl(path);
}

/** Login puis page d'achat unitaire de l'édition. */
export function buildEditionPurchaseUrl(editionId: string): string {
  const path = `/espace-abonne/paiement/${encodeURIComponent(editionId)}`;
  return buildPurchaseLoginUrl(path);
}

export function buildSubscribeUrlForViewer(
  offerId: string,
  viewer: LandingViewer | null | undefined
): string {
  if (viewer?.accountType === "subscriber") {
    return `/espace-abonne/paiement/abonnement/${encodeURIComponent(offerId)}`;
  }
  return buildSubscribeUrl(offerId);
}

export function buildEditionPurchaseUrlForViewer(
  editionId: string,
  viewer: LandingViewer | null | undefined
): string {
  if (viewer?.accountType === "subscriber") {
    return `/espace-abonne/paiement/${encodeURIComponent(editionId)}`;
  }
  return buildEditionPurchaseUrl(editionId);
}
