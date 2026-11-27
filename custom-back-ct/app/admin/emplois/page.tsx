import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import EmploisClient from "./EmploisClient";
import Link from "next/link";
import { Plus } from "lucide-react";
import { authCatch } from "@/lib/auth-catch";

export default async function EmploisPage() {
  const session = await getSession();
  const data = await listEntries(session!.strapiToken, UID.job, {
    pageSize: 25,
    "sort[0]": "featured:desc",
    "sort[1]": "publishDate:desc",
    "populate[0]": "companyLogo",
  }).catch(authCatch({ results: [], pagination: {} }));

  return (
    <>
      <AdminHeader
        title="Emplois"
        subtitle={`${data?.pagination?.total ?? 0} offres`}
        actions={<Link href="/admin/emplois/nouveau" className="flex items-center gap-2 bg-[#1d2327] hover:bg-black text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"><Plus size={16} />Nouvelle offre</Link>}
      />
      <div className="flex-1 p-8 bg-gray-50">
        <EmploisClient items={data?.results ?? []} pagination={data?.pagination ?? {}} />
      </div>
    </>
  );
}

