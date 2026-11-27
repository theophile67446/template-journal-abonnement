import Component from "@/src-pages/Rubrique";
import { getMappedArticles, getMappedRubric, getMappedRubrics } from "@/lib/strapi";
import type { ArticleData } from "@/lib/hooks";
import type { RubricConfig } from "@/lib/article";

export const dynamic = "force-dynamic";
export const revalidate = 60; // ISR for fresh content but SEO-friendly

type Props = { searchParams: Promise<{ sub?: string }> };

export default async function PolitiquePage() {
  const [articles, rubric, rubrics] = await Promise.all([
    getMappedArticles({ rubric: "politique", limit: 100 }),
    getMappedRubric("politique"),
    getMappedRubrics(),
  ]);

  return (
    <Component
      rubricSlug="politique"
      initialArticles={articles as ArticleData[]}
      initialRubric={rubric}
      initialRubrics={rubrics}
    />
  );
}
