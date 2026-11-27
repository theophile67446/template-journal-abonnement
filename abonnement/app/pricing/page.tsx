import LandingShell from "@/components/landing/LandingShell";
import PricingPageContent from "@/components/landing/PricingPageContent";
import { fetchLandingData } from "@/lib/landing-data";
import { getLandingViewer } from "@/lib/landing-session";
import {
  buildLandingMetadata,
  buildOffersJsonLd,
  buildWebPageJsonLd,
} from "@/lib/landing-seo";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";

const PAGE_DESCRIPTION =
  "Comparez les forfaits d'abonnement Cameroon Tribune : tarifs en FCFA, durées et avantages. Offres actives définies par l'administration abonnement.";

export const metadata = buildLandingMetadata({
  title: "Tarifs & comparatif des forfaits",
  description: PAGE_DESCRIPTION,
  path: "/pricing",
  keywords: [
    "tarifs abonnement Cameroon Tribune",
    "comparatif forfaits presse",
    "prix journal PDF Cameroun",
    "abonnement 6 mois 12 mois",
  ],
});

export default async function PricingPage() {
  const session = await getSession();
  if (session?.mustChangePassword) redirect("/changer-mot-de-passe");

  const [data, viewer] = await Promise.all([fetchLandingData(), getLandingViewer()]);

  const jsonLd = [
    buildOffersJsonLd(data.offers, "/pricing"),
    buildWebPageJsonLd("Tarifs abonnement Cameroon Tribune", PAGE_DESCRIPTION, "/pricing"),
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <LandingShell viewer={viewer}>
        <PricingPageContent data={data} viewer={viewer} />
      </LandingShell>
    </>
  );
}
