import type { ArticleData } from "./mockArticles";
import { SPONSORED_ARTICLES_ENABLED } from "./sponsoredFlags";

export type OutboundLink = { url: string; label?: string; trackId?: string };

/** Badge sponsorisé — v2 : sponsoredBadgeActive seul ; legacy : isSponsored. */
export function shouldShowSponsoredBadge(article: {
  isSponsored?: boolean;
  sponsoredBadgeActive?: boolean;
}): boolean {
  if (SPONSORED_ARTICLES_ENABLED) {
    return !!article.sponsoredBadgeActive;
  }
  return !!article.isSponsored;
}

/** Article encore en fenêtre « à la une » (featuredUntil respecté côté front). */
export function isCurrentlyFeatured(article: {
  isFeatured?: boolean;
  featuredUntil?: string | null;
}): boolean {
  if (!article.isFeatured) return false;
  if (!article.featuredUntil) return true;
  return new Date(article.featuredUntil) > new Date();
}

/** Tracking analytics — campagne active ou boost expiré uniquement. */
export function shouldTrackSponsoredArticle(article: {
  sponsoredCampaignId?: string;
  sponsoredCampaignStatus?: string;
}): boolean {
  if (!SPONSORED_ARTICLES_ENABLED) return false;
  if (!article.sponsoredCampaignId) return false;
  const status = article.sponsoredCampaignStatus;
  return status === 'active' || status === 'boost_ended';
}

/** Priorité homepage : à la une (non expirée) puis badge sponsorisé. */
export function sortFeaturedArticlesForHome(articles: ArticleData[]): ArticleData[] {
  return [...articles].sort((a, b) => {
    const aBoost = isCurrentlyFeatured(a) ? 1 : 0;
    const bBoost = isCurrentlyFeatured(b) ? 1 : 0;
    if (bBoost !== aBoost) return bBoost - aBoost;
    const aSponsored = shouldShowSponsoredBadge(a) ? 1 : 0;
    const bSponsored = shouldShowSponsoredBadge(b) ? 1 : 0;
    if (bSponsored !== aSponsored) return bSponsored - aSponsored;
    return 0;
  });
}

/** Hero éditorial : article en une (non expiré) sponsorisé / featured en priorité. */
export function pickEditorialHeroArticle(
  featuredPool: ArticleData[],
  fallbackArticles: ArticleData[]
): ArticleData | null {
  const sortedFeatured = sortFeaturedArticlesForHome(
    featuredPool.filter(isCurrentlyFeatured)
  );
  if (sortedFeatured[0]) return sortedFeatured[0];
  const fromAll = fallbackArticles.find(
    (a) => isCurrentlyFeatured(a) && shouldShowSponsoredBadge(a)
  );
  if (fromAll) return fromAll;
  return (
    fallbackArticles.find((a) => isCurrentlyFeatured(a)) ??
    fallbackArticles[0] ??
    null
  );
}

/** Exclut les articles archivés des listes (modèle 3 — URL directe OK). */
export function filterListedArticles<T extends { isArchived?: boolean }>(
  articles: T[]
): T[] {
  return articles.filter((a) => !a.isArchived);
}
