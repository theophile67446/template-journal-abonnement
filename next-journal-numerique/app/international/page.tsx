import Component from "@/src-pages/Rubrique";
import { getMappedArticles, getMappedRubric, getMappedRubrics } from "@/lib/strapi";
import type { ArticleData } from "@/lib/hooks";
import type { RubricConfig } from "@/lib/article";

export const dynamic = "force-dynamic";
export const revalidate = 60;

type Props = { searchParams: Promise<{ sub?: string }> };

export default async function InternationalPage() {
  const [articles, rubric, rubrics] = await Promise.all([
    getMappedArticles({ rubric: "international", limit: 100 }),
    getMappedRubric("international"),
    getMappedRubrics(),
  ]);

  return (
    <Component
      rubricSlug="international"
      initialArticles={articles as ArticleData[]}
      initialRubric={rubric}
      initialRubrics={rubrics}
    />
  );
}
