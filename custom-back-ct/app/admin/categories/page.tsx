import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import CategoriesClient from "./CategoriesClient";
import Link from "next/link";
import { Plus } from "lucide-react";
import { authCatch } from "@/lib/auth-catch";

export default async function CategoriesPage() {
  const session = await getSession();
  const data = await listEntries(session!.strapiToken, UID.category, {
    pageSize: 100, sort: "name:asc",
  }).catch(authCatch({ results: [], pagination: {} }));

  return (
    <>
      <AdminHeader
        title="Catégories"
        subtitle={`${data?.pagination?.total ?? 0} catégories`}
        actions={
          <Link href="/admin/categories/nouveau" className="flex items-center gap-2 bg-[#1d2327] hover:bg-black text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
            <Plus size={16} /> Nouvelle catégorie
          </Link>
        }
      />
      <div className="flex-1 p-6 bg-gray-50">
        <CategoriesClient items={data?.results ?? []} pagination={data?.pagination ?? {}} />
      </div>
    </>
  );
}
