import { getSession } from "@/lib/session";
import { getEntry, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import GouvernementPersonaliteForm from "../../../GouvernementPersonaliteForm";
import { notFound } from "next/navigation";
import { authCatch } from "@/lib/auth-catch";

export default async function ModifierPersonnalitePage({ params }: { params: Promise<{ documentId: string }> }) {
  const { documentId } = await params;
  const session = await getSession();
  const data = await getEntry(session!.strapiToken, UID.governmentPersonality, documentId, { populate: "avatar" }).catch(authCatch(null));
  if (!data) notFound();
  const item = data?.data ?? data;
  return (
    <>
      <AdminHeader title="Modifier la personnalité" subtitle={item.name} />
      <div className="flex-1 p-8 bg-gray-50"><GouvernementPersonaliteForm item={item} /></div>
    </>
  );
}
