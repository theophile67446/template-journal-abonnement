"use client";

/**
 * CT-DOC-SPONSOR-001 §M6.5 — Onglet Statistiques
 * Tableau chiffré vues/clics/CTR (sans dépendance graphe externe)
 * + Jauge benchmark percentile + Top 5 sources + 100 derniers events
 */

import { useState, useEffect, useTransition } from "react";
import { RefreshCw } from "lucide-react";
import { normalizeApiError } from "@/lib/api-error";
import { Postbox, btnSecondary, card, WpNotice } from "./SponsoringUi";

interface DailyPoint {
  date: string;
  pageViews: number;
  outboundClicks: number;
  ctr: number;
  conversionCount: number;
  avgDwellSeconds: number;
}

interface RawEvent {
  eventType: string;
  eventAt: string;
  sessionId?: string;
  payload?: Record<string, unknown>;
}

interface StatsData {
  period: { from: string; to: string };
  daily: DailyPoint[];
  totalPageViews: number;
  totalClicks: number;
  avgCTR: number;
  totalConversions: number;
  topReferrers: { referrer: string; count: number }[];
  rawEvents: RawEvent[];
}

interface BenchmarkData {
  sponsorshipModel: string;
  peerCount: number;
  pageViews: { campaign: number; median: number; percentile: number };
  ctr: { campaign: number; median: number; percentile: number };
}

type Period = "30" | "90" | "365";

function daysAgo(n: number) {
  const d = new Date(); d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}
function todayUTC() { return new Date().toISOString().slice(0, 10); }

function Skeleton({ className }: { className: string }) {
  return <div className={`animate-pulse bg-gray-200 rounded ${className}`} />;
}

