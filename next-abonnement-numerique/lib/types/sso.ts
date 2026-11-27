/** Types SSO CT ↔ Abonnement (bootstrap session abonné). */

export type SsoSubscriptionStatus =
  | "actif"
  | "expiré"
  | "en_attente"
  | "suspendu"
  | "annulé"
  | "aucun";

export interface SsoSubscriber {
  id: string;
  email: string;
  name: string;
  accountStatus: string;
}

export interface SsoSubscriptionEntitlements {
  status: SsoSubscriptionStatus;
  planCode: string | null;
  coversDigital: boolean;
  coversPdf: boolean;
  expiresAt: string | null;
}

/** Entitlements publics (API CT / mobile). */
export interface SubscriberEntitlements {
  digitalArticles: boolean;
  pdfEditions: boolean;
  status: SsoSubscriptionStatus | "expire";
  expiresAt: string | null;
  planCode: string | null;
}

export interface SsoBootstrapResponse {
  ok: true;
  subscriber: SsoSubscriber;
  subscription: SsoSubscriptionEntitlements;
  entitlements: SubscriberEntitlements;
}

export interface SsoBootstrapError {
  ok: false;
  error: string;
}
