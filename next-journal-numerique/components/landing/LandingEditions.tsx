import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import type { LandingEdition } from "@/lib/landing/landing-data";
import { buildEditionPurchaseUrlForViewer } from "@/lib/landing/landing-links";
import type { LandingViewer } from "@/lib/landing/landing-session";
import { LandingContainer, LandingSectionHeader } from "@/components/landing/landing-primitives";

type LandingEditionsProps = {
  editions: LandingEdition[];
  viewer?: LandingViewer | null;
};

export default function LandingEditions({ editions, viewer }: LandingEditionsProps) {
  if (editions.length === 0) return null;

  return (
    <section id="editions" className="scroll-mt-24 border-t border-border/60 bg-ct-warm py-20 lg:py-24">
      <LandingContainer>
        <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <LandingSectionHeader
            align="left"
            eyebrow="Kiosque numérique"
            title="Les dernières éditions"
            description="Parcourez les numéros récents et accédez à la lecture haute définition."
          />
          <Link
            href="/kiosque"
            className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-ct-green hover:underline"
          >
            Voir tout le catalogue <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 lg:gap-6">
          {editions.map((edition) => (
            <article
              key={edition.id}
              className="group overflow-hidden rounded-2xl border border-border/70 bg-card shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg"
            >
              <div className="relative overflow-hidden">
                <img
                  src={edition.cover}
                  alt={edition.title}
                  className="aspect-[3/4] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
              </div>
              <div className="p-4">
                <p className="text-xs font-semibold text-ct-green">{edition.typeLabel}</p>
                <h3 className="mt-1 line-clamp-2 text-sm font-semibold leading-snug text-foreground">
                  {edition.title}
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  {edition.date} · {edition.pages} pages
                </p>
                <Link
                  href={buildEditionPurchaseUrlForViewer(edition.id, viewer)}
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-foreground/80 transition-colors group-hover:text-ct-green"
                >
                  <BookOpen className="h-3.5 w-3.5" /> Acheter
                </Link>
              </div>
            </article>
          ))}
        </div>
      </LandingContainer>
    </section>
  );
}
