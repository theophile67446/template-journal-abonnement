"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface Reservation {
  documentId: string;
  start_date: string;
  end_date: string;
  booking_status: string;
  ad_space?: { name: string; placement?: string };
  advertiser?: { company_name: string };
  is_simple_image?: boolean;
  banner?: { title: string };
}

interface Props {
  reservations: Reservation[];
  adSpaces: { documentId: string; name: string }[];
  selectedPackageId?: string;
}

const STATUS_LABEL: Record<string, string> = {
  pending: "En attente", confirmed: "Confirmée",
  active: "Active", completed: "Terminée", cancelled: "Annulée",
};

// Couleurs via style inline pour éviter la purge Tailwind
function getDayStyle(r: Reservation, dayDate: Date, today: Date): React.CSSProperties {
  if (r.booking_status === "pending")   return { background: "#FCD34D", color: "#78350F" };
  if (r.booking_status === "confirmed") return { background: "#60A5FA", color: "#ffffff" };
  if (r.booking_status === "completed") return { background: "#D1D5DB", color: "#374151" };

  if (r.booking_status === "active") {
    const d = new Date(dayDate); d.setHours(0, 0, 0, 0);
    const t = new Date(today);   t.setHours(0, 0, 0, 0);
    if (d.getTime() < t.getTime())   return { background: "#A7F3D0", color: "#065F46" }; // consommé
    if (d.getTime() === t.getTime()) return { background: "#059669", color: "#ffffff" };  // aujourd'hui
    return                                  { background: "#34D399", color: "#ffffff" };  // restant
  }
  return { background: "#E5E7EB", color: "#6B7280" };
}

const LEGEND = [
  { label: "Attente",      style: { background: "#FCD34D" } },
  { label: "Confirmée",   style: { background: "#60A5FA" } },
  { label: "Terminée",    style: { background: "#D1D5DB" } },
  { label: "Consommé",    style: { background: "#A7F3D0" } },
  { label: "Aujourd'hui", style: { background: "#059669" } },
  { label: "Restant",     style: { background: "#34D399" } },
];

function daysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}
function firstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay();
}

export default function ReservationCalendar({ reservations, adSpaces, selectedPackageId }: Props) {
  const today = new Date();
  const [year,  setYear]  = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());

  function prevMonth() {
    if (month === 0) { setMonth(11); setYear(y => y - 1); }
    else setMonth(m => m - 1);
  }
  function nextMonth() {
    if (month === 11) { setMonth(0); setYear(y => y + 1); }
    else setMonth(m => m + 1);
  }

  const days     = daysInMonth(year, month);
  const firstDow = (firstDayOfMonth(year, month) + 6) % 7;
  const DAYS_FR   = ["Lun","Mar","Mer","Jeu","Ven","Sam","Dim"];
  const MONTHS_FR = ["Janvier","Février","Mars","Avril","Mai","Juin","Juillet","Août","Septembre","Octobre","Novembre","Décembre"];

  const filteredReservations = selectedPackageId
    ? reservations.filter((r) =>
        r.ad_space?.name &&
        adSpaces.find((s) => s.documentId === selectedPackageId)?.name === r.ad_space!.name
      )
    : reservations;

  function getReservationsForDay(day: number) {
    const d = new Date(year, month, day);
    return filteredReservations.filter((r) => {
      const s = new Date(r.start_date);
      const e = new Date(r.end_date);
      return s <= d && d <= e && r.booking_status !== "cancelled";
    });
  }

  return (
    <div className="space-y-4">
      {/* Navigation mois */}
      <div className="flex items-center justify-between">
        <button onClick={prevMonth} className="p-2 hover:bg-gray-50 rounded-lg transition-colors">
          <ChevronLeft size={18} className="text-gray-500" />
        </button>
        <h3 className="text-base font-semibold text-[#1d2327]">{MONTHS_FR[month]} {year}</h3>
        <button onClick={nextMonth} className="p-2 hover:bg-gray-50 rounded-lg transition-colors">
          <ChevronRight size={18} className="text-gray-500" />
        </button>
      </div>

      {/* Grille calendrier */}
      <div className="border border-gray-100 rounded-xl overflow-hidden">
        <div className="grid grid-cols-7 border-b border-gray-100 bg-gray-50">
          {DAYS_FR.map((d) => (
            <div key={d} className="py-2 text-center text-[11px] font-semibold text-gray-400 uppercase tracking-wide">
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 bg-white">
          {Array.from({ length: firstDow }).map((_, i) => (
            <div key={`e-${i}`} className="min-h-[80px] border-b border-r border-gray-50 bg-gray-50/50" />
          ))}

          {Array.from({ length: days }).map((_, i) => {
            const day     = i + 1;
            const dayDate = new Date(year, month, day);
            const isToday = today.getFullYear() === year && today.getMonth() === month && today.getDate() === day;
            const dayRes  = getReservationsForDay(day);

            return (
              <div
                key={day}
                className={`min-h-[80px] border-b border-r border-gray-50 p-1 ${isToday ? "bg-blue-50/40" : ""}`}
              >
                <div className={`text-xs mb-1 w-6 h-6 flex items-center justify-center rounded-full font-medium ${
                  isToday ? "bg-[#1d2327] text-white" : "text-gray-400"
                }`}>
                  {day}
                </div>
                <div className="space-y-0.5">
                  {dayRes.slice(0, 3).map((r) => (
                    <Link
                      key={r.documentId}
                      href={`/admin/publicites/reservations/${r.documentId}/modifier`}
                      className="block text-[9px] leading-tight px-1 py-0.5 rounded truncate font-medium"
                      style={getDayStyle(r, dayDate, today)}
                      title={`${r.advertiser?.company_name ?? ""} · ${STATUS_LABEL[r.booking_status] ?? r.booking_status}`}
                    >
                      {r.advertiser?.company_name ?? r.ad_space?.name ?? "Réservation"}
                    </Link>
                  ))}
                  {dayRes.length > 3 && (
                    <div className="text-[9px] text-gray-400 px-1">+{dayRes.length - 3}</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Légende */}
      <div className="flex items-center gap-3 flex-wrap text-[11px] text-gray-400">
        {LEGEND.map(({ label, style }) => (
          <div key={label} className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm inline-block" style={style} />
            {label}
          </div>
        ))}
      </div>
    </div>
  );
}
