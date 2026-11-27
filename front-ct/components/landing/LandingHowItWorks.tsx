import { LANDING_HOW_IT_WORKS } from "@/lib/landing/landing-content";
import { LandingContainer, LandingSectionHeader } from "@/components/landing/landing-primitives";

export default function LandingHowItWorks() {
  return (
    <section className="border-y border-border/60 bg-ct-warm py-20 lg:py-24">
      <LandingContainer>
        <LandingSectionHeader
          eyebrow="Parcours abonné"
          title="Comment ça marche"
          description="Quatre étapes simples pour accéder à l'intégralité de la presse numérique Cameroon Tribune."
        />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {LANDING_HOW_IT_WORKS.map((item, index) => (
            <div
              key={item.step}
              className="group relative rounded-2xl border border-border/70 bg-card p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
            >
              <span className="font-serif text-4xl font-semibold text-ct-green/25">{item.step}</span>
              <h3 className="mt-3 text-lg font-semibold text-foreground">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.text}</p>
              {index < LANDING_HOW_IT_WORKS.length - 1 && (
                <div className="absolute -right-2.5 top-1/2 hidden h-px w-5 bg-border lg:block" />
              )}
            </div>
          ))}
        </div>
      </LandingContainer>
    </section>
  );
}
