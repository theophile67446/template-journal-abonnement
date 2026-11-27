import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import ReservationForm from "../ReservationForm";
import { authCatch } from "@/lib/auth-catch";

export default async function Page() {
  const session = await getSession();
  const [spaces, advertisers] = await Promise.all([
    listEntries(session!.strapiToken, UID.adPackage,  { pageSize: 50,  sort: "name:asc",         "filters[isActive][$eq]": true, "filters[placementKey][$ne]": "sponsorship_model", "filters[code][$notContains]": "SPM" }).catch(authCatch({ results: [] })),
    listEntries(session!.strapiToken, UID.advertiser, { pageSize: 100, sort: "company_name:asc", "filters[is_active][$eq]": true }).catch(authCatch({ results: [] })),
  ]);
  return (
    <>
      <AdminHeader title="Nouvelle réservation" subtitle="Réserver un espace publicitaire" />
      <div className="flex-1 p-8 bg-gray-50">
        <ReservationForm
          adSpaces={spaces?.results ?? []}
          advertisers={advertisers?.results ?? []}
        />
      </div>
    </>
  );
}
