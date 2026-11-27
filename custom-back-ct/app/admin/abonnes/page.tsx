import { Metadata } from "next";
import AdminHeader from "@/components/AdminHeader";
import Link from "next/link";
import { Plus } from "lucide-react";
import AbonnesTable from "./AbonnesTable";

export const metadata: Metadata = { title: "Abonnés CT — Admin" };

export default async function AbonnesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; search?: string; status?: string }>;
}) {
  const sp = await searchParams;
  return (
    <>
      <AdminHeader
        title="Abonnés CT"
        actions={
          <Link
            href="/admin/abonnes/creer"
            className="flex items-center gap-2 bg-[#1d2327] hover:bg-black text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            <Plus size={16} /> Nouvel abonné
          </Link>
        }
      />
      <div className="flex-1 p-6 bg-gray-50">
        <AbonnesTable searchParams={sp} />
      </div>
    </>
  );
}
