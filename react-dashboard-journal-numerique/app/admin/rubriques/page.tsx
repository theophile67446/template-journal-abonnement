import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import RubriquesClient from "./RubriquesClient";
import Link from "next/link";
import { Plus } from "lucide-react";
import { authCatch } from "@/lib/auth-catch";

export default async function RubriquesPage() {
  const session = await getSession();
  const data = await listEntries(session!.strapiToken, UID.rubric, {
    pageSize: 50, sort: "order:asc,title:asc",
  }).catch(authCatch({ results: [], pagination: {} }));

  return (
    <>
      <AdminHeader
        title="Rubriques"
        subtitle={`${data?.pagination?.total ?? 0} rubriques`}
        actions={
          <Link href="/admin/rubriques/nouveau" className="flex items-center gap-2 bg-[#1d2327] hover:bg-black text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
            <Plus size={16} /> Nouvelle rubrique
          </Link>
        }
      />
      <div className="flex-1 p-6 bg-gray-50">
        <RubriquesClient rubrics={data?.results ?? []} pagination={data?.pagination ?? {}} />
      </div>
    </>
  );
}
