"use client";

import { useState, useEffect, useTransition } from "react";
import {
  Eye, MousePointerClick, TrendingUp, Target, RefreshCw, Activity,
} from "lucide-react";
import KpiCard from "./KpiCard";
import AlertsBanner from "./AlertsBanner";
import { Postbox, btnSecondary, WpNotice } from "./SponsoringUi";

interface DashboardData {
  period: { from: string; to: string };
  statusCount: Record<string, number>;
  totalPageViews: number;
  totalClicks: number;
  avgCTR: number;
  totalConversions: number;
  topArticles: { title: string; slug?: string; pageViews: number }[];
  topAdvertisers: { documentId: string; name: string; pageViews: number; avgCTR: number }[];
  topReferrers: { referrer: string; count: number }[];
  expiringCampaigns: { documentId: string; articleTitle: string; endAt: string }[];
  alerts: { action: string; campaignDocumentId?: string; executedAt: string }[];
  revenue: { total: number; byModel: Record<string, number> };
}

type Period = "7" | "30" | "90";

const STATUS_LABELS: Record<string, string> = {
  draft: "Brouillon",
  scheduled: "Planifiée",
  active: "Active",
  boost_ended: "Boost exp.",
  completed: "Terminée",
  cancelled: "Annulée",
};

function fmt(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)} M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)} k`;
  return String(n);
}

function fmtXAF(n: number): string {
  return n.toLocaleString("fr-FR") + " XAF";
}

function daysAgo(days: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

function todayUTC(): string {
  return new Date().toISOString().slice(0, 10);
}

function Skeleton({ className }: { className: string }) {
  return <div className={`animate-pulse bg-gray-200 rounded ${className}`} />;
}

export default function DashboardKPI() {
  const [period, setPeriod] = useState<Period>("30");
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  async function fetchData(p: Period) {
    setLoading(true);
    setError(null);
    const from = daysAgo(Number(p));
    const to = todayUTC();
    try {
      const res = await fetch(`/api/sponsored/dashboard?from=${from}&to=${to}`);
      if (!res.ok) throw new Error(`Erreur serveur ${res.status}`);
      setData(await res.json());
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur inconnue");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchData(period); }, [period]);

  const d = data;
  const totalActiveCampaigns =
    (d?.statusCount.active ?? 0) + (d?.statusCount.boost_ended ?? 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end gap-2 flex-wrap">
        {(["7", "30", "90"] as Period[]).map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => startTransition(() => setPeriod(p))}
            className={`${btnSecondary} ${period === p ? "border-[#1d2327] bg-gray-50" : ""}`}
          >
            {p} jours
          </button>
        ))}
        <button
          type="button"
          onClick={() => fetchData(period)}
          className={btnSecondary}
          title="Rafraîchir"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
        </button>
      </div>

      {error && <WpNotice type="error">{error}</WpNotice>}

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <KpiCard
          label="Campagnes actives"
          value={loading ? "-" : String(totalActiveCampaigns)}
          sub={loading ? undefined : `${d?.statusCount.scheduled ?? 0} planifiée(s)`}
          icon={Activity}
          loading={loading}
        />
        <KpiCard label={`Vues ${period}j`} value={loading ? "-" : fmt(d?.totalPageViews ?? 0)} icon={Eye} loading={loading} />
        <KpiCard label={`Clics ${period}j`} value={loading ? "-" : fmt(d?.totalClicks ?? 0)} icon={MousePointerClick} loading={loading} />
        <KpiCard
          label={`CTR moyen ${period}j`}
          value={loading ? "-" : `${d?.avgCTR ?? 0} %`}
          sub={loading ? undefined : "clics / vues × 100"}
          icon={TrendingUp}
          loading={loading}
        />
        <KpiCard
          label={`Conversions ${period}j`}
          value={loading ? "-" : fmt(d?.totalConversions ?? 0)}
          sub={loading ? undefined : "clics vers URL objectif"}
          icon={Target}
          loading={loading}
        />
      </div>

      {!loading && d && Object.keys(d.statusCount).length > 0 && (
        <Postbox title="Répartition par statut">
          <div className="flex flex-wrap gap-2">
            {Object.entries(d.statusCount).map(([status, count]) => (
              <span
                key={status}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[12px] font-medium bg-gray-100 text-[#1d2327]"
              >
                {STATUS_LABELS[status] ?? status}
                <span className="tabular-nums font-semibold">{count}</span>
              </span>
            ))}
          </div>
        </Postbox>
      )}
      {loading && (
        <Postbox title="Répartition par statut">
          <Skeleton className="h-7 w-full max-w-md" />
        </Postbox>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Postbox title="Top 5 articles">
          {loading ? (
            <div className="space-y-2">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-8 w-full" />)}</div>
          ) : (
            <ol className="space-y-2">
              {(d?.topArticles ?? []).map((a, i) => (
                <li key={i} className="flex items-center gap-2 text-[13px]">
                  <span className="w-5 h-5 rounded bg-gray-100 text-gray-500 text-[11px] font-medium flex items-center justify-center shrink-0">
                    {i + 1}
                  </span>
                  <span className="flex-1 truncate text-[#1d2327]">{a.title}</span>
                  <span className="tabular-nums text-[12px] text-gray-500 shrink-0">{fmt(a.pageViews)} vues</span>
                </li>
              ))}
              {!d?.topArticles?.length && <p className="text-[13px] text-gray-400">Aucune donnée</p>}
            </ol>
          )}
        </Postbox>

        <Postbox title="Top 5 annonceurs">
          {loading ? (
            <div className="space-y-2">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-8 w-full" />)}</div>
          ) : (
            <ol className="space-y-2">
              {(d?.topAdvertisers ?? []).map((a, i) => (
                <li key={i} className="flex items-center gap-2 text-[13px]">
                  <span className="w-5 h-5 rounded bg-gray-100 text-gray-500 text-[11px] font-medium flex items-center justify-center shrink-0">
                    {i + 1}
                  </span>
                  <span className="flex-1 truncate text-[#1d2327]">{a.name}</span>
                  <span className="text-[12px] text-gray-500 shrink-0">
                    {fmt(a.pageViews)}v · {a.avgCTR}%
                  </span>
                </li>
              ))}
              {!d?.topAdvertisers?.length && <p className="text-[13px] text-gray-400">Aucune donnée</p>}
            </ol>
          )}
        </Postbox>

        <Postbox title="Top 5 sources de trafic">
          {loading ? (
            <div className="space-y-2">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-8 w-full" />)}</div>
          ) : (
            <ol className="space-y-2">
              {(d?.topReferrers ?? []).map((r, i) => (
                <li key={i} className="flex items-center gap-2 text-[13px]">
                  <span className="w-5 h-5 rounded bg-gray-100 text-gray-500 text-[11px] font-medium flex items-center justify-center shrink-0">
                    {i + 1}
                  </span>
                  <span className="flex-1 truncate text-[#1d2327] font-mono text-[12px]">{r.referrer}</span>
                  <span className="tabular-nums text-[12px] text-gray-500 shrink-0">{r.count}</span>
                </li>
              ))}
              {!d?.topReferrers?.length && <p className="text-[13px] text-gray-400">Aucune source enregistrée</p>}
            </ol>
          )}
        </Postbox>
      </div>

      {loading ? (
        <Postbox title="Revenus période">
          <Skeleton className="h-8 w-48" />
        </Postbox>
      ) : d && (
        <Postbox title="Revenus période (campagnes actives et terminées)">
          <p className="text-2xl font-semibold text-[#1d2327] tabular-nums">{fmtXAF(d.revenue.total)}</p>
          {Object.keys(d.revenue.byModel).length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {Object.entries(d.revenue.byModel).map(([model, amount]) => (
                <span key={model} className="text-[12px] px-2 py-1 bg-gray-100 rounded-md text-gray-600">
                  {model} : <strong className="text-[#1d2327]">{fmtXAF(amount)}</strong>
                </span>
              ))}
            </div>
          )}
        </Postbox>
      )}

      {!loading && d && <AlertsBanner alerts={d.alerts} expiringCampaigns={d.expiringCampaigns} />}
      {loading && (
        <Postbox title="Expirations et alertes">
          <Skeleton className="h-16 w-full" />
        </Postbox>
      )}
    </div>
  );
}
