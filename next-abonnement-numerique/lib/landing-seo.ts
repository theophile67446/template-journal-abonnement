import type { Metadata } from "next";
import type { SubscriptionOffer } from "@/lib/data";

export function getSiteUrl() {
  return (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_ABONNEMENT_URL ||
    "http://localhost:3001"
  ).replace(/\/$/, "");
}

type PageSeoInput = {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
};

export function buildLandingMetadata(input: PageSeoInput): Metadata {
  const siteUrl = getSiteUrl();
  const canonical = input.path.startsWith("/") ? input.path : `/${input.path}`;
  const url = `${siteUrl}${canonical}`;

  return {
    title: input.title,
    description: input.description,
    keywords: input.keywords,
    alternates: { canonical },
    openGraph: {
      title: `${input.title} | Cameroon Tribune`,
      description: input.description,
      url,
      type: "website",
      locale: "fr_CM",
      images: [
        {
          url: "/og-image.png",
          width: 1200,
          height: 630,
          alt: input.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${input.title} | Cameroon Tribune`,
      description: input.description,
      images: ["/og-image.png"],
    },
  };
}

export function buildOffersJsonLd(offers: SubscriptionOffer[], pagePath: string) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: "Abonnement numérique Cameroon Tribune",
    description:
      "Accès au kiosque numérique PDF, archives et contenus premium du quotidien national.",
    brand: { "@type": "Brand", name: "Cameroon Tribune" },
    offers: offers.map((offer) => ({
      "@type": "Offer",
      name: offer.name,
      price: offer.priceNum,
      priceCurrency: "XAF",
      availability: offer.active
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      url: `${siteUrl}${pagePath}`,
    })),
  };
}

export function buildWebPageJsonLd(title: string, description: string, path: string) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: title,
    description,
    url: `${siteUrl}${path}`,
    isPartOf: {
      "@type": "WebSite",
      name: "Cameroon Tribune Abonnement",
      url: siteUrl,
    },
  };
}
