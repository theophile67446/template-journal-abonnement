import { getSession } from "@/lib/session";
import AdminHeader from "@/components/AdminHeader";
import BreakingNewsClient from "@/components/breaking/BreakingNewsClient";
import BreakingNewsHubLayout from "@/components/breaking/BreakingNewsHubLayout";
import Link from "next/link";
import { Plus } from "lucide-react";
import { authCatch } from "@/lib/auth-catch";
import { BREAKING_HUB_BASE } from "@/lib/breaking/list-filters";
import { fetchBreakingListForAdmin } from "@/lib/breaking/fetch-entry";

export default async function BreakingNewsPage() {
  const session = await getSession();
  const token = session!.strapiToken;

  const items = await fetchBreakingListForAdmin(token, {
    pageSize: 100,
    sort: "updatedAt:desc",
  }).catch(authCatch([]));

  return (
    <BreakingNewsHubLayout>
      <AdminHeader
        title="Breaking News"
        subtitle="Alertes dédiées et alertes liées à un article"
        actions={
          <Link
            href={`${BREAKING_HUB_BASE}/nouveau`}
            className="flex items-center gap-2 bg-[#d63638] hover:bg-[#c42e30] text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            <Plus size={16} />
            Nouveau breaking
          </Link>
        }
      />
      <div className="flex-1 p-8 bg-gray-50">
        <BreakingNewsClient
          basePath={BREAKING_HUB_BASE}
          items={items}
        />
      </div>
    </BreakingNewsHubLayout>
  );
}
