import AdminHeader from "@/components/AdminHeader";
import PublicitesNav from "@/components/PublicitesNav";
import ReservationStatsPanel from "@/components/pages/publicites/ReservationStatsPanel";

export default async function ReservationStatistiquesPage({
  params,
}: {
  params: Promise<{ documentId: string }>;
}) {
  const { documentId } = await params;

  return (
    <>
      <AdminHeader
        title="Statistiques de la publicité"
        subtitle="Performance individuelle de la réservation"
      />
      <PublicitesNav />
      <div className="flex-1 p-6 bg-gray-50">
        <ReservationStatsPanel reservationId={documentId} />
      </div>
    </>
  );
}
