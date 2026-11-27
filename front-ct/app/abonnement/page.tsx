import Header from "@/components/Header";
import Footer from "@/components/Footer";
import LandingPage from "@/components/landing/LandingPage";
import { fetchLandingData } from "@/lib/landing/landing-data";
import {
  getLandingViewer,
  landingRequiresPasswordChange,
} from "@/lib/landing/landing-session";
import {
  buildLandingMetadata,
  buildOffersJsonLd,
  buildWebPageJsonLd,
} from "@/lib/landing/landing-seo";
import { getAbonnementBaseUrl } from "@/lib/abonnementLinks";
import { redirect } from "next/navigation";

const PAGE_DESCRIPTION =
  "Abonnez-vous au Cameroon Tribune : kiosque numérique PDF, éditions du jour, archives et contenus premium.";

export const metadata = buildLandingMetadata({
  title: "Abonnement numérique — Forfaits & Kiosque PDF",
  description: PAGE_DESCRIPTION,
  path: "/abonnement",
  keywords: ["abonnement Cameroon Tribune", "kiosque numérique", "presse camerounaise"],
});

/** Alias historique — même landing que `/welcome` avec ancre forfaits. */
export default async function AbonnementLandingPage() {
  if (await landingRequiresPasswordChange()) {
    redirect(`${getAbonnementBaseUrl()}/changer-mot-de-passe`);
  }

  const [data, viewer] = await Promise.all([fetchLandingData(), getLandingViewer()]);

  const productJsonLd = buildOffersJsonLd(data.offers, "/abonnement");
  const pageJsonLd = buildWebPageJsonLd(
    "Abonnement numérique Cameroon Tribune",
    PAGE_DESCRIPTION,
    "/abonnement"
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(pageJsonLd) }}
      />
      <Header />
      <LandingPage data={data} viewer={viewer} />
      <Footer />
    </>
  );
}
