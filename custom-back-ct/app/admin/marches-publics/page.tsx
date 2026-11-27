import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import MarchesClient from "./MarchesClient";
import Link from "next/link";
import { Plus } from "lucide-react";
import { authCatch } from "@/lib/auth-catch";

export default async function MarchesPage() {
  const session = await getSession();
  const data = await listEntries(session!.strapiToken, UID.tender, {
    pageSize: 25, sort: "updatedAt:desc",
  }).catch(authCatch({ results: [], pagination: {} }));

  return (
    <>
      <AdminHeader
        title="Marchés publics"
        subtitle={`${data?.pagination?.total ?? 0} appels d'offres`}
        actions={<Link href="/admin/marches-publics/nouveau" className="flex items-center gap-2 bg-[#1d2327] hover:bg-black text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"><Plus size={16} />Nouvel appel d'offres</Link>}
      />
      <div className="flex-1 p-8 bg-gray-50">
        <MarchesClient items={data?.results ?? []} pagination={data?.pagination ?? {}} />
      </div>
    </>
  );
}

