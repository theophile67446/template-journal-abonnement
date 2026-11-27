import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import ArticleForm from "@/components/pages/ArticleForm";
import { notFound } from "next/navigation";
import { authCatch } from "@/lib/auth-catch";
import { popupDurationFromStorage } from "@/lib/breaking/popup-duration";
import { findBlockingCampaignForArticle } from "@/lib/sponsored/article-campaign-guard";


export default async function ModifierArticlePage({
  params,
}: {
  params: Promise<{ documentId: string }>;
}) {
  const { documentId } = await params;
  const session = await getSession();
  const token = session!.strapiToken;

  const [articleListData, rubricsData, authorsData, categoriesData, linkedBreakingData] =
    await Promise.all([
      // Use listEntries filtered by documentId — same endpoint as the articles list, which
      // correctly populates manyToOne relations (rubric, author, category) with documentId.
      // getEntry (CM single-entry) does NOT return documentId on populated relations in Strapi v5.
      listEntries(token, UID.article, {
        pageSize: 1,
        "filters[documentId][$eq]": documentId,
        populate: ["cover", "author", "rubric", "category", "sponsoredCampaign"],
      }).catch(authCatch(null)),
      listEntries(token, UID.rubric, { pageSize: 100, sort: "title:asc", "fields[0]": "title", "fields[1]": "slug", "fields[2]": "subRubrics" }).catch(
        authCatch({ results: [] })
      ),
      listEntries(token, UID.author, { pageSize: 100, sort: "name:asc" }).catch(
        authCatch({ results: [] })
      ),
      listEntries(token, UID.category, { pageSize: 100, sort: "name:asc" }).catch(
        authCatch({ results: [] })
      ),
      listEntries(token, UID.breakingNews, {
        pageSize: 1,
        "filters[article][documentId][$eq]": documentId,
        "populate[0]": "image",
      }).catch(authCatch({ results: [] })),
    ]);

  const articleData = articleListData?.results?.[0] ?? null;
  if (!articleData) notFound();

  const unwrapped = articleData as Record<string, unknown>;
  const isPublishedOnFront = unwrapped.status === "published" || unwrapped.status === "modified";

  let sponsoredCampaign = unwrapped.sponsoredCampaign as
    | { documentId?: string; status?: string; startAt?: string | null; endAt?: string | null; sponsorshipModel?: string }
    | null
    | undefined;

  if (!sponsoredCampaign?.documentId) {
    const blocking = await findBlockingCampaignForArticle(token, documentId).catch(() => null);
    if (blocking) {
      sponsoredCampaign = {
        documentId: blocking.documentId,
        status: blocking.status,
        startAt: blocking.startAt,
        endAt: blocking.endAt,
        sponsorshipModel: blocking.sponsorshipModel,
      };
    }
  }

  const article = {
    ...unwrapped,
    documentId:  String(unwrapped.documentId ?? documentId),
    // publishedAt de secours : si l'article est publié sur le front, on force une valeur non-null
    publishedAt: isPublishedOnFront
      ? (unwrapped.publishedAt as string | null | undefined) ?? new Date().toISOString()
      : null,
    sponsoredCampaign: sponsoredCampaign ?? null,
  };
  const rawLinked = linkedBreakingData?.results?.[0];
  const linkedBreakingNews = rawLinked
    ? {
        ...rawLinked,
        popupDurationSec: popupDurationFromStorage(rawLinked.popupDurationSec),
      }
    : null;

  return (
    <>
      <AdminHeader title="Modifier l'article" subtitle={String(unwrapped.title ?? "")} />
      <div className="flex-1 p-8 bg-gray-50">
        <ArticleForm
          article={article as NonNullable<Parameters<typeof ArticleForm>[0]["article"]>}
          rubrics={rubricsData?.results ?? []}
          authors={authorsData?.results ?? []}
          categories={categoriesData?.results ?? []}
          linkedBreakingNews={linkedBreakingNews}
          adminEmail={session?.email}
        />
      </div>
    </>
  );
}
