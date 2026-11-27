import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import BannierесClient from "./BannierесClient";
import Link from "next/link";
import { Plus } from "lucide-react";
import { authCatch } from "@/lib/auth-catch";

export default async function BannierePage() {
  const session = await getSession();
  const data = await listEntries(session!.strapiToken, UID.adBanner, {
    pageSize: 50, sort: "title:asc",
    "populate[0]": "advertiser",
  }).catch(authCatch({ results: [], pagination: {} }));

  return (
    <>
      <AdminHeader
        title="Bannières publicitaires"
        subtitle={`${data?.pagination?.total ?? 0} bannières`}
        actions={
          <Link href="/admin/publicites/bannieres/nouveau" className="flex items-center gap-2 bg-[#1d2327] hover:bg-black text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
            <Plus size={16} />Nouvelle bannière
          </Link>
        }
      />
      <div className="flex-1 p-8 bg-gray-50">
        <BannierесClient items={data?.results ?? []} pagination={data?.pagination ?? {}} />
      </div>
    </>
  );
}
