import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import FactChecksClient from "./FactChecksClient";
import Link from "next/link";
import { Plus } from "lucide-react";
import { authCatch } from "@/lib/auth-catch";

export default async function FactChecksPage() {
  const session = await getSession();
  const data = await listEntries(session!.strapiToken, UID.factCheck, {
    pageSize: 25, sort: "updatedAt:desc",
  }).catch(authCatch({ results: [], pagination: {} }));

  return (
    <>
      <AdminHeader
        title="Fact-checks - CT Vérifie"
        subtitle={`${data?.pagination?.total ?? 0} vérifications`}
        actions={
          <Link href="/admin/fact-checks/nouveau" className="flex items-center gap-2 bg-[#1d2327] hover:bg-black text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
            <Plus size={16} /> Nouveau fact-check
          </Link>
        }
      />
      <div className="flex-1 p-8 bg-gray-50">
        <FactChecksClient items={data?.results ?? []} pagination={data?.pagination ?? {}} />
      </div>
    </>
  );
}

