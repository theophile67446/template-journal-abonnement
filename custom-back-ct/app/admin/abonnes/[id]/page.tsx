import { Metadata } from "next";
import AdminHeader from "@/components/AdminHeader";
import Link from "next/link";
import AbonneDetailClient from "./AbonneDetailClient";

export const metadata: Metadata = { title: "Modifier un abonné — Admin" };

export default async function AbonneDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <>
      <AdminHeader
        title="Modifier un abonné"
        actions={
          <Link
            href="/admin/abonnes"
            className="flex items-center gap-1.5 text-[13px] text-gray-500 hover:text-[#1d2327] border border-gray-200 bg-white hover:bg-gray-50 px-3 py-1.5 rounded-lg transition-colors"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 18l-6-6 6-6"/>
            </svg>
            Retour aux abonnés
          </Link>
        }
      />
      <AbonneDetailClient id={id} />
    </>
  );
}
