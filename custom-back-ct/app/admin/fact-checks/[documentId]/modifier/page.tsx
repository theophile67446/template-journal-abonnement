import { getSession } from "@/lib/session";
import { getEntry, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import FactCheckForm from "../../FactCheckForm";
import { notFound } from "next/navigation";
import { authCatch } from "@/lib/auth-catch";

export default async function ModifierFactCheckPage({ params }: { params: Promise<{ documentId: string }> }) {
  const { documentId } = await params;
  const session = await getSession();
  const data = await getEntry(session!.strapiToken, UID.factCheck, documentId).catch(authCatch(null));
  if (!data) notFound();
  const item = data?.data ?? data;
  return (
    <>
      <AdminHeader title="Modifier le fact-check" subtitle={item.claim} />
      <div className="flex-1 p-8 bg-gray-50"><FactCheckForm item={item} /></div>
    </>
  );
}
