import Link from "next/link";
import { BookOpen, Newspaper, Shield, Sparkles } from "lucide-react";
import type { LandingEdition } from "@/lib/landing/landing-data";
import { LANDING_STATS, UNIT_EDITION_PRICE_FCFA } from "@/lib/landing/landing-content";
import { buildEditionPurchaseUrlForViewer, buildLandingLoginUrl, LANDING_FORFAITS_HREF } from "@/lib/landing/landing-links";
import type { LandingViewer } from "@/lib/landing/landing-session";
import {
  LandingContainer,
  LandingEyebrow,
  LandingMesh,
  LandingPrimaryButton,
} from "@/components/landing/landing-primitives";

type LandingHeroProps = {
  featuredEdition: LandingEdition | null;
  viewer?: LandingViewer | null;
};

export default function LandingHero({ featuredEdition, viewer }: LandingHeroProps) {
  const unitHref = featuredEdition
    ? buildEditionPurchaseUrlForViewer(featuredEdition.id, viewer)
    : buildLandingLoginUrl();

  return (
    <section className="relative overflow-hidden">
      <LandingMesh variant="dark" />
      <LandingContainer className="relative z-10 py-16 sm:py-20 lg:py-28">
        <div className="grid items-center gap-14 lg:grid-cols-2 lg:gap-16">
          <div>
            <LandingEyebrow light>Plateforme officielle d&apos;abonnement</LandingEyebrow>

            <h1 className="mt-6 font-serif text-4xl font-semibold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
              L&apos;information nationale,{" "}
              <span className="italic text-ct-gold">là où vous êtes</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">
              Kiosque PDF, archives historiques et contenus premium — une expérience de lecture
              pensée pour les particuliers, les professionnels et les institutions.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <LandingPrimaryButton href={LANDING_FORFAITS_HREF}>Comparer les forfaits</LandingPrimaryButton>
              <LandingPrimaryButton href={unitHref} variant="secondary">
                Édition du jour — {UNIT_EDITION_PRICE_FCFA} FCFA
              </LandingPrimaryButton>
            </div>

            <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {LANDING_STATS.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-white/10 bg-white/5 px-3 py-3 backdrop-blur-sm"
                >
                  <p className="text-lg font-bold text-white sm:text-xl">{stat.value}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-white/55">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-ct-green/30 to-ct-gold/20 blur-2xl" />
            <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-white/5 p-3 shadow-2xl backdrop-blur-md">
              {featuredEdition ? (
                <>
                  <img
                    src={featuredEdition.cover}
                    alt={featuredEdition.title}
                    className="aspect-[3/4] w-full rounded-xl object-cover"
                  />
                  <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-[#0b1120]/80 px-4 py-3">
                    <div>
                      <p className="text-xs font-semibold text-ct-gold">{featuredEdition.typeLabel}</p>
                      <p className="text-sm font-medium text-white">{featuredEdition.title}</p>
                    </div>
                    <span className="rounded-lg bg-ct-green/20 px-2.5 py-1 text-xs font-semibold text-ct-green">
                      En kiosque
                    </span>
                  </div>
                </>
              ) : (
                <div className="flex aspect-[3/4] flex-col items-center justify-center gap-3 rounded-xl bg-white/5 text-white/50">
                  <Newspaper className="h-12 w-12" />
                  <p className="text-sm">Éditions disponibles après connexion</p>
                </div>
              )}
            </div>

            <div className="absolute -bottom-6 -left-4 hidden rounded-2xl border border-white/10 bg-[#0b1120]/95 p-4 shadow-xl backdrop-blur-md sm:block">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ct-green/20">
                  <Shield className="h-5 w-5 text-ct-green" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">Lecture sécurisée</p>
                  <p className="text-xs text-white/55">Watermark &amp; session protégée</p>
                </div>
              </div>
            </div>

            <div className="absolute -right-2 top-8 hidden rounded-2xl border border-white/10 bg-[#0b1120]/95 p-4 shadow-xl backdrop-blur-md lg:block">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ct-gold/20">
                  <Sparkles className="h-5 w-5 text-ct-gold" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">Premium web</p>
                  <p className="text-xs text-white/55">Articles exclusifs CT</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-wrap items-center justify-center gap-6 border-t border-white/10 pt-8 text-sm text-white/50">
          <span className="inline-flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-ct-green" /> Kiosque PDF HD
          </span>
          <span className="inline-flex items-center gap-2">
            <Newspaper className="h-4 w-4 text-ct-gold" /> Archives depuis 1974
          </span>
          <span className="inline-flex items-center gap-2">
            <Shield className="h-4 w-4 text-white/70" /> Paiement certifié
          </span>
        </div>
      </LandingContainer>
    </section>
  );
}
