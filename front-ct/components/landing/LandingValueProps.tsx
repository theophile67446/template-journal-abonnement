import { Archive, ShieldCheck, Smartphone } from "lucide-react";
import { LANDING_VALUE_PROPS } from "@/lib/landing/landing-content";
import { LandingContainer, LandingSectionHeader } from "@/components/landing/landing-primitives";

const ICONS = [ShieldCheck, Archive, Smartphone] as const;

export default function LandingValueProps() {
  return (
    <section className="py-20 lg:py-24">
      <LandingContainer>
        <LandingSectionHeader
          eyebrow="Pourquoi nous choisir"
          title="Une expérience à la hauteur de l'exigence éditoriale"
          description="Le Cameroon Tribune accompagne décideurs, chercheurs et citoyens avec une offre numérique complète et fiable."
        />

        <div className="grid gap-6 lg:grid-cols-3">
          {LANDING_VALUE_PROPS.map((feature, idx) => {
            const Icon = ICONS[idx] ?? ShieldCheck;
            return (
              <article
                key={feature.title}
                className="rounded-2xl border border-border/70 bg-card p-8 shadow-sm transition-all hover:-translate-y-1 hover:shadow-md"
              >
                <div
                  className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl"
                  style={{ backgroundColor: `${feature.color}18` }}
                >
                  <Icon className="h-7 w-7" style={{ color: feature.color }} />
                </div>
                <h3 className="font-serif text-2xl font-semibold text-foreground">{feature.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{feature.text}</p>
              </article>
            );
          })}
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-6 rounded-2xl border border-border/70 bg-ct-warm p-8 lg:flex-row">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-card shadow-sm">
              <ShieldCheck className="h-7 w-7 text-ct-green" />
            </div>
            <div>
              <p className="text-lg font-semibold text-foreground">Transactions sécurisées</p>
              <p className="text-sm text-muted-foreground">
                SSL, validation SMS et reçus disponibles dans votre espace.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {["Orange Money", "MTN MoMo", "Visa", "PayPal"].map((label) => (
              <span
                key={label}
                className="rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground"
              >
                {label}
              </span>
            ))}
          </div>
        </div>
      </LandingContainer>
    </section>
  );
}
