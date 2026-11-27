import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import AuteursClient from "./AuteursClient";
import Link from "next/link";
import { Plus } from "lucide-react";
import { authCatch } from "@/lib/auth-catch";

export default async function AuteursPage() {
  const session = await getSession();
  const data = await listEntries(session!.strapiToken, UID.author, {
    pageSize: 50, sort: "name:asc",
  }).catch(authCatch({ results: [], pagination: {} }));

  return (
    <>
      <AdminHeader
        title="Auteurs"
        subtitle={`${data?.pagination?.total ?? 0} auteurs`}
        actions={
          <Link href="/admin/auteurs/nouveau" className="flex items-center gap-2 bg-[#1d2327] hover:bg-black text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
            <Plus size={16} /> Nouvel auteur
          </Link>
        }
      />
      <div className="flex-1 p-6 bg-gray-50">
        <AuteursClient auteurs={data?.results ?? []} pagination={data?.pagination ?? {}} />
      </div>
    </>
  );
}
