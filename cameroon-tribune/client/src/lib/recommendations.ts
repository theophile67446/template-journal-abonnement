import { MOCK_ARTICLES, ArticleData } from "./mockArticles";

export interface RecommendationOptions {
  currentArticle?: ArticleData;
  topRubrics?: string[];
  limit?: number;
}

export function getRecommendedArticles(options: RecommendationOptions): ArticleData[] {
  const { currentArticle, topRubrics = [], limit = 3 } = options;
  const allArticles = Object.values(MOCK_ARTICLES);
  
  // Filter out current article
  let candidates = allArticles.filter(a => a.id !== currentArticle?.id);
  
  // 1. Same Rubric (High Priority)
  let recommendations: ArticleData[] = [];
  
  if (currentArticle) {
    const sameRubric = candidates.filter(a => a.rubric === currentArticle.rubric);
    recommendations = [...recommendations, ...sameRubric];
    candidates = candidates.filter(a => a.rubric !== currentArticle.rubric);
  }
  
  // 2. Favorite Rubrics (Medium Priority)
  topRubrics.forEach(rubric => {
    if (currentArticle && rubric === currentArticle.rubric) return;
    const sameRubric = candidates.filter(a => a.rubric === rubric);
    recommendations = [...recommendations, ...sameRubric];
    candidates = candidates.filter(a => a.rubric !== rubric);
  });
  
  // 3. Fallback to others
  recommendations = [...recommendations, ...candidates];
  
  return recommendations.slice(0, limit);
}
