"use client";

import { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { Eye, MousePointerClick, Users, TrendingUp, RefreshCw, ArrowLeft } from "lucide-react";
import { Postbox, btnSecondary, WpNotice } from "@/components/pages/sponsored/SponsoringUi";
import { Badge } from "@/components/CrudPage";

type Period = "7" | "30" | "90" | "365";

const STATUS_LABEL: Record<string, string> = {
  pending: "En attente",
  confirmed: "Confirmée",
  active: "Active",
  completed: "Terminée",
  cancelled: "Annulée",
};

const STATUS_COLOR: Record<string, "green" | "blue" | "gray" | "yellow"> = {
  pending: "yellow",
  confirmed: "blue",
  active: "green",
  completed: "gray",
  cancelled: "gray",
};

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit", month: "short" });
}

function fmtShort(d?: string) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
}

function periodToFrom(period: Period): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - parseInt(period, 10));
  return d.toISOString().slice(0, 10);
}

export default function ReservationStatsPanel({ reservationId }: { reservationId: string }) {
  const [period, setPeriod] = useState<Period>("30");
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [, startTransition] = useTransition();

  async function fetchStats(p: Period) {
    setLoading(true);
    setError("");
    const from = periodToFrom(p);
    const to = new Date().toISOString().slice(0, 10);
    try {
      const res = await fetch(
        `/api/publicites/statistics/${encodeURIComponent(reservationId)}?from=${from}&to=${to}`
      );
      if (!res.ok) throw new Error(`${res.status}`);
      setData(await res.json());
    } catch {
      setError("Impossible de charger les statistiques de cette publicité.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchStats(period);
  }, [period, reservationId]);

  const r = data?.reservation;
  const t = data?.totals;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <Link href="/admin/publicites/reservations" className={`${btnSecondary} gap-2`}>
          <ArrowLeft size={14} />
          Retour aux réservations
        </Link>
        <div className="flex items-center gap-2">
          {(["7", "30", "90", "365"] as Period[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => startTransition(() => setPeriod(p))}
              className={`${btnSecondary} ${period === p ? "border-[#1d2327] bg-gray-50" : ""}`}
            >
              {p} jours
            </button>
          ))}
          <button type="button" onClick={() => fetchStats(period)} className={btnSecondary}>
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {error && <WpNotice type="error">{error}</WpNotice>}

      {r && (
        <div className="bg-white border border-gray-100 rounded-xl p-5 shadow-[0_1px_2px_rgba(0,0,0,.04)]">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h2 className="text-base font-semibold text-[#1d2327]">
                {r.headline || "Publicité sans titre"}
              </h2>
              <p className="text-[13px] text-gray-500 mt-1">
                {r.advertiser?.company_name ?? "—"} · {r.ad_space?.name ?? "—"}
              </p>
              <p className="text-[12px] text-gray-400 mt-1">
                {fmtShort(r.start_date)} → {fmtShort(r.end_date)}
              </p>
            </div>
            <Badge color={STATUS_COLOR[r.booking_status ?? ""] ?? "gray"}>
              {STATUS_LABEL[r.booking_status ?? ""] ?? r.booking_status}
            </Badge>
          </div>
        </div>
      )}

      {t && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: "Impressions", value: t.impressions?.toLocaleString("fr-FR") ?? t.totalImpressions?.toLocaleString("fr-FR"), icon: Eye },
              { label: "Clics", value: t.clicks?.toLocaleString("fr-FR") ?? t.totalClicks?.toLocaleString("fr-FR"), icon: MousePointerClick },
              { label: "CTR", value: `${t.ctr ?? t.avgCTR ?? 0} %`, icon: TrendingUp },
              { label: "Sessions", value: (t.uniqueSessions ?? 0).toLocaleString("fr-FR"), icon: Users },
            ].map((k) => (
              <div key={k.label} className="bg-white border border-gray-100 rounded-xl p-4">
                <div className="flex items-center gap-2 text-gray-500 mb-1">
                  <k.icon size={14} />
                  <span className="text-[11px] uppercase tracking-wide">{k.label}</span>
                </div>
                <p className="text-xl font-semibold tabular-nums">{k.value}</p>
              </div>
            ))}
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            <Postbox title="Évolution">
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={(data.dailySeries ?? []).map((d: any) => ({ ...d, label: fmtDate(d.date) }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="impressions" name="Impressions" fill="#646970" />
                    <Line type="monotone" dataKey="clicks" name="Clics" stroke="#0A8A43" strokeWidth={2} dot={false} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </Postbox>

            <Postbox title="CTR journalier">
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={(data.dailySeries ?? []).map((d: any) => ({ ...d, label: fmtDate(d.date) }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Area type="monotone" dataKey="ctr" name="CTR %" stroke="#1d2327" fill="#1d232720" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Postbox>
          </div>

          {data.topReferrers?.length > 0 && (
            <Postbox title="Principales sources de trafic">
              <ul className="space-y-2 text-[13px]">
                {data.topReferrers.map((ref: { referrer: string; count: number }) => (
                  <li key={ref.referrer} className="flex justify-between gap-4 border-b border-gray-50 pb-2">
                    <span className="text-gray-600 truncate">{ref.referrer || "Direct"}</span>
                    <span className="font-semibold tabular-nums shrink-0">{ref.count}</span>
                  </li>
                ))}
              </ul>
            </Postbox>
          )}
        </>
      )}
    </div>
  );
}
