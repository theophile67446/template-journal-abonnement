import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import MultimediaClient from "./MultimediaClient";
import Link from "next/link";
import { Plus } from "lucide-react";
import { authCatch } from "@/lib/auth-catch";

export default async function MultimediaPage() {
  const session = await getSession();
  const data = await listEntries(session!.strapiToken, UID.multimediaItem, {
    pageSize: 100,
    sort: "updatedAt:desc",
    "populate[0]": "thumbnailMedia",
    // TODO: ajouter "populate[1]": "galleryImages" dès que la migration Strapi est faite
  }).catch(authCatch({ results: [], pagination: {} }));

  return (
    <>
      <AdminHeader
        title="Multimédia"
        subtitle={`${data?.pagination?.total ?? 0} éléments`}
        actions={<Link href="/admin/multimedia/nouveau" className="flex items-center gap-2 bg-[#1d2327] hover:bg-black text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"><Plus size={16} />Nouveau</Link>}
      />
      <div className="flex-1 p-8 bg-gray-50">
        <MultimediaClient items={data?.results ?? []} pagination={data?.pagination ?? {}} />
      </div>
    </>
  );
}

