import LandingShell from "@/components/landing/LandingShell";
import LandingSubHero from "@/components/landing/LandingSubHero";
import LandingFeaturesContent from "@/components/landing/LandingFeaturesContent";
import LandingValueProps from "@/components/landing/LandingValueProps";
import LandingFaq from "@/components/landing/LandingFaq";
import LandingCtaBand from "@/components/landing/LandingCtaBand";
import LandingTrustBar from "@/components/landing/LandingTrustBar";
import { getLandingViewer } from "@/lib/landing-session";
import { buildLandingMetadata, buildWebPageJsonLd } from "@/lib/landing-seo";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";

const PAGE_DESCRIPTION =
  "Découvrez toutes les fonctionnalités de la plateforme d'abonnement Cameroon Tribune : kiosque PDF, archives, premium web, multi-appareils et paiement sécurisé.";

export const metadata = buildLandingMetadata({
  title: "Fonctionnalités de la plateforme",
  description: PAGE_DESCRIPTION,
  path: "/fonctionnalites",
  keywords: [
    "fonctionnalités abonnement presse",
    "kiosque numérique Cameroun",
    "lecture PDF journal",
    "archives Cameroon Tribune",
  ],
});

export default async function FonctionnalitesPage() {
  const session = await getSession();
  if (session?.mustChangePassword) redirect("/changer-mot-de-passe");

  const viewer = await getLandingViewer();
  const pageJsonLd = buildWebPageJsonLd(
    "Fonctionnalités abonnement Cameroon Tribune",
    PAGE_DESCRIPTION,
    "/fonctionnalites"
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(pageJsonLd) }}
      />
      <LandingShell viewer={viewer}>
        <LandingSubHero
          eyebrow="Plateforme numérique"
          title="Une suite complète pour lire, archiver et analyser"
          description="Du kiosque PDF aux articles premium web, chaque outil est conçu pour les lecteurs exigeants et les organisations."
          primaryCta={{ label: "Voir les tarifs", href: "/pricing" }}
          secondaryCta={{ label: "Découvrir les produits", href: "/produits" }}
        />
        <LandingTrustBar />
        <LandingFeaturesContent />
        <LandingValueProps />
        <LandingFaq />
        <LandingCtaBand viewer={viewer} />
      </LandingShell>
    </>
  );
}
