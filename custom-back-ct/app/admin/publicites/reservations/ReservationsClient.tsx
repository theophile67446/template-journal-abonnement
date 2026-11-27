"use client";

import { CrudPage, Badge } from "@/components/CrudPage";

interface Reservation {
  documentId: string;
  start_date?: string;
  end_date?: string;
  booking_status?: string;
  total_price?: number;
  is_simple_image?: boolean;
  ad_space?: { name: string };
  advertiser?: { company_name: string };
}

const STATUS_LABEL: Record<string, string>  = { pending: "En attente", confirmed: "Confirmée", active: "Active", completed: "Terminée", cancelled: "Annulée" };
const STATUS_COLOR: Record<string, "green" | "blue" | "gray" | "yellow"> = { pending: "yellow", confirmed: "blue", active: "green", completed: "gray", cancelled: "gray" };

function fmt(d?: string) {
  if (!d) return "-";
  return new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
}

export default function ReservationsClient({ items, pagination }: { items: Reservation[]; pagination: object }) {
  return (
    <CrudPage
      rows={items}
      uid="api::ad-reservation.ad-reservation"
      newHref="/admin/publicites/reservations/nouveau"
      editHref={(r) => `/admin/publicites/reservations/${r.documentId}/modifier`}
      pagination={pagination as { page?: number; pageCount?: number; total?: number }}
      hideNewButton
      columns={[
        { key: "advertiser", label: "Annonceur",  render: (r) => <span className="font-medium text-[#1d2327]">{r.advertiser?.company_name ?? "-"}</span> },
        { key: "ad_space",   label: "Espace",     render: (r) => <span className="text-sm text-gray-500">{r.ad_space?.name ?? "-"}</span> },
        {
          key: "period", label: "Période",
          render: (r) => (
            <div className="text-xs text-[#1d2327]">
              {fmt(r.start_date)}<span className="text-gray-500 mx-1">→</span>{fmt(r.end_date)}
            </div>
          ),
        },
        {
          key: "total_price", label: "Montant",
          render: (r) => r.total_price
            ? <span className="font-medium text-[#1d2327]">{Number(r.total_price).toLocaleString("fr-FR")} FCFA</span>
            : <span className="text-gray-500">-</span>,
        },
        { key: "booking_status", label: "Statut", render: (r) => <Badge color={STATUS_COLOR[r.booking_status ?? ""] ?? "gray"}>{STATUS_LABEL[r.booking_status ?? ""] ?? r.booking_status}</Badge> },
      ]}
    />
  );
}
