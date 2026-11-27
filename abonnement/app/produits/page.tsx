import LandingShell from "@/components/landing/LandingShell";
import LandingSubHero from "@/components/landing/LandingSubHero";
import LandingProductsContent from "@/components/landing/LandingProductsContent";
import LandingPremiumArticles from "@/components/landing/LandingPremiumArticles";
import LandingFaq from "@/components/landing/LandingFaq";
import LandingCtaBand from "@/components/landing/LandingCtaBand";
import LandingTrustBar from "@/components/landing/LandingTrustBar";
import { fetchLandingData } from "@/lib/landing-data";
import { getLandingViewer } from "@/lib/landing-session";
import { buildLandingMetadata, buildWebPageJsonLd } from "@/lib/landing-seo";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";

const PAGE_DESCRIPTION =
  "Produits Cameroon Tribune : abonnements numériques, éditions PDF à l'unité et édition web premium. Catalogue et tarifs mis à jour depuis l'administration.";

export const metadata = buildLandingMetadata({
  title: "Produits & catalogue numérique",
  description: PAGE_DESCRIPTION,
  path: "/produits",
  keywords: [
    "produits Cameroon Tribune",
    "édition PDF à l'unité",
    "abonnement journal Cameroun",
    "catalogue kiosque numérique",
  ],
});

export default async function ProduitsPage() {
  const session = await getSession();
  if (session?.mustChangePassword) redirect("/changer-mot-de-passe");

  const [data, viewer] = await Promise.all([fetchLandingData(), getLandingViewer()]);

  const pageJsonLd = buildWebPageJsonLd(
    "Produits abonnement Cameroon Tribune",
    PAGE_DESCRIPTION,
    "/produits"
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(pageJsonLd) }}
      />
      <LandingShell viewer={viewer}>
        <LandingSubHero
          eyebrow="Catalogue officiel"
          title="Abonnement, numéros à l'unité et lecture web"
          description="Trois produits complémentaires pour couvrir tous les usages — du lecteur occasionnel à l'institution."
          primaryCta={{ label: "Comparer les forfaits", href: "/pricing" }}
          secondaryCta={{ label: "Voir les fonctionnalités", href: "/fonctionnalites" }}
        />
        <LandingTrustBar />
        <LandingProductsContent data={data} viewer={viewer} />
        <LandingPremiumArticles articles={data.premiumArticles} />
        <LandingFaq />
        <LandingCtaBand viewer={viewer} />
      </LandingShell>
    </>
  );
}
