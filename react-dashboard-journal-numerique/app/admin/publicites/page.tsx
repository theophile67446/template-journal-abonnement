import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import PublicitesNav from "@/components/PublicitesNav";
import PublicitesClient from "./PublicitesClient";
import { authCatch } from "@/lib/auth-catch";

export default async function PublicitesPage() {
  const session = await getSession();
  const data = await listEntries(session!.strapiToken, UID.adPackage, {
    pageSize: 50, sort: "placement:asc", "filters[placementKey][$ne]": "sponsorship_model",
  }).catch(authCatch({ results: [], pagination: {} }));

  return (
    <>
      <AdminHeader
        title="Emplacements publicitaires"
        subtitle="Tarifs et disponibilité par emplacement"
      />
      <PublicitesNav />
      <div className="flex-1 p-6 bg-gray-50">
        <PublicitesClient items={data?.results ?? []} pagination={data?.pagination ?? {}} />
      </div>
    </>
  );
}

