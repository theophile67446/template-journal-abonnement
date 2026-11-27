import Component from "@/src-pages/Rubrique";
import { getMappedArticles, getMappedRubric, getMappedRubrics } from "@/lib/strapi";
import type { ArticleData } from "@/lib/hooks";
import type { RubricConfig } from "@/lib/article";

export const dynamic = "force-dynamic";
export const revalidate = 60;

export default async function EconomiePage() {
  const [articles, rubric, rubrics] = await Promise.all([
    getMappedArticles({ rubric: "economie", limit: 100 }),
    getMappedRubric("economie"),
    getMappedRubrics(),
  ]);

  return (
    <Component
      rubricSlug="economie"
      initialArticles={articles as ArticleData[]}
      initialRubric={rubric}
      initialRubrics={rubrics}
    />
  );
}
