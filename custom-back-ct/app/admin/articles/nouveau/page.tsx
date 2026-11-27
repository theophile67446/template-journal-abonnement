import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import ArticleForm from "@/components/pages/ArticleForm";
import { authCatch } from "@/lib/auth-catch";

export default async function NouvelArticlePage() {
  const session = await getSession();
  const token = session!.strapiToken;

  const [rubricsData, authorsData, categoriesData] = await Promise.all([
    listEntries(token, UID.rubric, { pageSize: 100, sort: "title:asc", "fields[0]": "title", "fields[1]": "slug", "fields[2]": "subRubrics" }).catch(authCatch({ results: [] })),
    listEntries(token, UID.author, { pageSize: 100, sort: "name:asc" }).catch(authCatch({ results: [] })),
    listEntries(token, UID.category, { pageSize: 100, sort: "name:asc" }).catch(authCatch({ results: [] })),
  ]);

  return (
    <>
      <AdminHeader title="Nouvel article" subtitle="Créer un nouveau contenu éditorial" />
      <div className="flex-1 p-8 bg-gray-50">
        <ArticleForm
          rubrics={rubricsData?.results ?? []}
          authors={authorsData?.results ?? []}
          categories={categoriesData?.results ?? []}
        />
      </div>
    </>
  );
}

