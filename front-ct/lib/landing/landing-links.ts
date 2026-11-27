import {
  buildAccountUrl,
  buildLoginUrl,
  getAbonnementBaseUrl,
} from "@/lib/abonnementLinks";
import type { LandingViewer } from "@/lib/landing/landing-session";

export const LANDING_FORFAITS_HREF = "/welcome#forfaits";
export const LANDING_ABONNEMENT_HREF = "/abonnement#forfaits";

function aboPath(path: string): string {
  const base = getAbonnementBaseUrl();
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

export function buildSignupUrl(): string {
  return aboPath("/inscription");
}

export function buildLandingLoginUrl(returnPath?: string): string {
  return buildLoginUrl(returnPath ?? "/welcome");
}

function buildPurchaseLoginUrl(purchasePath: string): string {
  return `${aboPath("/connexion")}?redirect=${encodeURIComponent(purchasePath)}`;
}

export function buildSubscribeUrl(offerId: string): string {
  const path = `/espace-abonne/paiement/abonnement/${encodeURIComponent(offerId)}`;
  return buildPurchaseLoginUrl(path);
}

export function buildEditionPurchaseUrl(editionId: string): string {
  const path = `/espace-abonne/paiement/${encodeURIComponent(editionId)}`;
  return buildPurchaseLoginUrl(path);
}

export function buildSubscribeUrlForViewer(
  offerId: string,
  viewer: LandingViewer | null | undefined
): string {
  if (viewer?.isSubscriber) {
    return aboPath(`/espace-abonne/paiement/abonnement/${encodeURIComponent(offerId)}`);
  }
  return buildSubscribeUrl(offerId);
}

export function buildEditionPurchaseUrlForViewer(
  editionId: string,
  viewer: LandingViewer | null | undefined
): string {
  if (viewer?.isSubscriber) {
    return aboPath(`/espace-abonne/paiement/${encodeURIComponent(editionId)}`);
  }
  return buildEditionPurchaseUrl(editionId);
}

export function buildViewerSpaceUrl(viewer: LandingViewer | null | undefined): string {
  if (viewer?.spaceHref) return viewer.spaceHref;
  return buildAccountUrl();
}
