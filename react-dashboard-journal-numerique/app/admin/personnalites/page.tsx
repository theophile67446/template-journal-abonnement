import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import PersonnalitesClient from "./PersonnalitesClient";
import Link from "next/link";
import { Plus } from "lucide-react";
import { authCatch } from "@/lib/auth-catch";

export default async function PersonnalitesPage() {
  const session = await getSession();
  const data = await listEntries(session!.strapiToken, UID.personality, {
    pageSize: 25,
    sort: "name:asc",
    "populate[0]": "avatar",
  }).catch(authCatch({ results: [], pagination: {} }));

  return (
    <>
      <AdminHeader
        title="Personnalités"
        subtitle={`${data?.pagination?.total ?? 0} personnalités`}
        actions={
          <Link href="/admin/personnalites/nouveau" className="flex items-center gap-2 bg-[#1d2327] hover:bg-black text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
            <Plus size={16} /> Nouvelle personnalité
          </Link>
        }
      />
      <div className="flex-1 p-8 bg-gray-50">
        <PersonnalitesClient items={data?.results ?? []} pagination={data?.pagination ?? {}} />
      </div>
    </>
  );
}

