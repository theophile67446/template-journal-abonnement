import { Link, useLocation } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { ScrollReveal } from "@/components/ScrollReveal";
import NotFound from "./NotFound";
import {
  institutionalPages,
  type InstitutionalCard,
  type InstitutionalSection,
} from "@/lib/institutionalPages";

function getColumnsClass(columns: 2 | 3 | undefined) {
  if (columns === 3) {
    return "grid-cols-1 md:grid-cols-2 lg:grid-cols-3";
  }

  return "grid-cols-1 md:grid-cols-2";
}

function CardBlock({ card }: { card: InstitutionalCard }) {
  const Icon = card.icon;
  const content = (
    <div
      id={card.id}
      className="h-full rounded-xl border border-gray-200 bg-white p-6 transition-all hover:border-[#0A8A43]/30 hover:shadow-md"
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#F0FFF4]">
        <Icon className="h-6 w-6 text-[#0A8A43]" />
      </div>
      <h3 className="mb-2 text-lg font-bold text-[#1D2939]">{card.title}</h3>
      <p className="text-sm leading-relaxed text-[#667085]">{card.description}</p>
      {card.meta && (
        <p className="mt-4 text-[11px] font-bold uppercase tracking-wider text-[#0A8A43]">
          {card.meta}
        </p>
      )}
    </div>
  );

  if (!card.href) {
    return content;
  }

  return (
    <Link href={card.href} className="block h-full">
      {content}
    </Link>
  );
}

