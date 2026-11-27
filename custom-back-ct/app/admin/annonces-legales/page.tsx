import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import AnnoncesClient from "./AnnoncesClient";
import Link from "next/link";
import { Plus, Settings } from "lucide-react";
import { authCatch } from "@/lib/auth-catch";

export default async function AnnoncesLegalesPage() {
  const session = await getSession();
  const [data] = await Promise.all([
    listEntries(session!.strapiToken, UID.legalNotice, {
      pageSize: 25,
      sort: "publishDate:desc",
    }).catch(authCatch({ results: [], pagination: {} })),
  ]);

  return (
    <>
      <AdminHeader
        title="Annonces légales"
        subtitle={`${data?.pagination?.total ?? 0} annonces`}
        actions={
          <div className="flex gap-2">
            <Link
              href="/admin/annonces-legales/types"
              className="flex items-center gap-2 border border-gray-100 text-[#1d2327] text-sm font-medium px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <Settings size={15} />
              Types d'annonces
            </Link>
            <Link
              href="/admin/annonces-legales/nouveau"
              className="flex items-center gap-2 bg-[#1d2327] hover:bg-black text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
            >
              <Plus size={16} />
              Nouvelle annonce
            </Link>
          </div>
        }
      />
      <div className="flex-1 p-8 bg-gray-50">
        <AnnoncesClient items={data?.results ?? []} pagination={data?.pagination ?? {}} />
      </div>
    </>
  );
}

