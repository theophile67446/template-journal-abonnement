import {
  getEffectiveSubscriptionStatus,
  type Invoice,
  type Subscription,
  type SubscriptionOffer,
} from "@/lib/data";
import { resolveOfferEntitlements } from "@/lib/offer-entitlements";
import type { SubscriberEntitlements } from "@/lib/types/sso";

export type HubPillarKey = "digital" | "pdf";

export type HubPillarState = {
  key: HubPillarKey;
  title: string;
  active: boolean;
  statusLabel: string;
  statusTone: "success" | "warning" | "muted";
  description: string;
  upsell?: {
    label: string;
    href: string;
  };
};

export function resolveSubscriberEntitlements(input: {
  subscription: Subscription | null;
  offer?: SubscriptionOffer | null;
  invoices?: Invoice[];
}): SubscriberEntitlements {
  const { subscription, offer, invoices = [] } = input;

  if (!subscription) {
    return {
      digitalArticles: false,
      pdfEditions: false,
      status: "aucun",
      expiresAt: null,
      planCode: null,
    };
  }

  const status = getEffectiveSubscriptionStatus(subscription, invoices);
  const isActive = status === "actif";
  const { coversDigital, coversPdf } = resolveOfferEntitlements(
    offer?.name || subscription.offer,
    offer?.description || ""
  );

  return {
    digitalArticles: isActive && coversDigital,
    pdfEditions: isActive && coversPdf,
    status: status === "expiré" ? "expire" : status,
    expiresAt: subscription.endDate || null,
    planCode: subscription.offerId || null,
  };
}

function pillarStatusLabel(
  entitled: boolean,
  subscriptionStatus: SubscriberEntitlements["status"]
): { label: string; tone: HubPillarState["statusTone"] } {
  if (entitled) {
    return { label: "Accès actif", tone: "success" };
  }
  if (subscriptionStatus === "expiré" || subscriptionStatus === "expire") {
    return { label: "Abonnement expiré", tone: "warning" };
  }
  if (subscriptionStatus === "suspendu") {
    return { label: "Compte suspendu", tone: "warning" };
  }
  if (subscriptionStatus === "en_attente") {
    return { label: "Activation en attente", tone: "warning" };
  }
  return { label: "Non inclus dans votre offre", tone: "muted" };
}

export function buildHubPillars(input: {
  entitlements: SubscriberEntitlements;
  isOrganization: boolean;
  organizationName?: string | null;
  latestEditionTitle?: string | null;
}): HubPillarState[] {
  const {
    entitlements,
    isOrganization,
    organizationName,
    latestEditionTitle,
  } = input;

  const orgPrefix = isOrganization
    ? organizationName
      ? `Licence ${organizationName}`
      : "Licence organisation"
    : null;

  const digitalStatus = pillarStatusLabel(
    entitlements.digitalArticles,
    entitlements.status
  );
  const pdfStatus = pillarStatusLabel(entitlements.pdfEditions, entitlements.status);

  const digital: HubPillarState = {
    key: "digital",
    title: "Édition numérique",
    active: entitlements.digitalArticles,
    statusLabel: digitalStatus.label,
    statusTone: digitalStatus.tone,
    description: entitlements.digitalArticles
      ? isOrganization
        ? "Articles premium, favoris et historique de lecture sur le site CT pour votre équipe."
        : "Articles premium, favoris et historique de lecture sur le site Cameroon Tribune."
      : isOrganization
        ? "L'accès aux articles premium n'est pas inclus dans la licence organisation actuelle."
        : "Accédez aux analyses et dossiers exclusifs du site CT.",
    upsell:
      !entitlements.digitalArticles && entitlements.pdfEditions
        ? {
            label: "Ajouter l'accès articles",
            href: "/espace-abonne/abonnement",
          }
        : undefined,
  };

  const pdf: HubPillarState = {
    key: "pdf",
    title: "Journal PDF",
    active: entitlements.pdfEditions,
    statusLabel: pdfStatus.label,
    statusTone: pdfStatus.tone,
    description: entitlements.pdfEditions
      ? latestEditionTitle
        ? `Kiosque actif — dernière édition : ${latestEditionTitle}.`
        : orgPrefix
          ? `${orgPrefix} — kiosque numérique et archives PDF.`
          : "Kiosque numérique, lecture PDF et archives."
      : isOrganization
        ? "Le kiosque PDF n'est pas inclus dans la licence organisation actuelle."
        : "Lisez le quotidien en PDF haute définition depuis votre kiosque.",
    upsell:
      !entitlements.pdfEditions && entitlements.digitalArticles
        ? {
            label: "Ajouter le kiosque PDF",
            href: "/espace-abonne/abonnement",
          }
        : undefined,
  };

  if (!entitlements.digitalArticles && !entitlements.pdfEditions) {
    digital.upsell = {
      label: "Découvrir les offres",
      href: "/espace-abonne/abonnement",
    };
    pdf.upsell = {
      label: "Découvrir les offres",
      href: "/espace-abonne/abonnement",
    };
  }

  return [digital, pdf];
}
