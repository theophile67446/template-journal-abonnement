import type { ArticleData } from "./mockArticles";

export interface RecommendationOptions {
  currentArticle?: ArticleData;
  topRubrics?: string[];
  limit?: number;
}

export function getRecommendedArticles(
  candidates: ArticleData[],
  options: RecommendationOptions
): ArticleData[] {
  const { currentArticle, topRubrics = [], limit = 3 } = options;

  let pool = candidates.filter((a) => a.id !== currentArticle?.id);
  const recommendations: ArticleData[] = [];

  if (currentArticle?.rubricSlug || currentArticle?.rubric) {
    const rubricKey = currentArticle.rubricSlug || currentArticle.rubric;
    const sameRubric = pool.filter(
      (a) =>
        (a.rubricSlug && a.rubricSlug === currentArticle.rubricSlug) ||
        a.rubric === currentArticle.rubric
    );
    recommendations.push(...sameRubric);
    pool = pool.filter((a) => !sameRubric.includes(a));
  }

  for (const rubric of topRubrics) {
    const same = pool.filter(
      (a) => a.rubricSlug === rubric || a.rubric.toLowerCase() === rubric.toLowerCase()
    );
    recommendations.push(...same);
    pool = pool.filter((a) => !same.includes(a));
  }

  recommendations.push(...pool);
  return recommendations.slice(0, limit);
}
