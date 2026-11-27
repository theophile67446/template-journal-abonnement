import { ArrowUpRight, Lock, Sparkles } from "lucide-react";
import type { CtArticleMeta } from "@/lib/ct-articles";
import { getCtArticleUrl } from "@/lib/ct-links";
import { LandingContainer, LandingSectionHeader } from "@/components/landing/landing-primitives";

type LandingPremiumArticlesProps = {
  articles: CtArticleMeta[];
};

export default function LandingPremiumArticles({ articles }: LandingPremiumArticlesProps) {
  if (articles.length === 0) return null;

  return (
    <section className="border-t border-border/60 py-20 lg:py-24">
      <LandingContainer>
        <LandingSectionHeader
          eyebrow="Contenus premium"
          title="Analyses & dossiers exclusifs"
          description="Un aperçu des articles réservés aux abonnés sur le site Cameroon Tribune."
        />

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((article, index) => (
            <a
              key={article.slug}
              href={getCtArticleUrl(article.slug)}
              target="_blank"
              rel="noopener noreferrer"
              className={`group relative overflow-hidden rounded-2xl border border-border/70 bg-card shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg ${
                index === 0 ? "sm:col-span-2 lg:col-span-1" : ""
              }`}
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-muted">
                {article.imageUrl ? (
                  <img
                    src={article.imageUrl}
                    alt=""
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-muted-foreground">
                    <Lock className="h-8 w-8" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                <div className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-black/50 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                  <Sparkles className="h-3 w-3 text-ct-gold" /> Premium
                </div>
                <ArrowUpRight className="absolute right-4 top-4 h-5 w-5 text-white/80 opacity-0 transition-opacity group-hover:opacity-100" />
              </div>
              <div className="p-5">
                {article.rubric && (
                  <p className="text-xs font-semibold text-ct-green">{article.rubric}</p>
                )}
                <h3 className="mt-2 line-clamp-3 font-serif text-lg font-semibold leading-snug text-foreground group-hover:text-ct-green">
                  {article.title}
                </h3>
              </div>
            </a>
          ))}
        </div>
      </LandingContainer>
    </section>
  );
}
