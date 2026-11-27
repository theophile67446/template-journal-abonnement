import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import ItemsClient from "./ItemsClient";
import Link from "next/link";
import { Plus } from "lucide-react";
import { authCatch } from "@/lib/auth-catch";

export default async function ArchiveItemsPage() {
  const session = await getSession();
  const [data, collections] = await Promise.all([
    listEntries(session!.strapiToken, UID.archiveItem, {
      pageSize: 100,
      sort: "sortOrder:asc",
      "populate[0]": "image",
      "populate[1]": "collection",
    }).catch(authCatch({ results: [], pagination: {} })),
    listEntries(session!.strapiToken, UID.archiveCollection, {
      pageSize: 50,
      sort: "title:asc",
      fields: "title",
    }).catch(authCatch({ results: [] })),
  ]);

  return (
    <>
      <AdminHeader
        title="Archives — Items mémoriels"
        subtitle={`${data?.pagination?.total ?? 0} item(s)`}
        actions={
          <Link href="/admin/archives/items/nouveau"
            className="flex items-center gap-2 bg-[#1d2327] hover:bg-black text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
            <Plus size={16} /> Nouvel item
          </Link>
        }
      />
      <div className="flex-1 p-6 bg-gray-50">
        <ItemsClient items={data?.results ?? []} collections={collections?.results ?? []} />
      </div>
    </>
  );
}
