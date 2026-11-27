import { getSession } from "@/lib/session";
import { getEntry, listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import BannerForm from "../../BannerForm";
import { notFound } from "next/navigation";
import { authCatch } from "@/lib/auth-catch";

export default async function Page({ params }: { params: Promise<{ documentId: string }> }) {
  const { documentId } = await params;
  const session = await getSession();
  const [data, adv] = await Promise.all([
    getEntry(session!.strapiToken, UID.adBanner, documentId, { "populate[0]": "advertiser" }).catch(authCatch(null)),
    listEntries(session!.strapiToken, UID.advertiser, { pageSize: 100, sort: "company_name:asc" }).catch(authCatch({ results: [] })),
  ]);
  if (!data) notFound();
  const item = data?.data ?? data;

  // Robust extraction + ensure current advertiser is in list (prefill on edit)
  const getDocId = (rel: any): string => {
    if (!rel) return "";
    if (typeof rel === "string") return rel;
    return rel.documentId ?? rel.id ?? "";
  };
  const rawAdv = item?.advertiser;
  const advertiserDocId = getDocId(rawAdv);

  let advertisersList: any[] = adv?.results ?? [];
  const advInList = !advertiserDocId || advertisersList.some((a: any) => (a.documentId ?? a.id) === advertiserDocId);
  if (!advInList && rawAdv) {
    const toAdd = advertiserDocId && !rawAdv.documentId ? { ...rawAdv, documentId: advertiserDocId } : rawAdv;
    advertisersList = [toAdd, ...advertisersList];
  }

  return (
    <>
      <AdminHeader title="Modifier la bannière" subtitle={item.title} />
      <div className="flex-1 p-8 bg-gray-50"><BannerForm item={item} advertisers={advertisersList} /></div>
    </>
  );
}
