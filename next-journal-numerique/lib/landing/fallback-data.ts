import type { SubscriptionOffer } from "./types";

export function getFallbackOffers(): SubscriptionOffer[] {
  return [
    {
      id: "fallback-offer-6m",
      name: "Abonnement 6 mois",
      duration: "6 mois",
      durationMonths: 6,
      price: "30 000 FCFA",
      priceNum: 30_000,
      active: true,
      description: "Kiosque PDF\nArchives\nArticles premium",
    },
    {
      id: "fallback-offer-12m",
      name: "Abonnement 12 mois",
      duration: "12 mois",
      durationMonths: 12,
      price: "52 500 FCFA",
      priceNum: 52_500,
      active: true,
      description: "Offre annuelle recommandée",
    },
  ];
}
