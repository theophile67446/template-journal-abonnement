import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { LandingData } from "@/lib/landing/landing-data";
import type { LandingViewer } from "@/lib/landing/landing-session";
import { LANDING_FORFAITS_HREF } from "@/lib/landing/landing-links";
import LandingHero from "@/components/landing/LandingHero";
import LandingTrustBar from "@/components/landing/LandingTrustBar";
import LandingHowItWorks from "@/components/landing/LandingHowItWorks";
import LandingPlans from "@/components/landing/LandingPlans";
import LandingEditions from "@/components/landing/LandingEditions";
import LandingPremiumArticles from "@/components/landing/LandingPremiumArticles";
import LandingValueProps from "@/components/landing/LandingValueProps";
import LandingFaq from "@/components/landing/LandingFaq";
import LandingCtaBand from "@/components/landing/LandingCtaBand";
import { LandingContainer } from "@/components/landing/landing-primitives";

type LandingPageProps = {
  data: LandingData;
  viewer?: LandingViewer | null;
};

export default function LandingPage({ data, viewer }: LandingPageProps) {
  return (
    <main className="bg-white">
      <LandingHero featuredEdition={data.featuredEdition} viewer={viewer} />
      <LandingTrustBar />
      <LandingHowItWorks />
      <LandingPlans
        offers={data.offers}
        featuredEdition={data.featuredEdition}
        viewer={viewer}
      />
      <section className="border-y border-border/60 bg-background py-12">
        <LandingContainer className="flex flex-col items-center justify-between gap-6 sm:flex-row">
          <div>
            <p className="text-sm font-semibold text-ct-green">Comparatif complet</p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-foreground">
              Analysez chaque formule en détail
            </h2>
          </div>
          <Link
            href={LANDING_FORFAITS_HREF}
            className="inline-flex items-center gap-2 rounded-xl bg-foreground px-6 py-3 text-sm font-semibold text-background transition-opacity hover:opacity-90"
          >
            Voir les forfaits <ArrowRight className="h-4 w-4" />
          </Link>
        </LandingContainer>
      </section>
      <LandingEditions editions={data.editions} viewer={viewer} />
      <LandingPremiumArticles articles={data.premiumArticles} />
      <LandingValueProps />
      <LandingFaq />
      <LandingCtaBand viewer={viewer} />
    </main>
  );
}
