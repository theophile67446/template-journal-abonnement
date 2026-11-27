/**
 * Statistiques analytics sponsoring — données front-ct
 */
import AdminHeader from "@/components/AdminHeader";
import SponsoringNav from "@/components/SponsoringNav";
import SponsoringStatisticsPanelDynamic from "@/components/pages/sponsored/SponsoringStatisticsPanelDynamic";

export default function StatistiquesPage() {
  return (
    <>
      <AdminHeader
        title="Statistiques"
        subtitle="Métriques et graphiques — tracking articles sponsorisés (front-ct → Strapi)"
      />
      <SponsoringNav />
      <div className="flex-1 p-6 bg-gray-50">
        <SponsoringStatisticsPanelDynamic />
      </div>
    </>
  );
}