// ---------------------------------------------------------------------------
// Jauge percentile simple (0–100 %)
// ---------------------------------------------------------------------------
function PercentileGauge({ value, label }: { value: number; label: string }) {
  const pct = Math.max(0, Math.min(100, value));
  const color = pct >= 75 ? "bg-[#1d2327]" : pct >= 40 ? "bg-gray-600" : "bg-gray-400";
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-gray-500">{label}</span>
        <span className="font-bold text-[#1D2939]">{pct}e percentile</span>
      </div>
      <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="text-[10px] text-gray-400">
        {pct >= 75 ? "Dans le top 25 % des campagnes similaires" :
         pct >= 50 ? "Au-dessus de la médiane" :
         pct >= 25 ? "En-dessous de la médiane" :
         "Dans le quart inférieur"}
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tableau vues/clics/CTR (graphe chiffré en v1)
// ---------------------------------------------------------------------------
function DailyTable({ daily, loading }: { daily: DailyPoint[]; loading: boolean }) {
  if (loading) return (
    <div className="space-y-1">{[...Array(7)].map((_, i) => <Skeleton key={i} className="h-8 w-full" />)}</div>
  );
  if (!daily.length) return <p className="text-sm text-gray-400 py-4">Aucune donnée sur la période.</p>;

  const maxPV = Math.max(...daily.map((d) => d.pageViews), 1);

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-[12px]">
        <thead>
          <tr className="border-b border-gray-100 bg-gray-50/60">
            <th className="text-left px-3 py-2 text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Date</th>
            <th className="text-right px-3 py-2 text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Vues</th>
            <th className="text-right px-3 py-2 text-[11px] font-semibold text-gray-400 uppercase tracking-wide hidden sm:table-cell">Clics</th>
            <th className="text-right px-3 py-2 text-[11px] font-semibold text-gray-400 uppercase tracking-wide hidden md:table-cell">CTR</th>
            <th className="text-right px-3 py-2 text-[11px] font-semibold text-gray-400 uppercase tracking-wide hidden lg:table-cell">Conv.</th>
            <th className="px-3 py-2 hidden xl:table-cell w-32">Tendance</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {[...daily].reverse().map((d) => (
            <tr key={d.date} className="hover:bg-gray-50/50 transition-colors">
              <td className="px-3 py-2 text-gray-600 whitespace-nowrap">
                {new Date(d.date).toLocaleDateString("fr-FR", { day: "2-digit", month: "short" })}
              </td>
              <td className="px-3 py-2 text-right font-medium text-[#1D2939] tabular-nums">{d.pageViews.toLocaleString("fr-FR")}</td>
              <td className="px-3 py-2 text-right text-gray-600 tabular-nums hidden sm:table-cell">{d.outboundClicks}</td>
              <td className="px-3 py-2 text-right hidden md:table-cell">
                <span className="font-medium text-[#1d2327]">{d.ctr.toFixed(2)} %</span>
              </td>
              <td className="px-3 py-2 text-right text-gray-500 tabular-nums hidden lg:table-cell">{d.conversionCount}</td>
              <td className="px-3 py-2 hidden xl:table-cell">
                <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden w-full">
                  <div
                    className="h-full bg-[#1d2327] rounded-full"
                    style={{ width: `${Math.round((d.pageViews / maxPV) * 100)}%` }}
                  />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Composant principal
// ---------------------------------------------------------------------------

export default function StatsTab({
  campaignId,
  campaignStatus,
}: {
  campaignId: string;
  campaignStatus?: string;
}) {
  const [period, setPeriod] = useState<Period>("30");
  const [stats, setStats] = useState<StatsData | null>(null);
  const [benchmark, setBenchmark] = useState<BenchmarkData | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingBench, setLoadingBench] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const trackingActive =
    !campaignStatus || ["active", "boost_ended"].includes(campaignStatus);

  async function fetchStats(p: Period) {
    setLoadingStats(true);
    setStatsError(null);
    const from = daysAgo(Number(p));
    const to = todayUTC();
    try {
      const res = await fetch(`/api/sponsored/campaign/${campaignId}/stats?from=${from}&to=${to}`);
      if (res.ok) {
        setStats(await res.json());
      } else {
        const json = await res.json().catch(() => ({}));
        setStats(null);
        setStatsError(normalizeApiError(json) || "Impossible de charger les statistiques");
      }
    } finally {
      setLoadingStats(false);
    }
  }

  useEffect(() => {
    fetchStats(period);

    setLoadingBench(true);
    fetch(`/api/sponsored/campaign/${campaignId}/benchmark`)
      .then((r) => r.ok ? r.json() : null)
      .then((d) => setBenchmark(d))
      .finally(() => setLoadingBench(false));
  }, [campaignId, period]);

  return (
    <div className="space-y-4">
      {!trackingActive && (
        <WpNotice type="info">
          Cette campagne n&apos;est pas encore active — les vues sur le site ne sont pas comptabilisées
          tant que le statut n&apos;est pas « Active ». Utilisez le bouton « Activer la campagne » sur l&apos;onglet Résumé.
        </WpNotice>
      )}
      {statsError && (
        <WpNotice type="error">{statsError}</WpNotice>
      )}
      <div className="flex items-center justify-end gap-2 flex-wrap">
        {(["30", "90", "365"] as Period[]).map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => startTransition(() => { setPeriod(p); fetchStats(p); })}
            className={`${btnSecondary} ${period === p ? "border-[#1d2327] bg-gray-50" : ""}`}
          >
            {p} jours
          </button>
        ))}
        <button type="button" onClick={() => fetchStats(period)} className={btnSecondary}>
          <RefreshCw size={13} className={loadingStats ? "animate-spin" : ""} />
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: `Vues ${period}j`, value: loadingStats ? "-" : (stats?.totalPageViews ?? 0).toLocaleString("fr-FR") },
          { label: `Clics ${period}j`, value: loadingStats ? "-" : String(stats?.totalClicks ?? 0) },
          { label: "CTR moyen", value: loadingStats ? "-" : `${stats?.avgCTR ?? 0} %` },
          { label: "Conversions", value: loadingStats ? "-" : String(stats?.totalConversions ?? 0) },
        ].map((k) => (
          <div key={k.label} className={`${card} p-3.5`}>
            <p className="text-[11px] text-gray-500 uppercase tracking-wide">{k.label}</p>
            <p className="text-xl font-semibold text-[#1d2327] mt-1 tabular-nums">
              {loadingStats ? <span className="inline-block w-12 h-5 bg-gray-200 rounded animate-pulse" /> : k.value}
            </p>
          </div>
        ))}
      </div>

      <Postbox title="Évolution journalière">
        <DailyTable daily={stats?.daily ?? []} loading={loadingStats} />
      </Postbox>

      <Postbox
        title={`Benchmark — campagnes ${benchmark?.sponsorshipModel ?? "…"}`}
        action={
          !loadingBench && benchmark ? (
            <span className="text-[11px] text-gray-400">
              {benchmark.peerCount} comparée{benchmark.peerCount !== 1 ? "s" : ""}
            </span>
          ) : undefined
        }
      >
        {loadingBench ? (
          <div className="space-y-4">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </div>
        ) : benchmark ? (
          <div className="space-y-5">
            <div className="space-y-1">
              <PercentileGauge value={benchmark.pageViews.percentile} label="Vues" />
              <p className="text-[11px] text-gray-500 pl-1">
                Cette campagne : <strong>{benchmark.pageViews.campaign.toLocaleString("fr-FR")}</strong> vues · Médiane : {benchmark.pageViews.median.toLocaleString("fr-FR")}
              </p>
            </div>
            <div className="space-y-1">
              <PercentileGauge value={benchmark.ctr.percentile} label="CTR" />
              <p className="text-[11px] text-gray-500 pl-1">
                Cette campagne : <strong>{benchmark.ctr.campaign} %</strong> · Médiane : {benchmark.ctr.median} %
              </p>
            </div>
          </div>
        ) : (
          <p className="text-[13px] text-gray-400">Benchmark indisponible (aucune campagne comparable).</p>
        )}
      </Postbox>

      <Postbox title={`Top 5 sources de trafic (${period}j)`}>
        {loadingStats ? (
          <div className="space-y-2">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-7 w-full" />)}</div>
        ) : !stats?.topReferrers?.length ? (
          <p className="text-sm text-gray-400">Aucune source enregistrée.</p>
        ) : (
          <ol className="space-y-2">
            {stats.topReferrers.map((r, i) => (
              <li key={i} className="flex items-center gap-3 text-[13px]">
                <span className="w-5 h-5 rounded bg-gray-100 text-gray-500 text-[11px] font-medium flex items-center justify-center shrink-0">{i + 1}</span>
                <span className="flex-1 font-mono text-[12px] text-[#1d2327] truncate">{r.referrer}</span>
                <span className="tabular-nums text-[12px] text-gray-500 shrink-0">{r.count} visites</span>
              </li>
            ))}
          </ol>
        )}
      </Postbox>

      <Postbox title="100 derniers événements">
        {loadingStats ? (
          <div className="space-y-1">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-7 w-full" />)}</div>
        ) : !stats?.rawEvents?.length ? (
          <p className="text-[13px] text-gray-400">Aucun événement enregistré.</p>
        ) : (
          <div className="overflow-x-auto max-h-80 overflow-y-auto -mx-5 px-5">
            <table className="w-full text-[12px]">
              <thead className="sticky top-0 bg-gray-50/95">
                <tr className="border-b border-gray-100">
                  <th className="text-left px-3 py-2 text-[11px] text-gray-400 font-semibold uppercase tracking-wide">Type</th>
                  <th className="text-left px-3 py-2 text-[11px] text-gray-400 font-semibold uppercase tracking-wide">Date/heure</th>
                  <th className="text-left px-3 py-2 text-[11px] text-gray-400 font-semibold uppercase tracking-wide hidden md:table-cell">Session</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {stats.rawEvents.map((e, i) => (
                  <tr key={i} className="hover:bg-gray-50/50">
                    <td className="px-3 py-2">
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-gray-100 text-gray-600">
                        {e.eventType}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-gray-500 whitespace-nowrap">
                      {new Date(e.eventAt).toLocaleString("fr-FR")}
                    </td>
                    <td className="px-3 py-2 text-gray-400 font-mono text-[11px] hidden md:table-cell">
                      {e.sessionId?.slice(0, 8) ?? "-"}…
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Postbox>
    </div>
  );
}
