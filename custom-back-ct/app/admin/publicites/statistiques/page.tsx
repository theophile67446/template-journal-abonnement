import AdminHeader from "@/components/AdminHeader";
import PublicitesNav from "@/components/PublicitesNav";
import PublicitesStatisticsPanel from "@/components/pages/publicites/PublicitesStatisticsPanel";

export default function PublicitesStatistiquesPage() {
  return (
    <>
      <AdminHeader
        title="Statistiques publicitaires"
        subtitle="Impressions, clics et performance par emplacement et annonceur"
      />
      <PublicitesNav />
      <div className="flex-1 p-6 bg-gray-50">
        <PublicitesStatisticsPanel />
      </div>
    </>
  );
}
