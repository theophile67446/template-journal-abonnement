import Component from "@/src-pages/Article";
import { getMappedArticleBySlug } from "@/lib/strapi";
import type { ArticleData } from "@/lib/hooks";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";
export const revalidate = 60;

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const article = await getMappedArticleBySlug(slug);
  if (!article) return { title: "Article | Cameroon Tribune" };
  return {
    title: `${article.title} | Cameroon Tribune`,
    description: article.subtitle || (article.content?.[0]?.slice(0, 160) ?? ""),
    openGraph: {
      images: article.image ? [article.image] : undefined,
    },
  };
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = await getMappedArticleBySlug(slug);
  if (!article) notFound();
  return <Component key={slug} initialArticle={article as ArticleData | null} />;
}
