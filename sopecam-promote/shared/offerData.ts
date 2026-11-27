// ============================================================
// SOPECAM — Données tarifaires officielles (en FCFA HT)
// ============================================================

export type OfferType = "subscription" | "advertising";

// ---- ABONNEMENTS NUMÉRIQUES ----

export type SubscriptionProduct = "CT" | "CBT" | "CI" | "NYANGA" | "WSL";

export const SUBSCRIPTION_PRODUCTS: Record<SubscriptionProduct, { label: string; description: string; frequency: string }> = {
  CT: { label: "Cameroon Tribune", description: "Le quotidien national de référence", frequency: "Quotidien" },
  CBT: { label: "Cameroon Business Today", description: "L'actualité économique et financière", frequency: "Hebdomadaire" },
  CI: { label: "Cameroon Insider", description: "L'analyse et le décryptage de l'actualité", frequency: "Bi-hebdomadaire" },
  NYANGA: { label: "Nyanga", description: "Le magazine culture, art de vivre et société", frequency: "Mensuel" },
  WSL: { label: "Weekend Sports et Loisirs", description: "Sport, détente et loisirs", frequency: "Hebdomadaire" },
};

export type SubscriptionDuration = "edition" | "monthly" | "quarterly" | "semi_annual" | "annual";

export const SUBSCRIPTION_DURATIONS: Record<SubscriptionDuration, { label: string; shortLabel: string }> = {
  edition: { label: "Une édition", shortLabel: "1 édition" },
  monthly: { label: "Abonnement mensuel", shortLabel: "1 mois" },
  quarterly: { label: "Abonnement trimestriel", shortLabel: "3 mois" },
  semi_annual: { label: "Abonnement 6 mois", shortLabel: "6 mois" },
  annual: { label: "Abonnement annuel", shortLabel: "1 an" },
};

// Tarifs abonnements en FCFA HT
// null = non disponible
export const SUBSCRIPTION_PRICES: Record<SubscriptionProduct, Partial<Record<SubscriptionDuration, number>>> = {
  CT:     { edition: 225,  monthly: 4500,  quarterly: 13500, semi_annual: 26000, annual: 52000 },
  CBT:    { edition: 500,                  quarterly: 6500,  semi_annual: 13000, annual: 26000 },
  CI:     { edition: 200,                  quarterly: 5000,  semi_annual: 10000, annual: 20000 },
  NYANGA: { edition: 500,                                    semi_annual: 3000,  annual: 5000  },
  WSL:    { edition: 200,                                    semi_annual: 4000,  annual: 6000  },
};

// Packs groupés
export type SubscriptionPack = "PACK_3T" | "PACK_2M" | "PACK_PREMIUM";

export const SUBSCRIPTION_PACKS: Record<SubscriptionPack, {
  label: string;
  description: string;
  products: SubscriptionProduct[];
  prices: Partial<Record<SubscriptionDuration, number>>;
}> = {
  PACK_3T: {
    label: "Pack 3T",
    description: "CT + CBT + Cameroon Insider",
    products: ["CT", "CBT", "CI"],
    prices: { semi_annual: 50000, annual: 90000 },
  },
  PACK_2M: {
    label: "Pack 2M",
    description: "Nyanga + Weekend Sports et Loisirs",
    products: ["NYANGA", "WSL"],
    prices: { semi_annual: 6000, annual: 10000 },
  },
  PACK_PREMIUM: {
    label: "Pack Premium",
    description: "CT + CBT + Cameroon Insider + Nyanga + WSL",
    products: ["CT", "CBT", "CI", "NYANGA", "WSL"],
    prices: { semi_annual: 55000, annual: 100000 },
  },
};

// ---- OFFRES PUBLICITAIRES ----

export type AdFormat =
  | "BANDEAU_COUVERTURE"
  | "VISUEL_SIMPLE"
  | "VISUEL_EPINGLE"
  | "VISUEL_LIEN_EPINGLE"
  | "VIDEO_SIMPLE"
  | "VIDEO_EPINGLEE"
  | "OFFRES_SPECIALES"
  | "BANDEAU_HABILLAGE"
  | "PUBLI_REPORTAGE";

export type AdPlatform = "CT" | "CBT_INSIDER" | "DUO_CT_CBT" | "DUO_MAGAZINE";

