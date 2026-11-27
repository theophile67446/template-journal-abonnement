import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import AnnonceursClient from "@/app/admin/publicites/annonceurs/AnnonceursClient";
import Link from "next/link";
import { Plus } from "lucide-react";
import { authCatch } from "@/lib/auth-catch";

export default async function AnnonceursPage() {
  const session = await getSession();
  const data = await listEntries(session!.strapiToken, UID.advertiser, {
    pageSize: 50, sort: "company_name:asc",
  }).catch(authCatch({ results: [], pagination: {} }));

  return (
    <>
      <AdminHeader
        title="Annonceurs"
        subtitle={`${data?.pagination?.total ?? 0} annonceur${(data?.pagination?.total ?? 0) !== 1 ? "s" : ""}`}
        actions={
          <Link
            href="/admin/publicites/annonceurs/nouveau"
            className="flex items-center gap-2 bg-[#1d2327] hover:bg-black text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            <Plus size={16} />
            Nouvel annonceur
          </Link>
        }
      />
      <div className="flex-1 p-6 bg-gray-50">
        <AnnonceursClient items={data?.results ?? []} pagination={data?.pagination ?? {}} />
      </div>
    </>
  );
}
