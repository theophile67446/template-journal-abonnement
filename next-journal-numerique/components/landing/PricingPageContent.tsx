import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Check,
  Crown,
  Minus,
  Shield,
  Sparkles,
  Zap,
} from "lucide-react";
import type { SubscriptionOffer } from "@/lib/landing/types";
import type { LandingData } from "@/lib/landing/landing-data";
import type { LandingViewer } from "@/lib/landing/landing-session";
import {
  COMPARISON_FEATURES,
  LANDING_TRUST_ITEMS,
  offerHighlights,
  UNIT_EDITION_PRICE_FCFA,
} from "@/lib/landing/landing-content";
import {
  buildEditionPurchaseUrlForViewer,
  buildSubscribeUrlForViewer,
} from "@/lib/landing/landing-links";
import LandingFaq from "@/components/landing/LandingFaq";
import LandingCtaBand from "@/components/landing/LandingCtaBand";
import {
  LandingContainer,
  LandingEyebrow,
  LandingMesh,
  LandingPrimaryButton,
} from "@/components/landing/landing-primitives";

type PricingPageContentProps = {
  data: LandingData;
  viewer?: LandingViewer | null;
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

export default function PricingPageContent({ data, viewer }: PricingPageContentProps) {
  const { offers, featuredEdition } = data;
  const recommendedMonths = Math.max(...offers.map((o) => o.durationMonths), 0);
  const unitHref = featuredEdition
    ? buildEditionPurchaseUrlForViewer(featuredEdition.id, viewer)
    : "/connexion";

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-white/8">
        <LandingMesh variant="dark" />
        <LandingContainer className="relative z-10 py-16 lg:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <LandingEyebrow light>Tarifs officiels</LandingEyebrow>
            <h1 className="mt-5 font-serif text-4xl font-semibold leading-tight text-white sm:text-5xl lg:text-[3.25rem]">
              Choisissez la formule{" "}
              <span className="italic text-ct-gold">qui vous correspond</span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-white/70 sm:text-lg">
              Prix synchronisés avec l&apos;administration abonnement. Pas de surprise, pas de tarif
              codé en dur — uniquement les offres actives du moment.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <LandingPrimaryButton href="/inscription">Commencer maintenant</LandingPrimaryButton>
              <LandingPrimaryButton href="/connexion" variant="outline-light">
                J&apos;ai déjà un compte
              </LandingPrimaryButton>
            </div>
          </div>

          <div className="mx-auto mt-12 flex max-w-4xl flex-wrap items-center justify-center gap-6 rounded-2xl border border-white/10 bg-white/5 px-6 py-4 backdrop-blur-sm">
            {["Orange Money", "MTN MoMo", "Visa", "PayPal"].map((m) => (
              <span key={m} className="text-sm font-medium text-white/80">
                {m}
              </span>
            ))}
          </div>
        </LandingContainer>
      </section>

      {/* Pricing cards */}
      <section className="relative -mt-8 pb-8 lg:-mt-12">
        <LandingContainer>
          <div
            className={`grid gap-6 ${
              offers.length <= 2
                ? "mx-auto max-w-4xl md:grid-cols-2"
                : offers.length === 3
                  ? "lg:grid-cols-3"
                  : "md:grid-cols-2 xl:grid-cols-4"
            }`}
          >
            {offers.map((offer) => {
              const isRecommended =
                offer.durationMonths === recommendedMonths && offers.length > 1;
              const monthly =
                offer.durationMonths > 0
                  ? Math.round(offer.priceNum / offer.durationMonths)
                  : offer.priceNum;
              const highlights = offerHighlights(offer);

              return (
                <article
                  key={offer.id}
                  className={`relative flex flex-col rounded-2xl border bg-card p-7 shadow-lg transition-all duration-300 lg:p-8 ${
                    isRecommended
                      ? "z-10 scale-[1.02] border-ct-green/50 shadow-ct-green/15 ring-2 ring-ct-green/20 lg:-mt-4 lg:mb-4"
                      : "border-border/80 shadow-black/5 hover:-translate-y-1 hover:shadow-xl"
                  }`}
                >
                  {isRecommended && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-ct-green px-4 py-1 text-xs font-semibold text-white shadow-md">
                      <Sparkles className="mr-1 inline h-3.5 w-3.5" />
                      Meilleur rapport qualité-prix
                    </div>
                  )}

                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">{offer.duration}</p>
                      <h2 className="mt-1 font-serif text-2xl font-semibold text-foreground">
                        {offer.name}
                      </h2>
                    </div>
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                        isRecommended ? "bg-ct-green/15" : "bg-muted"
                      }`}
                    >
                      {isRecommended ? (
                        <Crown className="h-5 w-5 text-ct-green" />
                      ) : (
                        <Zap className="h-5 w-5 text-muted-foreground" />
                      )}
                    </div>
                  </div>

                  <div className="mt-6 border-b border-border/60 pb-6">
                    <div className="flex items-end gap-1">
                      <span className="text-5xl font-bold tracking-tight text-foreground">
                        {formatPrice(offer.priceNum)}
                      </span>
                      <span className="mb-2 text-sm font-medium text-muted-foreground">FCFA</span>
                    </div>
                    {offer.durationMonths > 1 && (
                      <p className="mt-2 text-sm font-medium text-ct-green">
                        Soit {formatPrice(monthly)} FCFA par mois
                      </p>
                    )}
                  </div>

                  {offer.description && (
                    <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
                      {offer.description.split(/\n|•/)[0]}
                    </p>
                  )}

                  <ul className="mt-6 flex-1 space-y-3">
                    {highlights.map((h) => (
                      <li key={h} className="flex items-start gap-3 text-sm text-foreground/90">
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                            isRecommended ? "bg-ct-green/15" : "bg-muted"
                          }`}
                        >
                          <Check
                            className={`h-3 w-3 ${isRecommended ? "text-ct-green" : "text-foreground/60"}`}
                          />
                        </span>
                        {h}
                      </li>
                    ))}
                  </ul>

                  <Link
                    href={buildSubscribeUrlForViewer(offer.id, viewer)}
                    className={`mt-8 flex items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold transition-all ${
                      isRecommended
                        ? "bg-ct-green text-white shadow-lg shadow-ct-green/25 hover:bg-ct-green-dark"
                        : "bg-foreground text-background hover:opacity-90"
                    }`}
                  >
                    Choisir {offer.name}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </article>
              );
            })}

            {/* Unit card */}
            <article className="flex flex-col rounded-2xl border border-dashed border-sky-300/60 bg-gradient-to-b from-sky-50/80 to-card p-7 lg:p-8">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-500/10">
                <BookOpen className="h-5 w-5 text-sky-600" />
              </div>
              <p className="mt-5 text-sm font-medium text-muted-foreground">Sans engagement</p>
              <h2 className="font-serif text-2xl font-semibold">À l&apos;unité</h2>
              <div className="mt-6 border-b border-border/40 pb-6">
                <div className="flex items-end gap-1">
                  <span className="text-5xl font-bold text-sky-600">{UNIT_EDITION_PRICE_FCFA}</span>
                  <span className="mb-2 text-sm text-muted-foreground">FCFA</span>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">Par numéro PDF</p>
              </div>
              <p className="mt-5 text-sm text-muted-foreground">
                Idéal pour une lecture ponctuelle sans souscrire à un abonnement.
              </p>
              <ul className="mt-5 flex-1 space-y-2 text-sm">
                {["1 édition PDF HD", "Accès immédiat", "Sans renouvellement"].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-sky-600" /> {item}
                  </li>
                ))}
              </ul>
              <Link
                href={unitHref}
                className="mt-8 block rounded-xl border-2 border-sky-500/40 py-3.5 text-center text-sm font-semibold text-sky-700 transition-colors hover:bg-sky-600 hover:text-white"
              >
                Acheter un numéro
              </Link>
            </article>
          </div>
        </LandingContainer>
      </section>

      {/* Trust */}
      <section className="border-y border-border/60 bg-ct-green py-4">
        <LandingContainer>
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2">
            {LANDING_TRUST_ITEMS.map((item) => (
              <span
                key={item}
                className="inline-flex items-center gap-2 text-sm font-medium text-white"
              >
                <Shield className="h-4 w-4 text-ct-gold" />
                {item}
              </span>
            ))}
          </div>
        </LandingContainer>
      </section>

      {/* Feature matrix — card grid instead of table */}
      <section className="bg-ct-warm py-20 lg:py-28">
        <LandingContainer>
          <div className="mb-12 text-center">
            <LandingEyebrow>Comparatif</LandingEyebrow>
            <h2 className="mt-4 font-serif text-3xl font-semibold text-foreground sm:text-4xl">
              Ce qui est inclus dans chaque formule
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
              Une vue claire des fonctionnalités pour choisir en toute sérénité.
            </p>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-border/80 bg-card shadow-sm">
            <div className="min-w-[720px]">
            {/* Column headers */}
            <div
              className="grid border-b border-border/80 bg-muted/30"
              style={{
                gridTemplateColumns: `minmax(200px,1.4fr) repeat(${offers.length + 1}, minmax(120px,1fr))`,
              }}
            >
              <div className="p-5 text-sm font-semibold text-muted-foreground">Fonctionnalité</div>
              {offers.map((offer) => {
                const isRec =
                  offer.durationMonths === recommendedMonths && offers.length > 1;
                return (
                  <div
                    key={offer.id}
                    className={`border-l border-border/60 p-5 text-center ${
                      isRec ? "bg-ct-green/5" : ""
                    }`}
                  >
                    <p className="font-serif text-base font-semibold text-foreground">
                      {offer.name}
                    </p>
                    <p className="mt-1 text-lg font-bold text-ct-green">
                      {formatPrice(offer.priceNum)}{" "}
                      <span className="text-xs font-normal text-muted-foreground">FCFA</span>
                    </p>
                  </div>
                );
              })}
              <div className="border-l border-border/60 p-5 text-center">
                <p className="font-serif text-base font-semibold">Unité</p>
                <p className="mt-1 text-lg font-bold text-sky-600">
                  {UNIT_EDITION_PRICE_FCFA}{" "}
                  <span className="text-xs font-normal text-muted-foreground">FCFA</span>
                </p>
              </div>
            </div>

            {/* Rows */}
            {COMPARISON_FEATURES.map((row, idx) => (
              <div
                key={row.key}
                className={`grid border-b border-border/50 last:border-0 ${
                  idx % 2 === 0 ? "bg-background" : "bg-muted/15"
                }`}
                style={{
                  gridTemplateColumns: `minmax(200px,1.4fr) repeat(${offers.length + 1}, minmax(120px,1fr))`,
                }}
              >
                <div className="flex items-center p-5 text-sm font-medium text-foreground">
                  {row.label}
                </div>
                {offers.map((offer) => {
                  const isRec =
                    offer.durationMonths === recommendedMonths && offers.length > 1;
                  const ok = featureIncluded(offer, row.key);
                  return (
                    <div
                      key={`${offer.id}-${row.key}`}
                      className={`flex items-center justify-center border-l border-border/40 p-5 ${
                        isRec ? "bg-ct-green/[0.03]" : ""
                      }`}
                    >
                      {ok ? (
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ct-green/10">
                          <Check className="h-4 w-4 text-ct-green" />
                        </span>
                      ) : (
                        <Minus className="h-4 w-4 text-border" />
                      )}
                    </div>
                  );
                })}
                <div className="flex items-center justify-center border-l border-border/40 p-5">
                  {row.key === "kiosque" ? (
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-500/10">
                      <Check className="h-4 w-4 text-sky-600" />
                    </span>
                  ) : (
                    <Minus className="h-4 w-4 text-border" />
                  )}
                </div>
              </div>
            ))}

            {/* CTA row */}
            <div
              className="grid bg-muted/25"
              style={{
                gridTemplateColumns: `minmax(200px,1.4fr) repeat(${offers.length + 1}, minmax(120px,1fr))`,
              }}
            >
              <div className="p-5" />
              {offers.map((offer) => (
                <div key={`cta-${offer.id}`} className="border-l border-border/40 p-5">
                  <Link
                    href={buildSubscribeUrlForViewer(offer.id, viewer)}
                    className="block rounded-lg bg-ct-green py-2.5 text-center text-xs font-semibold text-white transition-colors hover:bg-ct-green-dark"
                  >
                    S&apos;abonner
                  </Link>
                </div>
              ))}
              <div className="border-l border-border/40 p-5">
                <Link
                  href={unitHref}
                  className="block rounded-lg border border-sky-500/50 py-2.5 text-center text-xs font-semibold text-sky-700 transition-colors hover:bg-sky-600 hover:text-white"
                >
                  Acheter
                </Link>
              </div>
            </div>
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            Les tarifs peuvent évoluer selon la configuration admin. Rafraîchissez la page pour
            voir les offres à jour.
          </p>
        </LandingContainer>
      </section>

      <LandingFaq />
      <LandingCtaBand viewer={viewer} />
    </>
  );
}
