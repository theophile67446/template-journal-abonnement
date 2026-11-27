import { getSession } from "@/lib/session";
import { getEntry, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import EditionForm from "../../EditionForm";
import { notFound } from "next/navigation";
import { authCatch } from "@/lib/auth-catch";

export default async function ModifierEditionPage({ params }: { params: Promise<{ documentId: string }> }) {
  const { documentId } = await params;
  const session = await getSession();
  const data = await getEntry(session!.strapiToken, UID.kiosqueEdition, documentId).catch(authCatch(null));
  if (!data) notFound();
  const edition = data?.data ?? data;
  return (
    <>
      <AdminHeader title="Modifier l'édition" subtitle={`N° ${edition.editionNumber ?? documentId}`} />
      <div className="flex-1 p-8 bg-gray-50"><EditionForm edition={edition} /></div>
    </>
  );
}
