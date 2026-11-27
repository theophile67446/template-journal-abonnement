import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import ItemForm from "../../ItemForm";
import { authCatch } from "@/lib/auth-catch";

export default async function NouvelItemPage() {
  const session = await getSession();
  const collections = await listEntries(session!.strapiToken, UID.archiveCollection, {
    pageSize: 50, sort: "title:asc", fields: "title",
  }).catch(authCatch({ results: [] }));

  return (
    <>
      <AdminHeader title="Nouvel item mémoriel" subtitle="Archives" />
      <div className="flex-1 p-6 bg-gray-50">
        <ItemForm collections={collections?.results ?? []} />
      </div>
    </>
  );
}
