import { getSession } from "@/lib/session";
import { getEntry, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import GouvernementEvenementForm from "../../../GouvernementEvenementForm";
import { notFound } from "next/navigation";
import { authCatch } from "@/lib/auth-catch";

export default async function ModifierEvenementPage({ params }: { params: Promise<{ documentId: string }> }) {
  const { documentId } = await params;
  const session = await getSession();
  const data = await getEntry(session!.strapiToken, UID.governmentEvent, documentId).catch(authCatch(null));
  if (!data) notFound();
  const item = data?.data ?? data;
  return (
    <>
      <AdminHeader title="Modifier l'événement" subtitle={item.title} />
      <div className="flex-1 p-8 bg-gray-50"><GouvernementEvenementForm item={item} /></div>
    </>
  );
}
