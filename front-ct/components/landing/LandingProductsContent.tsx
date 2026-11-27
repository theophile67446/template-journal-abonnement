import Link from "next/link";
import { ArrowRight, BookOpen, Layers, Sparkles } from "lucide-react";
import type { LandingData } from "@/lib/landing/landing-data";
import type { LandingViewer } from "@/lib/landing/landing-session";
import { PRODUCT_LINES, UNIT_EDITION_PRICE_FCFA } from "@/lib/landing/landing-content";
import { buildEditionPurchaseUrlForViewer } from "@/lib/landing/landing-links";
import LandingPlans from "@/components/landing/LandingPlans";
import { LandingContainer, LandingSectionHeader } from "@/components/landing/landing-primitives";

const PRODUCT_ICONS = [Layers, BookOpen, Sparkles] as const;

type LandingProductsContentProps = {
  data: LandingData;
  viewer?: LandingViewer | null;
};

export default function LandingProductsContent({
  data,
  viewer,
}: LandingProductsContentProps) {
  return (
    <>
      <section className="py-20 lg:py-24">
        <LandingContainer>
          <LandingSectionHeader
            eyebrow="Catalogue"
            title="Trois façons de lire Cameroon Tribune"
            description="Abonnement continu, achat à l'unité ou lecture web premium — choisissez le format adapté à votre usage."
          />
          <div className="grid gap-6 lg:grid-cols-3">
            {PRODUCT_LINES.map((product, index) => {
              const Icon = PRODUCT_ICONS[index] ?? Layers;
              return (
                <article
                  key={product.title}
                  className="group relative overflow-hidden rounded-2xl border border-border/70 bg-card p-8 shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg"
                >
                  <div
                    className="absolute right-0 top-0 h-32 w-32 rounded-bl-[4rem] opacity-10"
                    style={{ backgroundColor: product.accent }}
                  />
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-xl"
                    style={{ backgroundColor: `${product.accent}18` }}
                  >
                    <Icon className="h-6 w-6" style={{ color: product.accent }} />
                  </div>
                  <h2 className="mt-6 font-serif text-2xl font-semibold text-foreground">
                    {product.title}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    {product.description}
                  </p>
                  <Link
                    href={product.href}
                    className="mt-6 inline-flex items-center gap-2 text-sm font-semibold transition-opacity hover:opacity-80"
                    style={{ color: product.accent }}
                  >
                    {product.cta} <ArrowRight className="h-4 w-4" />
                  </Link>
                </article>
              );
            })}
          </div>
        </LandingContainer>
      </section>

      <LandingPlans
        offers={data.offers}
        featuredEdition={data.featuredEdition}
        viewer={viewer}
        compact
      />

      <section id="editions" className="border-t border-border/60 bg-ct-warm py-20 lg:py-24">
        <LandingContainer>
          <LandingSectionHeader
            eyebrow="Éditions PDF"
            title="Catalogue des numéros récents"
            description={`Chaque édition est disponible à ${UNIT_EDITION_PRICE_FCFA} FCFA à l'unité. L'abonnement reste l'option la plus avantageuse pour une lecture régulière.`}
          />

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 lg:gap-6">
            {data.editions.map((edition) => (
              <article
                key={edition.id}
                className="group overflow-hidden rounded-2xl border border-border/70 bg-card shadow-sm transition-all hover:-translate-y-1 hover:shadow-md"
              >
                <div className="overflow-hidden">
                  <img
                    src={edition.cover}
                    alt={edition.title}
                    className="aspect-[3/4] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-4">
                  <p className="text-xs font-semibold text-ct-green">{edition.typeLabel}</p>
                  <h3 className="mt-1 line-clamp-2 text-sm font-semibold text-foreground">
                    {edition.title}
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {edition.date} · {edition.pages} p.
                  </p>
                  <Link
                    href={buildEditionPurchaseUrlForViewer(edition.id, viewer)}
                    className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-foreground/80 hover:text-ct-green"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    {UNIT_EDITION_PRICE_FCFA} FCFA
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </LandingContainer>
      </section>
    </>
  );
}