export const AD_FORMATS: Record<AdFormat, {
  label: string;
  description: string;
  specs: string;
  duration: string;
  technicalFees: number | "negotiable";
}> = {
  BANDEAU_COUVERTURE: {
    label: "Bandeau de couverture",
    description: "Bannière en tête de page, format panoramique",
    specs: "1702 × 630 pixels",
    duration: "1 semaine (7 jours)",
    technicalFees: 50000,
  },
  VISUEL_SIMPLE: {
    label: "Visuel simple",
    description: "Publication sponsorisée avec image carrée",
    specs: "1080 × 1080 pixels",
    duration: "1 publication sponsorisée sur 7 jours",
    technicalFees: 50000,
  },
  VISUEL_EPINGLE: {
    label: "Visuel épinglé",
    description: "Visuel maintenu en tête de fil pendant 7 jours",
    specs: "1080 × 1080 pixels",
    duration: "7 jours",
    technicalFees: 50000,
  },
  VISUEL_LIEN_EPINGLE: {
    label: "Visuel avec lien épinglé",
    description: "Visuel épinglé incluant un lien vers votre site",
    specs: "1080 × 1080 pixels + URL",
    duration: "7 jours",
    technicalFees: 50000,
  },
  VIDEO_SIMPLE: {
    label: "Vidéo simple",
    description: "Publication vidéo sponsorisée",
    specs: "HD 720px — 60 secondes max",
    duration: "1 publication sponsorisée sur 7 jours",
    technicalFees: 200000,
  },
  VIDEO_EPINGLEE: {
    label: "Vidéo épinglée",
    description: "Vidéo maintenue en tête de fil pendant 7 jours",
    specs: "HD 720px — 60 secondes max",
    duration: "7 jours",
    technicalFees: 200000,
  },
  OFFRES_SPECIALES: {
    label: "Offres spéciales",
    description: "Faire-part, nécrologie, anniversaire, mariage…",
    specs: "Format à définir",
    duration: "1 publication",
    technicalFees: "negotiable",
  },
  BANDEAU_HABILLAGE: {
    label: "Bandeau d'habillage",
    description: "Bannière diffusée 3 fois par jour pendant 1 semaine",
    specs: "862 × 148 pixels",
    duration: "1 semaine (3×/jour)",
    technicalFees: 50000,
  },
  PUBLI_REPORTAGE: {
    label: "Publi-reportage",
    description: "Contenu éditorial sponsorisé, épinglé et sponsorisé",
    specs: "Vidéo HD — 3 minutes max",
    duration: "7 jours, publication épinglée et sponsorisée",
    technicalFees: "negotiable",
  },
};

export const AD_PLATFORMS: Record<AdPlatform, { label: string; description: string }> = {
  CT: { label: "Cameroon Tribune", description: "Page officielle Cameroon Tribune" },
  CBT_INSIDER: { label: "CBT / Cameroon Insider", description: "Pages CBT et Cameroon Insider" },
  DUO_CT_CBT: { label: "Duo CT + CBT", description: "Diffusion simultanée sur CT et CBT" },
  DUO_MAGAZINE: { label: "Duo Magazine (Nyanga + WSL)", description: "Diffusion simultanée sur Nyanga et WSL" },
};

// Tarifs publicitaires en FCFA HT (0 = non disponible)
export const AD_PRICES: Record<AdFormat, Record<AdPlatform, number | "negotiable">> = {
  BANDEAU_COUVERTURE:  { CT: 200000, CBT_INSIDER: 100000, DUO_CT_CBT: 250000, DUO_MAGAZINE: 100000 },
  VISUEL_SIMPLE:       { CT: 150000, CBT_INSIDER: 80000,  DUO_CT_CBT: 200000, DUO_MAGAZINE: 80000  },
  VISUEL_EPINGLE:      { CT: 200000, CBT_INSIDER: 100000, DUO_CT_CBT: 250000, DUO_MAGAZINE: 100000 },
  VISUEL_LIEN_EPINGLE: { CT: 250000, CBT_INSIDER: 150000, DUO_CT_CBT: 300000, DUO_MAGAZINE: 150000 },
  VIDEO_SIMPLE:        { CT: 200000, CBT_INSIDER: 100000, DUO_CT_CBT: 250000, DUO_MAGAZINE: 100000 },
  VIDEO_EPINGLEE:      { CT: 250000, CBT_INSIDER: 150000, DUO_CT_CBT: 300000, DUO_MAGAZINE: 150000 },
  OFFRES_SPECIALES:    { CT: 100000, CBT_INSIDER: 0,      DUO_CT_CBT: 0,      DUO_MAGAZINE: 50000  },
  BANDEAU_HABILLAGE:   { CT: 200000, CBT_INSIDER: 200000, DUO_CT_CBT: 400000, DUO_MAGAZINE: 150000 },
  PUBLI_REPORTAGE:     { CT: 300000, CBT_INSIDER: 300000, DUO_CT_CBT: 650000, DUO_MAGAZINE: 250000 },
};

// ---- UTILITAIRES ----

export function formatFCFA(amount: number): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "decimal",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount) + " FCFA";
}

export function getSubscriptionPrice(
  product: SubscriptionProduct,
  duration: SubscriptionDuration
): number | null {
  return SUBSCRIPTION_PRICES[product]?.[duration] ?? null;
}

export function getAdPrice(
  format: AdFormat,
  platform: AdPlatform
): number | "negotiable" | null {
  const price = AD_PRICES[format]?.[platform];
  if (price === undefined) return null;
  if (price === 0) return null;
  return price;
}

export function getAdTechnicalFees(format: AdFormat): number | "negotiable" {
  return AD_FORMATS[format].technicalFees;
}
