import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import BreakingNewsFormShell from "@/components/breaking/BreakingNewsFormShell";
import { notFound } from "next/navigation";
import BreakingNewsHubLayout from "@/components/breaking/BreakingNewsHubLayout";
import { BREAKING_HUB_BASE } from "@/lib/breaking/list-filters";
import {
  fetchBreakingNewsForAdmin,
  toArticleOptions,
} from "@/lib/breaking/fetch-entry";
import type { BreakingNewsItem } from "@/components/breaking/BreakingNewsForm";

export default async function Page({
  params,
}: {
  params: Promise<{ documentId: string }>;
}) {
  const { documentId } = await params;
  const session = await getSession();
  const token = session!.strapiToken;

  const [item, articlesData] = await Promise.all([
    fetchBreakingNewsForAdmin(token, documentId),
    listEntries(token, UID.article, {
      pageSize: 200,
      sort: "updatedAt:desc",
    }).catch(() => ({ results: [] })),
  ]);

  if (!item) notFound();

  const articles = toArticleOptions(articlesData?.results ?? [], item.article ?? null);

  return (
    <BreakingNewsHubLayout>
      <AdminHeader
        title="Modifier le breaking news"
        subtitle={item.title ?? item.text ?? undefined}
      />
      <div className="flex-1 p-8 bg-gray-50">
        <BreakingNewsFormShell
          basePath={BREAKING_HUB_BASE}
          adminEmail={session?.email}
          articles={articles}
          item={item as BreakingNewsItem}
        />
      </div>
    </BreakingNewsHubLayout>
  );
}
