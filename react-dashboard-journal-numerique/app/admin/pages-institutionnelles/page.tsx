import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import PagesInstClient from "./PagesInstClient";
import Link from "next/link";
import { Plus } from "lucide-react";
import { authCatch } from "@/lib/auth-catch";
export default async function PagesInstPage() {
  const session = await getSession();
  const data = await listEntries(session!.strapiToken, UID.institutionalPage, {
    pageSize: 50,
    sort: "slug:asc",
  }).catch(authCatch({ results: [], pagination: {} }));

  return (
    <>
      <AdminHeader
        title="Pages institutionnelles"
        subtitle={`${data?.pagination?.total ?? 0} page${(data?.pagination?.total ?? 0) > 1 ? "s" : ""}`}
        actions={
          <Link
            href="/admin/pages-institutionnelles/nouveau"
            className="flex items-center gap-2 bg-[#1d2327] hover:bg-black text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            <Plus size={16} />
            Nouvelle page
          </Link>
        }
      />
      <div className="flex-1 p-8 bg-gray-50">
        <PagesInstClient items={data?.results ?? []} pagination={data?.pagination ?? {}} />
      </div>
    </>
  );
}