function SectionRenderer({ section }: { section: InstitutionalSection }) {
  if (section.type === "overview") {
    return (
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h2 className="mb-5 text-3xl font-bold text-[#1D2939]">{section.title}</h2>
          <div className="space-y-5">
            {section.paragraphs.map((paragraph) => (
              <p
                key={paragraph}
                className="text-base leading-relaxed text-[#475467] font-['Merriweather',serif]"
              >
                {paragraph}
              </p>
            ))}
          </div>
        </div>

        {section.highlights && section.highlights.length > 0 && (
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[#0A8A43]/15 bg-gradient-to-br from-[#F0FFF4] to-white p-6">
              <div className="space-y-4">
                {section.highlights.map((highlight) => (
                  <div
                    key={`${highlight.label}-${highlight.value}`}
                    className="rounded-xl border border-white bg-white/80 p-4"
                  >
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#0A8A43]">
                      {highlight.label}
                    </p>
                    <p className="mt-1 text-lg font-bold text-[#1D2939]">{highlight.value}</p>
                    <p className="mt-2 text-sm leading-relaxed text-[#667085]">
                      {highlight.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>
    );
  }

  if (section.type === "cards") {
    return (
      <section>
        <div className="mb-8 max-w-3xl">
          <h2 className="mb-3 text-3xl font-bold text-[#1D2939]">{section.title}</h2>
          {section.description && (
            <p className="text-base leading-relaxed text-[#667085]">{section.description}</p>
          )}
        </div>
        <div className={`grid gap-6 ${getColumnsClass(section.columns)}`}>
          {section.cards.map((card) => (
            <CardBlock key={`${card.title}-${card.meta || "card"}`} card={card} />
          ))}
        </div>
      </section>
    );
  }

  if (section.type === "list") {
    return (
      <section>
        <div className="mb-6 max-w-3xl">
          <h2 className="mb-3 text-3xl font-bold text-[#1D2939]">{section.title}</h2>
          {section.description && (
            <p className="text-base leading-relaxed text-[#667085]">{section.description}</p>
          )}
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-6 lg:p-8">
          <div className="space-y-4">
            {section.items.map((item) => (
              <div
                key={item}
                className="flex items-start gap-3 border-b border-gray-100 pb-4 last:border-b-0 last:pb-0"
              >
                <span className="mt-1 h-2.5 w-2.5 rounded-full bg-[#0A8A43]" />
                <p className="text-sm leading-relaxed text-[#475467]">{item}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section>
      <div className="mb-8 max-w-3xl">
        <h2 className="mb-3 text-3xl font-bold text-[#1D2939]">{section.title}</h2>
        {section.description && (
          <p className="text-base leading-relaxed text-[#667085]">{section.description}</p>
        )}
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {section.links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="rounded-xl border border-gray-200 bg-white p-5 transition-all hover:border-[#0A8A43]/30 hover:shadow-md"
          >
            <h3 className="text-lg font-bold text-[#1D2939]">{link.label}</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#667085]">{link.description}</p>
            <p className="mt-4 text-[11px] font-bold uppercase tracking-wider text-[#0A8A43]">
              Ouvrir la page
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}

export default function InstitutionalInfo() {
  const [location] = useLocation();
  const page = institutionalPages[location];

  if (!page) {
    return <NotFound />;
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Header />

      <main className="flex-1">
        <section className="bg-gradient-to-r from-[#0A8A43] to-[#066833]">
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-14 sm:py-20">
            <ScrollReveal variant="fadeUp">
              <nav className="mb-6 flex items-center gap-2 text-xs text-green-100">
                <Link href="/" className="hover:text-white transition-colors">
                  Accueil
                </Link>
                <span>/</span>
                <span className="font-medium text-white">{page.title}</span>
              </nav>
              <div className="max-w-4xl">
                <p className="mb-3 text-sm font-bold uppercase tracking-[0.2em] text-[#E8C21A]">
                  {page.eyebrow}
                </p>
                <h1 className="mb-5 text-4xl sm:text-5xl font-bold text-white">{page.title}</h1>
                <p className="text-lg leading-relaxed text-green-100">{page.intro}</p>
              </div>
            </ScrollReveal>
          </div>
        </section>

        <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-14">
          {page.stats && page.stats.length > 0 && (
            <ScrollReveal variant="fadeUp">
              <div className="mb-16 grid grid-cols-1 gap-5 sm:grid-cols-3">
                {page.stats.map((stat) => (
                  <div
                    key={`${stat.value}-${stat.label}`}
                    className="rounded-xl border border-gray-200 bg-[#F8F8F5] p-6 text-center"
                  >
                    <p className="text-2xl font-bold text-[#0A8A43]">{stat.value}</p>
                    <p className="mt-2 text-sm text-[#667085]">{stat.label}</p>
                  </div>
                ))}
              </div>
            </ScrollReveal>
          )}

          <div className="space-y-16">
            {page.sections.map((section, index) => (
              <ScrollReveal key={`${section.type}-${index}`} variant="fadeUp">
                <SectionRenderer section={section} />
              </ScrollReveal>
            ))}
          </div>

          {page.cta && (
            <ScrollReveal variant="fadeUp">
              <section className="mt-16 rounded-2xl border border-[#0A8A43]/20 bg-gradient-to-r from-[#F0FFF4] to-white p-8 lg:p-10">
                <h2 className="mb-3 text-3xl font-bold text-[#1D2939]">{page.cta.title}</h2>
                <p className="mb-6 max-w-3xl text-base leading-relaxed text-[#667085]">
                  {page.cta.text}
                </p>
                <div className="flex flex-col gap-4 sm:flex-row">
                  <Link
                    href={page.cta.primary.href}
                    className="inline-flex items-center justify-center rounded-lg bg-[#0A8A43] px-8 py-3.5 text-sm font-bold text-white transition-colors hover:bg-[#066833]"
                  >
                    {page.cta.primary.label}
                  </Link>
                  {page.cta.secondary && (
                    <Link
                      href={page.cta.secondary.href}
                      className="inline-flex items-center justify-center rounded-lg border-2 border-[#0A8A43] px-8 py-3.5 text-sm font-bold text-[#0A8A43] transition-colors hover:bg-[#F0FFF4]"
                    >
                      {page.cta.secondary.label}
                    </Link>
                  )}
                </div>
              </section>
            </ScrollReveal>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
