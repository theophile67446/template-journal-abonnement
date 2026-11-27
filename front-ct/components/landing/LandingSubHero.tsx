import {
  LandingContainer,
  LandingEyebrow,
  LandingMesh,
  LandingPrimaryButton,
} from "@/components/landing/landing-primitives";

type LandingSubHeroProps = {
  eyebrow: string;
  title: string;
  description: string;
  primaryCta?: { label: string; href: string };
  secondaryCta?: { label: string; href: string };
  accent?: "green" | "gold" | "blue";
};

export default function LandingSubHero({
  eyebrow,
  title,
  description,
  primaryCta,
  secondaryCta,
}: LandingSubHeroProps) {
  return (
    <section className="relative overflow-hidden border-b border-white/8">
      <LandingMesh variant="dark" />
      <LandingContainer className="relative z-10 py-16 sm:py-20">
        <div className="max-w-3xl">
          <LandingEyebrow light>{eyebrow}</LandingEyebrow>
          <h1 className="mt-5 font-serif text-4xl font-semibold leading-tight tracking-tight text-white sm:text-5xl">
            {title}
          </h1>
          <p className="mt-5 text-base leading-relaxed text-white/70 sm:text-lg">{description}</p>
          {(primaryCta || secondaryCta) && (
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              {primaryCta && (
                <LandingPrimaryButton href={primaryCta.href}>
                  {primaryCta.label}
                </LandingPrimaryButton>
              )}
              {secondaryCta && (
                <LandingPrimaryButton href={secondaryCta.href} variant="outline-light">
                  {secondaryCta.label}
                </LandingPrimaryButton>
              )}
            </div>
          )}
        </div>
      </LandingContainer>
    </section>
  );
}
