import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import CollectionsClient from "./CollectionsClient";
import Link from "next/link";
import { Plus } from "lucide-react";
import { authCatch } from "@/lib/auth-catch";

export default async function ArchiveCollectionsPage() {
  const session = await getSession();
  const data = await listEntries(session!.strapiToken, UID.archiveCollection, {
    pageSize: 50,
    sort: "sortOrder:asc",
    "populate[0]": "coverImage",
  }).catch(authCatch({ results: [], pagination: {} }));

  return (
    <>
      <AdminHeader
        title="Archives — Collections"
        subtitle={`${data?.pagination?.total ?? 0} collection(s)`}
        actions={
          <Link href="/admin/archives/collections/nouveau"
            className="flex items-center gap-2 bg-[#1d2327] hover:bg-black text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
            <Plus size={16} /> Nouvelle collection
          </Link>
        }
      />
      <div className="flex-1 p-6 bg-gray-50">
        <CollectionsClient items={data?.results ?? []} />
      </div>
    </>
  );
}
