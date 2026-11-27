/**
 * CT-DOC-SPONSOR-001 §M8 — Exports CSV/PDF
 */
import AdminHeader from "@/components/AdminHeader";
import SponsoringNav from "@/components/SponsoringNav";
import ExportsPanel from "@/components/pages/sponsored/ExportsPanel";

export default function ExportsPage() {
  return (
    <>
      <AdminHeader title="Exports" subtitle="CSV et rapports PDF" />
      <SponsoringNav />
      <div className="flex-1 p-6 bg-gray-50">
        <ExportsPanel />
      </div>
    </>
  );
}
