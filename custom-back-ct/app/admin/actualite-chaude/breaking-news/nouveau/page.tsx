import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import BreakingNewsFormShell from "@/components/breaking/BreakingNewsFormShell";
import BreakingNewsHubLayout from "@/components/breaking/BreakingNewsHubLayout";
import { authCatch } from "@/lib/auth-catch";
import { BREAKING_HUB_BASE } from "@/lib/breaking/list-filters";

export default async function Page() {
  const session = await getSession();
  const token = session!.strapiToken;

  const articlesData = await listEntries(token, UID.article, {
    pageSize: 200,
    sort: "updatedAt:desc",
  }).catch(authCatch({ results: [] }));

  return (
    <BreakingNewsHubLayout>
      <AdminHeader title="Nouveau Breaking News" />
      <div className="flex-1 p-8 bg-gray-50">
        <BreakingNewsFormShell
          basePath={BREAKING_HUB_BASE}
          adminEmail={session?.email}
          articles={articlesData?.results ?? []}
        />
      </div>
    </BreakingNewsHubLayout>
  );
}
