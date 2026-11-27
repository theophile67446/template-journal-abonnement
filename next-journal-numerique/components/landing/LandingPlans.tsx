import Link from "next/link";
import { BookOpen, Check, Sparkles } from "lucide-react";
import type { SubscriptionOffer } from "@/lib/landing/types";
import { offerHighlights, UNIT_EDITION_PRICE_FCFA } from "@/lib/landing/landing-content";
import {
  buildEditionPurchaseUrlForViewer,
  buildLandingLoginUrl,
  buildSubscribeUrlForViewer,
} from "@/lib/landing/landing-links";
import type { LandingEdition } from "@/lib/landing/landing-data";
import type { LandingViewer } from "@/lib/landing/landing-session";
import {
  LandingCard,
  LandingContainer,
  LandingSectionHeader,
} from "@/components/landing/landing-primitives";

type LandingPlansProps = {
  offers: SubscriptionOffer[];
  featuredEdition: LandingEdition | null;
  viewer?: LandingViewer | null;
  compact?: boolean;
};

function formatPrice(value: number) {
  return value.toLocaleString("fr-FR");
}

export default function LandingPlans({
  offers,
  featuredEdition,
  viewer,
  compact,
}: LandingPlansProps) {
  const recommendedMonths = Math.max(...offers.map((o) => o.durationMonths), 0);
  const unitHref = featuredEdition
    ? buildEditionPurchaseUrlForViewer(featuredEdition.id, viewer)
    : buildLandingLoginUrl();

  return (
    <section id="forfaits" className="scroll-mt-24 bg-background py-20 lg:py-24">
      <LandingContainer>
        {!compact && (
          <LandingSectionHeader
            eyebrow="Tarification officielle"
            title="Des formules claires, définies par l'administration"
            description="Les montants affichés proviennent des offres actives configurées dans l'espace admin abonnement — sans tarif codé en dur."
          />
        )}

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
          {offers.map((offer) => {
            const isRecommended =
              offer.durationMonths === recommendedMonths && offers.length > 1;
            const monthly =
              offer.durationMonths > 0
                ? Math.round(offer.priceNum / offer.durationMonths)
                : offer.priceNum;
            const highlights = offerHighlights(offer);

            return (
              <LandingCard key={offer.id} highlighted={isRecommended} className="flex flex-col">
                {isRecommended && (
                  <div className="mb-4 inline-flex w-fit items-center gap-1.5 rounded-full bg-ct-green/10 px-3 py-1 text-xs font-semibold text-ct-green">
                    <Sparkles className="h-3.5 w-3.5" /> Recommandé
                  </div>
                )}

                <p className="text-sm font-medium text-muted-foreground">{offer.duration}</p>
                <h3 className="mt-1 font-serif text-2xl font-semibold text-foreground">
                  {offer.name}
                </h3>

                <div className="mt-5 flex items-baseline gap-1.5">
                  <span className="text-4xl font-bold tracking-tight text-foreground">
                    {formatPrice(offer.priceNum)}
                  </span>
                  <span className="text-sm font-medium text-muted-foreground">FCFA</span>
                </div>
                {offer.durationMonths > 1 && (
                  <p className="mt-1 text-sm text-ct-green">
                    ≈ {formatPrice(monthly)} FCFA / mois
                  </p>
                )}
                {offer.description && (
                  <p className="mt-4 text-sm leading-relaxed text-muted-foreground line-clamp-3">
                    {offer.description.split(/\n|•/)[0]}
                  </p>
                )}

                <ul className="mt-6 flex-1 space-y-2.5">
                  {highlights.map((highlight) => (
                    <li key={highlight} className="flex items-start gap-2.5 text-sm text-foreground/90">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ct-green/10">
                        <Check className="h-3 w-3 text-ct-green" />
                      </span>
                      {highlight}
                    </li>
                  ))}
                </ul>

                <Link
                  href={buildSubscribeUrlForViewer(offer.id, viewer)}
                  className={`mt-8 block rounded-xl py-3.5 text-center text-sm font-semibold transition-colors ${
                    isRecommended
                      ? "bg-ct-green text-white hover:bg-ct-green-dark"
                      : "bg-foreground text-background hover:opacity-90"
                  }`}
                >
                  Choisir cette formule
                </Link>
              </LandingCard>
            );
          })}

          <LandingCard className="flex flex-col border-dashed bg-ct-warm/50">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-sky-500/10">
              <BookOpen className="h-5 w-5 text-sky-600" />
            </div>
            <p className="text-sm font-medium text-muted-foreground">Sans engagement</p>
            <h3 className="mt-1 font-serif text-2xl font-semibold">À l&apos;unité</h3>
            <div className="mt-5 flex items-baseline gap-1.5">
              <span className="text-4xl font-bold text-sky-600">{UNIT_EDITION_PRICE_FCFA}</span>
              <span className="text-sm text-muted-foreground">FCFA / numéro</span>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              Achetez un seul PDF pour une lecture immédiate, sans abonnement récurrent.
            </p>
            <ul className="mt-6 flex-1 space-y-2 text-sm text-foreground/90">
              {["Lecture HD immédiate", "Accès cloud sécurisé", "Idéal pour un besoin ponctuel"].map(
                (item) => (
                  <li key={item} className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-sky-600" /> {item}
                  </li>
                )
              )}
            </ul>
            <Link
              href={unitHref}
              className="mt-8 block rounded-xl border-2 border-sky-500/40 py-3.5 text-center text-sm font-semibold text-sky-700 transition-colors hover:bg-sky-500 hover:text-white"
            >
              Acheter un numéro
            </Link>
          </LandingCard>
        </div>
      </LandingContainer>
    </section>
  );
}
