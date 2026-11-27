import Link from "next/link";
import {
  Archive,
  Bell,
  Building2,
  Crown,
  Newspaper,
  Search,
  ShieldCheck,
  Smartphone,
  ArrowRight,
} from "lucide-react";
import { PLATFORM_FEATURES } from "@/lib/landing/landing-content";
import { LandingContainer, LandingSectionHeader } from "@/components/landing/landing-primitives";

const ICON_MAP = {
  newspaper: Newspaper,
  archive: Archive,
  crown: Crown,
  smartphone: Smartphone,
  bell: Bell,
  building: Building2,
  shield: ShieldCheck,
  search: Search,
} as const;

export default function LandingFeaturesContent() {
  const [featured, ...rest] = PLATFORM_FEATURES;

  return (
    <>
      <section className="py-20 lg:py-24">
        <LandingContainer>
          <LandingSectionHeader
            eyebrow="Plateforme"
            title="Chaque fonctionnalité au service de votre veille"
            description="Une suite complète pour lire, archiver, rechercher et rester informé — sur tous vos écrans."
          />

          <div className="grid gap-5 lg:grid-cols-12">
            {featured && (
              <article className="relative overflow-hidden rounded-2xl border border-ct-green/25 bg-gradient-to-br from-ct-green/8 to-card p-8 lg:col-span-5 lg:row-span-2">
                <span className="rounded-full bg-ct-green/15 px-3 py-1 text-xs font-semibold text-ct-green">
                  {featured.tag}
                </span>
                <div className="mt-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-ct-green/15">
                  <Newspaper className="h-7 w-7 text-ct-green" />
                </div>
                <h2 className="mt-6 font-serif text-3xl font-semibold text-foreground">
                  {featured.title}
                </h2>
                <p className="mt-4 text-base leading-relaxed text-muted-foreground">
                  {featured.description}
                </p>
              </article>
            )}

            <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7">
              {rest.slice(0, 4).map((feature) => {
                const Icon = ICON_MAP[feature.icon as keyof typeof ICON_MAP] ?? Newspaper;
                return (
                  <article
                    key={feature.title}
                    className="rounded-2xl border border-border/70 bg-card p-6 shadow-sm transition-all hover:shadow-md"
                  >
                    <span className="text-xs font-semibold text-ct-green">{feature.tag}</span>
                    <div className="mt-4 flex h-11 w-11 items-center justify-center rounded-xl bg-muted">
                      <Icon className="h-5 w-5 text-foreground/70" />
                    </div>
                    <h3 className="mt-4 text-lg font-semibold text-foreground">{feature.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {feature.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {rest.slice(4).map((feature) => {
              const Icon = ICON_MAP[feature.icon as keyof typeof ICON_MAP] ?? Newspaper;
              return (
                <article
                  key={feature.title}
                  className="flex gap-4 rounded-2xl border border-border/70 bg-card p-5 shadow-sm"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted">
                    <Icon className="h-5 w-5 text-foreground/70" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">{feature.title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{feature.description}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </LandingContainer>
      </section>

      <section id="edition-web" className="border-t border-border/60 bg-ct-warm py-20 lg:py-24">
        <LandingContainer>
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <LandingSectionHeader
                align="left"
                eyebrow="Édition numérique web"
                title="Cameroon Tribune en ligne, lié à votre abonnement"
                description="Favoris, historique et articles premium accessibles depuis le site CT avec votre compte abonné."
              />
              <Link
                href="/pricing"
                className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-ct-green hover:underline"
              >
                Voir les formules <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="rounded-2xl border border-border/70 bg-card p-8 shadow-sm">
              <ul className="space-y-4">
                {[
                  "Single Sign-On entre CT et l'espace abonné",
                  "Favoris synchronisés sur tous les appareils",
                  "Historique de lecture et préférences",
                  "Paywall intelligent pour les contenus premium",
                  "Notifications de nouvelles parutions",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-foreground/90">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-ct-green" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </LandingContainer>
      </section>
    </>
  );
}
