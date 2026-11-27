import { getSession } from "@/lib/session";
import { getEntry, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import AuthorForm from "../../AuthorForm";
import { notFound } from "next/navigation";
import { authCatch } from "@/lib/auth-catch";

export default async function ModifierAuteurPage({ params }: { params: Promise<{ documentId: string }> }) {
  const { documentId } = await params;
  const session = await getSession();
  const data = await getEntry(session!.strapiToken, UID.author, documentId).catch(authCatch(null));
  if (!data) notFound();
  const author = data?.data ?? data;
  return (
    <>
      <AdminHeader title="Modifier l'auteur" subtitle={author.name} />
      <div className="flex-1 p-8 bg-gray-50"><AuthorForm author={author} /></div>
    </>
  );
}
