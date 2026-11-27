import { getSession } from "@/lib/session";
import { getEntry, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import CollectionForm from "../../../CollectionForm";
import { notFound } from "next/navigation";

export default async function ModifierCollectionPage({ params }: { params: Promise<{ documentId: string }> }) {
  const { documentId } = await params;
  const session = await getSession();

  let item: any = null;
  try {
    const res = await getEntry(session!.strapiToken, UID.archiveCollection, documentId, { "populate[0]": "coverImage" });
    item = res?.data ?? res;
  } catch { notFound(); }
  if (!item) notFound();

  return (
    <>
      <AdminHeader title="Modifier la collection" subtitle={item.title ?? ""} />
      <div className="flex-1 p-6 bg-gray-50">
        <CollectionForm initial={{ ...item, documentId }} />
      </div>
    </>
  );
}
