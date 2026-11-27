import { getSession } from "@/lib/session";
import { getEntry, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import PageInstForm from "../../PageInstForm";
import { notFound } from "next/navigation";
import { authCatch } from "@/lib/auth-catch";
export default async function ModifierPageInstPage({
  params,
}: {
  params: Promise<{ documentId: string }>;
}) {
  const { documentId } = await params;
  const session = await getSession();
  const data = await getEntry(session!.strapiToken, UID.institutionalPage, documentId).catch(authCatch(null));
  if (!data) notFound();
  const item = data?.data ?? data;

  return (
    <>
      <AdminHeader title="Modifier la page" subtitle={item.title ?? item.slug} />
      <div className="flex-1 p-8 bg-gray-50">
        <PageInstForm item={item} />
      </div>
    </>
  );
}
