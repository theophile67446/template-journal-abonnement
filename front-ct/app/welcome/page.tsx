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
  "Abonnez-vous au Cameroon Tribune : kiosque numérique PDF, éditions du jour, archives et contenus premium. Formules configurées par l'administration.";

export const metadata = buildLandingMetadata({
  title: "Abonnement numérique — Forfaits & Kiosque PDF",
  description: PAGE_DESCRIPTION,
  path: "/welcome",
  keywords: [
    "abonnement Cameroon Tribune",
    "journal PDF Cameroun",
    "kiosque numérique",
    "presse camerounaise",
  ],
});

export default async function WelcomePage() {
  if (await landingRequiresPasswordChange()) {
    redirect(`${getAbonnementBaseUrl()}/changer-mot-de-passe`);
  }

  const [data, viewer] = await Promise.all([fetchLandingData(), getLandingViewer()]);

  const productJsonLd = buildOffersJsonLd(data.offers, "/welcome");
  const pageJsonLd = buildWebPageJsonLd(
    "Abonnement numérique Cameroon Tribune",
    PAGE_DESCRIPTION,
    "/welcome"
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
