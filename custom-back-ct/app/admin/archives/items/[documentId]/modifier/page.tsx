import { getSession } from "@/lib/session";
import { getEntry, listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import ItemForm from "../../../ItemForm";
import { notFound } from "next/navigation";
import { authCatch } from "@/lib/auth-catch";

export default async function ModifierItemPage({ params }: { params: Promise<{ documentId: string }> }) {
  const { documentId } = await params;
  const session = await getSession();

  let item: any = null;
  try {
    const res = await getEntry(session!.strapiToken, UID.archiveItem, documentId, {
      "populate[0]": "image", "populate[1]": "collection",
    });
    item = res?.data ?? res;
  } catch { notFound(); }
  if (!item) notFound();

  const collections = await listEntries(session!.strapiToken, UID.archiveCollection, {
    pageSize: 50, sort: "title:asc", fields: "title",
  }).catch(authCatch({ results: [] }));

  return (
    <>
      <AdminHeader title="Modifier l'item" subtitle={item.title ?? ""} />
      <div className="flex-1 p-6 bg-gray-50">
        <ItemForm initial={{ ...item, documentId }} collections={collections?.results ?? []} />
      </div>
    </>
  );
}
