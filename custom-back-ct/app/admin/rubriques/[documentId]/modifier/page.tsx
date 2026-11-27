import { getSession } from "@/lib/session";
import { getEntry, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import RubricForm from "../../RubricForm";
import { notFound } from "next/navigation";
import { authCatch } from "@/lib/auth-catch";

export default async function ModifierRubriquePage({ params }: { params: Promise<{ documentId: string }> }) {
  const { documentId } = await params;
  const session = await getSession();
  const data = await getEntry(session!.strapiToken, UID.rubric, documentId).catch(authCatch(null));
  if (!data) notFound();
  const rubric = data?.data ?? data;
  return (
    <>
      <AdminHeader title="Modifier la rubrique" subtitle={rubric.title} />
      <div className="flex-1 p-8 bg-gray-50"><RubricForm rubric={rubric} /></div>
    </>
  );
}
