import Link from "next/link";
import { Check, Minus } from "lucide-react";
import type { SubscriptionOffer } from "@/lib/landing/types";
import {
  COMPARISON_FEATURES,
  offerHighlights,
  UNIT_EDITION_PRICE_FCFA,
} from "@/lib/landing/landing-content";
import type { LandingViewer } from "@/lib/landing/landing-session";
import {
  buildEditionPurchaseUrlForViewer,
  buildSubscribeUrlForViewer,
} from "@/lib/landing/landing-links";
import type { LandingEdition } from "@/lib/landing/landing-data";
import { LandingContainer, LandingSectionHeader } from "@/components/landing/landing-primitives";

type PlansComparisonProps = {
  offers: SubscriptionOffer[];
  featuredEdition: LandingEdition | null;
  viewer?: LandingViewer | null;
  showUnitCard?: boolean;
};

function formatPrice(value: number) {
  return value.toLocaleString("fr-FR");
}

function featureIncluded(
  offer: SubscriptionOffer,
  key: (typeof COMPARISON_FEATURES)[number]["key"]
): boolean {
  const highlights = offerHighlights(offer).join(" ").toLowerCase();
  switch (key) {
    case "kiosque":
    case "archives":
    case "premium":
    case "offline":
    case "notif":
    case "support":
      return true;
    case "org":
      return (
        offer.billingType === "organization" ||
        offer.billingType === "both" ||
        highlights.includes("organisation")
      );
    default:
      return offer.durationMonths >= 6;
  }
}

export default function PlansComparison({
  offers,
  featuredEdition,
  viewer,
  showUnitCard = true,
}: PlansComparisonProps) {
  const unitHref = featuredEdition
    ? buildEditionPurchaseUrlForViewer(featuredEdition.id, viewer)
    : "/connexion";
  const columns = showUnitCard ? [...offers, null] : offers;

  return (
    <section className="border-t border-border/60 bg-ct-warm py-20 lg:py-24">
      <LandingContainer>
        <LandingSectionHeader
          eyebrow="Comparatif détaillé"
          title="Toutes les options en un coup d'œil"
          description="Analysez les fonctionnalités incluses dans chaque formule avant de vous abonner."
        />

        <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  <th className="sticky left-0 z-10 bg-muted/95 px-5 py-5 text-sm font-semibold text-muted-foreground backdrop-blur-sm">
                    Fonctionnalité
                  </th>
                  {offers.map((offer) => (
                    <th key={offer.id} className="min-w-[160px] px-5 py-5 align-top">
                      <p className="font-serif text-lg font-semibold text-foreground">{offer.name}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{offer.duration}</p>
                      <p className="mt-2 text-xl font-bold text-ct-green">
                        {formatPrice(offer.priceNum)}{" "}
                        <span className="text-xs font-normal text-muted-foreground">FCFA</span>
                      </p>
                    </th>
                  ))}
                  {showUnitCard && (
                    <th className="min-w-[140px] px-5 py-5 align-top">
                      <p className="font-serif text-lg font-semibold">À l&apos;unité</p>
                      <p className="mt-1 text-xs text-muted-foreground">Sans engagement</p>
                      <p className="mt-2 text-xl font-bold text-sky-600">
                        {UNIT_EDITION_PRICE_FCFA}{" "}
                        <span className="text-xs font-normal text-muted-foreground">FCFA</span>
                      </p>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {COMPARISON_FEATURES.map((row, rowIndex) => (
                  <tr
                    key={row.key}
                    className={rowIndex % 2 === 0 ? "bg-background" : "bg-muted/20"}
                  >
                    <td className="sticky left-0 z-10 border-r border-border/50 bg-inherit px-5 py-4 text-sm font-medium text-foreground">
                      {row.label}
                    </td>
                    {offers.map((offer) => (
                      <td key={`${offer.id}-${row.key}`} className="px-5 py-4 text-center">
                        {featureIncluded(offer, row.key) ? (
                          <Check className="mx-auto h-5 w-5 text-ct-green" />
                        ) : (
                          <Minus className="mx-auto h-5 w-5 text-border" />
                        )}
                      </td>
                    ))}
                    {showUnitCard && (
                      <td className="px-5 py-4 text-center">
                        {row.key === "kiosque" ? (
                          <Check className="mx-auto h-5 w-5 text-sky-600" />
                        ) : (
                          <Minus className="mx-auto h-5 w-5 text-border" />
                        )}
                      </td>
                    )}
                  </tr>
                ))}
                <tr className="border-t border-border bg-muted/30">
                  <td className="px-5 py-5" />
                  {columns.map((offer) =>
                    offer ? (
                      <td key={offer.id} className="px-5 py-5">
                        <Link
                          href={buildSubscribeUrlForViewer(offer.id, viewer)}
                          className="block rounded-xl bg-foreground py-2.5 text-center text-xs font-semibold text-background transition-opacity hover:opacity-90"
                        >
                          Choisir
                        </Link>
                      </td>
                    ) : (
                      <td key="unit" className="px-5 py-5">
                        <Link
                          href={unitHref}
                          className="block rounded-xl border border-sky-500/50 py-2.5 text-center text-xs font-semibold text-sky-700 transition-colors hover:bg-sky-500 hover:text-white"
                        >
                          Acheter
                        </Link>
                      </td>
                    )
                  )}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </LandingContainer>
    </section>
  );
}
