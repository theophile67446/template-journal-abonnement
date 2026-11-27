export const dynamic = "force-dynamic";

import Home from "@/src-pages/Home";
import { getArticlesForHome, getFeaturedArticles, getHighlightArticles, getRegionArticles } from "@/lib/strapi";
import type { ArticleData } from "@/lib/hooks";

export default async function HomePage() {
  let articles: ArticleData[]          = [];
  let featuredArticles: ArticleData[]  = [];
  let highlightArticles: ArticleData[] = [];
  let regionArticles: ArticleData[]    = [];
  try {
    [articles, featuredArticles, highlightArticles, regionArticles] = await Promise.all([
      getArticlesForHome(50),
      getFeaturedArticles(12),
      getHighlightArticles(10),
      getRegionArticles(5),
    ]);
  } catch (e) {
    console.error("[home] server article fetch failed, falling back to client", e);
  }

  // Choix aléatoire d'un article hero UNIQUEMENT au rendu serveur (premier chargement)
  const activeHighlights = highlightArticles.filter((a) => !a.isArchived);
  const heroArticle =
    activeHighlights.length > 0
      ? activeHighlights[Math.floor(Math.random() * activeHighlights.length)]
      : (articles.find((a) => !a.isArchived && !a.isSponsored) ??
         articles.find((a) => !a.isArchived) ??
         null);

  return (
    <Home
      initialArticles={articles}
      initialFeaturedArticles={featuredArticles}
      initialHighlightArticles={highlightArticles}
      initialHeroArticle={heroArticle ?? undefined}
      initialRegionArticles={regionArticles}
    />
  );
}

