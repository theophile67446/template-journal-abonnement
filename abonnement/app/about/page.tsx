import Link from "next/link";
import { ArrowRight, Building2, Globe, Newspaper, Users } from "lucide-react";
import LandingShell from "@/components/landing/LandingShell";
import { getLandingViewer } from "@/lib/landing-session";
import { buildLandingMetadata, buildWebPageJsonLd } from "@/lib/landing-seo";
import { LANDING_STATS, LANDING_VALUE_PROPS } from "@/lib/landing-content";
import {
  LandingContainer,
  LandingEyebrow,
  LandingMesh,
  LandingPrimaryButton,
  LandingSectionHeader,
} from "@/components/landing/landing-primitives";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";

const PAGE_DESCRIPTION =
  "Découvrez Cameroon Tribune Abonnement : la plateforme officielle de lecture numérique du quotidien national, ses missions et son engagement envers les lecteurs.";

export const metadata = buildLandingMetadata({
  title: "À propos — Cameroon Tribune Abonnement",
  description: PAGE_DESCRIPTION,
  path: "/about",
  keywords: [
    "à propos Cameroon Tribune",
    "presse nationale Cameroun",
    "abonnement journal officiel",
  ],
});

const PILLARS = [
  {
    icon: Newspaper,
    title: "Excellence éditoriale",
    text: "Le Cameroon Tribune est le quotidien de référence de la presse nationale camerounaise, au service de l'information vérifiée depuis des décennies.",
  },
  {
    icon: Globe,
    title: "Transition numérique",
    text: "Notre plateforme d'abonnement prolonge cette mission : kiosque PDF, archives et contenus premium accessibles partout, sur tous vos appareils.",
  },
  {
    icon: Users,
    title: "Communauté de lecteurs",
    text: "Particuliers, chercheurs, institutions : des milliers d'abonnés s'appuient sur nos éditions pour leur veille et leurs décisions.",
  },
  {
    icon: Building2,
    title: "Offres institutionnelles",
    text: "Formules multi-sièges et facturation centralisée pour les organisations qui équipent leurs équipes en information de qualité.",
  },
] as const;

export default async function AboutPage() {
  const session = await getSession();
  if (session?.mustChangePassword) redirect("/changer-mot-de-passe");

  const viewer = await getLandingViewer();
  const pageJsonLd = buildWebPageJsonLd(
    "À propos — Cameroon Tribune Abonnement",
    PAGE_DESCRIPTION,
    "/about"
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(pageJsonLd) }}
      />
      <LandingShell viewer={viewer}>
        <section className="relative overflow-hidden border-b border-white/8">
          <LandingMesh variant="dark" />
          <LandingContainer className="relative z-10 py-16 lg:py-24">
            <div className="max-w-3xl">
              <LandingEyebrow light>Notre mission</LandingEyebrow>
              <h1 className="mt-5 font-serif text-4xl font-semibold leading-tight text-white sm:text-5xl">
                L&apos;information nationale,{" "}
                <span className="italic text-ct-gold">accessible à tous</span>
              </h1>
              <p className="mt-6 text-lg leading-relaxed text-white/70">
                Cameroon Tribune Abonnement est la plateforme officielle qui donne accès au kiosque
                numérique, aux archives et aux contenus premium du quotidien. Nous connectons
                l&apos;héritage éditorial du journal à une expérience de lecture moderne et
                sécurisée.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <LandingPrimaryButton href="/pricing">Voir les tarifs</LandingPrimaryButton>
                <LandingPrimaryButton href="/welcome" variant="outline-light">
                  Découvrir la plateforme
                </LandingPrimaryButton>
              </div>
            </div>
          </LandingContainer>
        </section>

        <section className="border-b border-border/60 bg-ct-warm py-12">
          <LandingContainer>
            <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
              {LANDING_STATS.map((stat) => (
                <div key={stat.label} className="text-center">
                  <p className="font-serif text-3xl font-semibold text-ct-green">{stat.value}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{stat.label}</p>
                </div>
              ))}
            </div>
          </LandingContainer>
        </section>

        <section className="py-20 lg:py-24">
          <LandingContainer>
            <LandingSectionHeader
              eyebrow="Qui sommes-nous"
              title="Une plateforme au service de la presse camerounaise"
              description="Nous rapprochons les lecteurs du journal grâce à une offre numérique complète, transparente et pilotée par l'administration abonnement."
            />
            <div className="grid gap-6 sm:grid-cols-2">
              {PILLARS.map((item) => {
                const Icon = item.icon;
                return (
                  <article
                    key={item.title}
                    className="rounded-2xl border border-border/70 bg-card p-8 shadow-sm transition-shadow hover:shadow-md"
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-ct-green/10">
                      <Icon className="h-6 w-6 text-ct-green" />
                    </div>
                    <h2 className="mt-5 text-xl font-semibold text-foreground">{item.title}</h2>
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                      {item.text}
                    </p>
                  </article>
                );
              })}
            </div>
          </LandingContainer>
        </section>

        <section className="border-t border-border/60 bg-ct-warm py-20">
          <LandingContainer>
            <LandingSectionHeader
              eyebrow="Nos engagements"
              title="Ce qui nous distingue"
            />
            <div className="grid gap-6 lg:grid-cols-3">
              {LANDING_VALUE_PROPS.map((v) => (
                <div
                  key={v.title}
                  className="rounded-2xl border border-border/70 bg-card p-7"
                  style={{ borderTopColor: v.color, borderTopWidth: 3 }}
                >
                  <h3 className="font-serif text-xl font-semibold">{v.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{v.text}</p>
                </div>
              ))}
            </div>
            <div className="mt-12 text-center">
              <Link
                href="/fonctionnalites"
                className="inline-flex items-center gap-2 text-sm font-semibold text-ct-green hover:underline"
              >
                Explorer toutes les fonctionnalités <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </LandingContainer>
        </section>
      </LandingShell>
    </>
  );
}
