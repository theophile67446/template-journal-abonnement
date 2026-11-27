import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import TypesClient from "./TypesClient";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { authCatch } from "@/lib/auth-catch";

export default async function TypesPage() {
  const session = await getSession();
  const data = await listEntries(session!.strapiToken, UID.legalNoticeType, {
    pageSize: 100, sort: "order:asc",
  }).catch(authCatch({ results: [], pagination: {} }));

  return (
    <>
      <AdminHeader
        title="Types d'annonces légales"
        subtitle="Catégories et tarifs de publication"
        actions={
          <Link
            href="/admin/annonces-legales"
            className="flex items-center gap-2 border border-gray-100 text-[#1d2327] text-sm font-medium px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <ArrowLeft size={15} />
            Retour aux annonces
          </Link>
        }
      />
      <div className="flex-1 p-8 bg-gray-50">
        <TypesClient items={data?.results ?? []} />
      </div>
    </>
  );
}

