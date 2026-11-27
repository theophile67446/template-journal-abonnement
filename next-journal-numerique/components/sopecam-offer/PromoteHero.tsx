"use client";

import {
  SOPECAM_DOCUMENT_SUBTITLE,
  SOPECAM_PAGE_TITLE,
} from "@/lib/sopecam-offer/content";

const LOGO_URL =
  "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/logo-cameroon-tribune_21698d13.png";

const HERO_ACCENT =
  "Choisissez votre offre et envoyez votre demande — notre équipe vous accompagne.";

function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

export default function PromoteHero() {
  return (
    <header className="border-b border-gray-200/80 bg-white shadow-sm">
      <div className="mx-auto max-w-[900px] px-4 py-10 sm:px-6 sm:py-14">
        <div className="flex flex-col items-center text-center">
          {/* Logo — dimensions fixes pour éviter CLS */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={LOGO_URL}
            alt="Cameroon Tribune"
            width={220}
            height={60}
            className="h-auto w-[160px] object-contain sm:w-[220px]"
            fetchPriority="high"
          />

          <h1 className="mt-7 text-2xl font-bold tracking-tight text-[#1D2939] sm:text-3xl md:text-4xl">
            {SOPECAM_PAGE_TITLE}
          </h1>

          <p className="mt-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#667085] sm:text-sm">
            {SOPECAM_DOCUMENT_SUBTITLE}
          </p>

          {/* Séparateur */}
          <div className="mt-5 h-px w-16 bg-[#066833]/30" aria-hidden="true" />

          <p className="mt-5 max-w-lg text-sm leading-relaxed text-[#475467] sm:text-base">
            {HERO_ACCENT}
          </p>

          {/* CTAs — above the fold mobile */}
          <div className="mt-7 flex w-full max-w-sm flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => scrollToSection("tarifaire-abonnement")}
              className="inline-flex min-h-[48px] items-center justify-center rounded-lg bg-[#066833] px-7 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:bg-[#0A8A43] hover:shadow-md active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#066833]"
            >
              Voir les offres d&apos;abonnement
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("grille-pub-meta")}
              className="inline-flex min-h-[48px] items-center justify-center rounded-lg border border-gray-300 bg-white px-5 py-3 text-sm font-medium text-[#475467] transition-all duration-150 hover:border-[#066833]/50 hover:text-[#066833] active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#066833]"
            >
              Voir la grille publicitaire
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
