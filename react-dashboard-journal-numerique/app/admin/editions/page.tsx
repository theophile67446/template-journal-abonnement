import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import EditionsClient from "./EditionsClient";
import Link from "next/link";
import { Plus } from "lucide-react";
import { authCatch } from "@/lib/auth-catch";

interface SP { page?: string }

export default async function EditionsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const session = await getSession();
  const data = await listEntries(session!.strapiToken, UID.kiosqueEdition, {
    pageSize: 20, page: parseInt(sp.page ?? "1"), sort: "publishDate:desc",
  }).catch(authCatch({ results: [], pagination: {} }));

  return (
    <>
      <AdminHeader
        title="Éditions PDF - Kiosque"
        subtitle={`${data?.pagination?.total ?? 0} éditions`}
        actions={
          <Link href="/admin/editions/nouveau" className="flex items-center gap-2 bg-[#1d2327] hover:bg-black text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
            <Plus size={16} /> Nouvelle édition
          </Link>
        }
      />
      <div className="flex-1 p-8 bg-gray-50">
        <EditionsClient editions={data?.results ?? []} pagination={data?.pagination ?? {}} currentPage={parseInt(sp.page ?? "1")} />
      </div>
    </>
  );
}

