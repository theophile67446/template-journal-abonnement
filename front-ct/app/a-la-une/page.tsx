export const dynamic = "force-dynamic";

export const metadata = {
  title: "Articles à la une — Sélection éditoriale | Cameroon Tribune",
  description:
    "Découvrez la sélection éditoriale de Cameroon Tribune. Enquêtes, analyses, exclusivités et grands reportages mis en avant par la rédaction.",
};

import ALaUne from "@/src-pages/ALaUne";
import { getFeaturedArticles } from "@/lib/strapi";
import type { ArticleData } from "@/lib/hooks";

export default async function ALaUnePage() {
  let featuredArticles: ArticleData[] = [];
  try {
    featuredArticles = await getFeaturedArticles(100);
  } catch (e) {
    console.error("[a-la-une] server featured fetch failed, falling back to client", e);
  }

  return <ALaUne initialFeaturedArticles={featuredArticles} />;
}
