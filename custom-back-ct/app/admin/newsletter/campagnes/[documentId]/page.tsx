import { getSession } from "@/lib/session";
import { getEntry, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import RelaunchButton from "./RelaunchButton";

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  draft:     { label: "Brouillon",  className: "bg-gray-100 text-gray-600" },
  scheduled: { label: "Planifiée", className: "bg-blue-100 text-blue-700" },
  sending:   { label: "En cours",  className: "bg-yellow-100 text-yellow-700" },
  sent:      { label: "Envoyée",   className: "bg-green-100 text-green-700" },
  cancelled: { label: "Annulée",   className: "bg-red-100 text-red-700" },
};

export default async function CampagneDetailPage({ params }: { params: Promise<{ documentId: string }> }) {
  const { documentId } = await params;
  const session = await getSession();

  let item: any = null;
  try {
    const res = await getEntry(session!.strapiToken, UID.newsletterCampaign, documentId, {});
    item = res?.data ?? res;
  } catch { notFound(); }
  if (!item) notFound();

  const sc = STATUS_CONFIG[item.status] ?? STATUS_CONFIG.draft;

  return (
    <>
      <AdminHeader
        title={item.title}
        subtitle={item.subject}
        actions={
          <div className="flex items-center gap-3">
            {(item.status === "sent" || item.status === "cancelled") && (
              <RelaunchButton documentId={documentId} title={item.title} />
            )}
            <Link href="/admin/newsletter/campagnes" className="flex items-center gap-2 border border-gray-200 text-gray-600 text-sm font-medium px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors">
              <ArrowLeft size={15} /> Retour
            </Link>
          </div>
        }
      />
      <div className="flex-1 p-6 bg-gray-50">
        <div className="max-w-3xl space-y-4">
          {/* KPIs */}
          <div className="grid grid-cols-4 gap-4">
            {[
              { label: "Statut",         value: <span className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-bold ${sc.className}`}>{sc.label}</span> },
              { label: "Destinataires",  value: item.recipientCount ?? "—" },
              { label: "Ouvertures",     value: item.openCount ?? 0 },
              { label: "Clics",          value: item.clickCount ?? 0 },
            ].map((k) => (
              <div key={k.label} className="bg-white border border-gray-100 rounded-xl p-4">
                <p className="text-lg font-black text-[#1d2327]">{k.value}</p>
                <p className="text-[11px] text-gray-400 mt-0.5">{k.label}</p>
              </div>
            ))}
          </div>

          {/* Prévisualisation HTML */}
          {item.htmlContent && (
            <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-100 bg-gray-50">
                <p className="text-[12px] font-bold text-gray-400 uppercase tracking-wider">Prévisualisation</p>
              </div>
              <div className="p-4">
                <iframe
                  srcDoc={item.htmlContent}
                  title="Prévisualisation"
                  className="w-full rounded-lg border border-gray-100"
                  style={{ height: "500px" }}
                  sandbox="allow-same-origin"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
