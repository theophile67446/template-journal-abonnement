import { getSession } from "@/lib/session";
import { getEntry, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import JobForm from "../../JobForm";
import { notFound } from "next/navigation";
import { authCatch } from "@/lib/auth-catch";

export default async function Page({ params }: { params: Promise<{ documentId: string }> }) {
  const { documentId } = await params;
  const session = await getSession();
  const data = await getEntry(session!.strapiToken, UID.job, documentId, { "populate[0]": "companyLogo" }).catch(authCatch(null));
  if (!data) notFound();
  const item = data?.data ?? data;
  return (<><AdminHeader title="Modifier l'offre" subtitle={item.title} /><div className="flex-1 p-8 bg-gray-50"><JobForm item={item} /></div></>);
}
