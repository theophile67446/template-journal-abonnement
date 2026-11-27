"use client";

import { Suspense, useCallback } from "react";
import Link from "next/link";
import { LayoutTemplate, BarChart3 } from "lucide-react";
import { CrudPage, Badge } from "@/components/CrudPage";
import ReservationCalendar from "./ReservationCalendar";
import ReservationPackageFilter from "./ReservationPackageFilter";
import ReservationModal from "./ReservationModal";

// ── Types ─────────────────────────────────────────────────────────────────────

interface Reservation {
  documentId: string;
  start_date?: string;
  end_date?: string;
  booking_status?: string;
  total_price?: number;
  headline?: string;
  ad_space?: { documentId: string; name: string; placement?: string };
  advertiser?: { company_name: string };
  is_simple_image?: boolean;
}

interface AdSpace {
  documentId: string;
  name: string;
  placement?: string;
  placementKey?: string;
}

interface Advertiser {
  documentId: string;
  company_name: string;
}

interface Tab {
  value: string;
  label: string;
  count: number;
}

interface Props {
  reservations: Reservation[];
  calendarReservations: Reservation[];
  spaces: AdSpace[];
  advertisers: Advertiser[];
  tabs: Tab[];
  activeStatus: string;
  activePackage: string;
  pagination: object;
  currentPage: number;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const STATUS_LABEL: Record<string, string> = {
  pending: "En attente", confirmed: "Confirmée",
  active: "Active", completed: "Terminée", cancelled: "Annulée",
};
const STATUS_COLOR: Record<string, "green" | "blue" | "gray" | "yellow"> = {
  pending: "yellow", confirmed: "blue", active: "green",
  completed: "gray", cancelled: "gray",
};

function fmt(d?: string) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
}

function buildHref(status: string, packageId: string, page?: number) {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (packageId) params.set("package", packageId);
  if (page && page > 1) params.set("page", String(page));
  const qs = params.toString();
  return `/admin/publicites/reservations${qs ? `?${qs}` : ""}`;
}

// ── Composant principal ───────────────────────────────────────────────────────

export default function ReservationsViewClient({
  reservations,
  calendarReservations,
  spaces,
  advertisers,
  tabs,
  activeStatus,
  activePackage,
  pagination,
  currentPage,
}: Props) {
  const pageHref = useCallback(
    (page: number) => buildHref(activeStatus, activePackage, page),
    [activeStatus, activePackage],
  );

  return (
    <div className="space-y-5">
      <div className="bg-white border border-gray-100 rounded-xl shadow-[0_1px_2px_rgba(0,0,0,.04)] overflow-hidden">
        {/* ── Barre de contrôle ── */}
        <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between flex-wrap gap-3">
          <h2 className="text-sm font-semibold text-[#1d2327]">Réservations publicitaires</h2>
          <div className="flex items-center gap-3">
            <Suspense fallback={null}>
              <ReservationPackageFilter packages={spaces} />
            </Suspense>
            <ReservationModal
              adSpaces={spaces}
              advertisers={advertisers}
              defaultSpaceId={activePackage || undefined}
            />
          </div>
        </div>

        {/* ── Tableau (emplacement sélectionné uniquement) ── */}
        {activePackage && (
          <div className="p-5 border-b border-gray-100">
            <h3 className="text-[13px] font-semibold text-[#1d2327] mb-3">Liste des réservations</h3>

            <ul className="flex items-center gap-0 mb-4 text-[13px] flex-wrap">
              {tabs.map((tab, i) => {
                const isActive = activeStatus === tab.value;
                const href = buildHref(tab.value, activePackage);
                return (
                  <li key={tab.value} className="flex items-center">
                    {i > 0 && <span className="text-gray-200 mx-1.5 select-none">|</span>}
                    <Link
                      href={href}
                      className={isActive
                        ? "font-semibold text-[#1d2327] cursor-default pointer-events-none"
                        : "text-gray-500 hover:text-[#1d2327] transition-colors"}
                    >
                      {tab.label}{" "}
                      <span className="text-gray-400">({tab.count})</span>
                    </Link>
                  </li>
                );
              })}
            </ul>

            <CrudPage
              rows={reservations}
              uid="api::ad-reservation.ad-reservation"
              newHref="/admin/publicites/reservations/nouveau"
              editHref={(r) => `/admin/publicites/reservations/${r.documentId}/modifier`}
              pagination={pagination as { page?: number; pageCount?: number; total?: number }}
              currentPage={currentPage}
              pageHref={pageHref}
              hideNewButton
              columns={[
                {
                  key: "advertiser",
                  label: "Annonceur",
                  render: (r) => (
                    <span className="font-medium text-[#1d2327]">
                      {r.advertiser?.company_name ?? "—"}
                    </span>
                  ),
                },
                {
                  key: "ad_space",
                  label: "Emplacement",
                  render: (r) => (
                    <span className="text-sm text-gray-500">{r.ad_space?.name ?? "—"}</span>
                  ),
                },
                {
                  key: "period",
                  label: "Période",
                  render: (r) => (
                    <div className="text-xs text-[#1d2327] whitespace-nowrap">
                      {fmt(r.start_date)}
                      <span className="text-gray-400 mx-1">→</span>
                      {fmt(r.end_date)}
                    </div>
                  ),
                },
                {
                  key: "total_price",
                  label: "Montant",
                  render: (r) => r.total_price
                    ? <span className="font-medium text-[#1d2327]">{Number(r.total_price).toLocaleString("fr-FR")} FCFA</span>
                    : <span className="text-gray-400">—</span>,
                },
                {
                  key: "booking_status",
                  label: "Statut",
                  render: (r) => (
                    <Badge color={STATUS_COLOR[r.booking_status ?? ""] ?? "gray"}>
                      {STATUS_LABEL[r.booking_status ?? ""] ?? r.booking_status ?? "—"}
                    </Badge>
                  ),
                },
                {
                  key: "stats",
                  label: "Stats",
                  render: (r) => (
                    <Link
                      href={`/admin/publicites/reservations/${r.documentId}/statistiques`}
                      className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#0A8A43] hover:underline"
                      title="Statistiques"
                    >
                      <BarChart3 size={14} />
                      Statistiques
                    </Link>
                  ),
                },
              ]}
            />
          </div>
        )}

        {/* ── Calendrier (en dessous) ── */}
        <div className="p-5">
          <h3 className="text-[13px] font-semibold text-[#1d2327] mb-4">
            {activePackage ? "Calendrier des réservations" : "Sélectionner un emplacement"}
          </h3>

          {activePackage ? (
            <ReservationCalendar
              reservations={calendarReservations as Parameters<typeof ReservationCalendar>[0]["reservations"]}
              adSpaces={spaces}
              selectedPackageId={activePackage}
            />
          ) : (
            <>
              <p className="text-sm text-gray-500 mb-4">
                Sélectionnez un emplacement pour afficher son calendrier de réservations.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {spaces.map((s) => (
                  <Link
                    key={s.documentId}
                    href={buildHref(activeStatus, s.documentId)}
                    className="flex items-center gap-3 px-4 py-3 border border-gray-200 rounded-lg hover:border-[#1d2327] hover:bg-gray-50 transition-colors group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center text-gray-500 group-hover:bg-[#1d2327] group-hover:text-white transition-colors">
                      <LayoutTemplate size={16} />
                    </div>
                    <span className="text-sm font-medium text-[#1d2327]">{s.name}</span>
                  </Link>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
