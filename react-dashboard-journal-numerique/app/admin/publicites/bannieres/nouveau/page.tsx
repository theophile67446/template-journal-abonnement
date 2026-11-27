import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import BannerForm from "../BannerForm";
import { authCatch } from "@/lib/auth-catch";

export default async function Page() {
  const session = await getSession();
  const adv = await listEntries(session!.strapiToken, UID.advertiser, { pageSize: 100, sort: "company_name:asc" }).catch(authCatch({ results: [] }));
  return (
    <>
      <AdminHeader title="Nouvelle bannière" subtitle="Créer une bannière publicitaire" />
      <div className="flex-1 p-8 bg-gray-50"><BannerForm advertisers={adv?.results ?? []} /></div>
    </>
  );
}
