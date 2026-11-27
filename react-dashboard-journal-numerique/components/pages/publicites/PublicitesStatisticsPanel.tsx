"use client";

import { useState, useEffect, useTransition, useRef, useCallback } from "react";
import Link from "next/link";
import {
  ResponsiveContainer,
  ComposedChart,
  BarChart,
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
import {
  Eye, MousePointerClick, Users, TrendingUp, RefreshCw, Banknote,
  Megaphone, Filter, X, Download, FileText, FileSpreadsheet, ChevronDown,
} from "lucide-react";
import { Postbox, btnSecondary, WpNotice } from "@/components/pages/sponsored/SponsoringUi";

type Period = "7" | "30" | "90" | "365";

interface EspaceOption { key: string; label: string }
interface AnnonceurOption { label: string }

interface StatsData {
  period: { from: string; to: string };
  filters: { espace: string; annonceur: string };
  filterOptions: { espaces: EspaceOption[]; annonceurs: AnnonceurOption[] };
  totals: {
    totalImpressions: number;
    totalClicks: number;
    uniqueSessions: number;
    avgCTR: number;
    eventsCollected: number;
    totalReservations: number;
    activeReservations: number;
    totalRevenue: number;
  };
  dailySeries: { date: string; impressions: number; clicks: number; ctr: number; uniqueSessions: number }[];
  hourlyActivity: { hour: number; events: number }[];
  topReservations: {
    documentId: string;
    headline: string;
    advertiserName: string;
    placement: string;
    impressions: number;
    clicks: number;
    ctr: number;
  }[];
  topPlacements: { placementKey: string; impressions: number; clicks: number; ctr: number }[];
  topAdvertisers: { name: string; impressions: number; clicks: number; ctr: number }[];
  topReferrers: { referrer: string; count: number }[];
  statusCount: Record<string, number>;
}

const STATUS_LABEL: Record<string, string> = {
  pending: "En attente",
  confirmed: "Confirmees",
  active: "Actives",
  completed: "Terminees",
  cancelled: "Annulees",
};

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit", month: "short" });
}

function periodToFrom(period: Period): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - parseInt(period, 10));
  return d.toISOString().slice(0, 10);
}

function Kpi({ label, value, icon: Icon }: { label: string; value: string | number; icon: React.ElementType }) {
  return (
    <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-[0_1px_2px_rgba(0,0,0,.04)]">
      <div className="flex items-center gap-2 text-gray-500 mb-1">
        <Icon size={14} />
        <span className="text-[11px] uppercase tracking-wide font-medium">{label}</span>
      </div>
      <p className="text-xl font-semibold text-[#1d2327] tabular-nums">{value}</p>
    </div>
  );
}

function Select({
  value,
  onChange,
  options,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder: string;
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="appearance-none h-8 pl-3 pr-8 text-[12px] bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#1d2327] w-full"
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
    </div>
  );
}

function ExportMenu({
  onExportCsv,
  onExportPdf,
  loading,
}: {
  onExportCsv: () => void;
  onExportPdf: () => void;
  loading: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={loading}
        className={`${btnSecondary} flex items-center gap-1.5`}
      >
        <Download size={13} />
        Exporter
        <ChevronDown size={11} />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 z-50 bg-white border border-gray-200 rounded-xl shadow-lg py-1 min-w-[170px]">
          <button
            type="button"
            onClick={() => { setOpen(false); onExportCsv(); }}
            className="w-full flex items-center gap-2.5 px-4 py-2.5 text-[12px] text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <FileSpreadsheet size={14} className="text-green-600" />
            Exporter en CSV
          </button>
          <button
            type="button"
            onClick={() => { setOpen(false); onExportPdf(); }}
            className="w-full flex items-center gap-2.5 px-4 py-2.5 text-[12px] text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <FileText size={14} className="text-red-500" />
            Exporter en PDF
          </button>
        </div>
      )}
    </div>
  );
}

export default function PublicitesStatisticsPanel() {
  const [period, setPeriod] = useState<Period>("30");
  const [filterEspace, setFilterEspace] = useState("");
  const [filterAnnonceur, setFilterAnnonceur] = useState("");
  const [data, setData] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);
  const [, startTransition] = useTransition();

  const buildQueryString = useCallback((p: Period, espace: string, annonceur: string) => {
    const from = periodToFrom(p);
    const to = new Date().toISOString().slice(0, 10);
    let qs = `from=${from}&to=${to}`;
    if (espace) qs += `&espace=${encodeURIComponent(espace)}`;
    if (annonceur) qs += `&annonceur=${encodeURIComponent(annonceur)}`;
    return qs;
  }, []);

  const fetchStats = useCallback(async (p: Period, espace: string, annonceur: string) => {
    setLoading(true);
    setError("");
    const qs = buildQueryString(p, espace, annonceur);
    try {
      const res = await fetch(`/api/publicites/statistics?${qs}`);
      if (!res.ok) throw new Error(`${res.status}`);
      setData(await res.json());
    } catch {
      setError("Impossible de charger les statistiques publicitaires.");
    } finally {
      setLoading(false);
    }
  }, [buildQueryString]);

  useEffect(() => {
    fetchStats(period, filterEspace, filterAnnonceur);
  }, [period, filterEspace, filterAnnonceur, fetchStats]);

  function handleExportCsv() {
    setExporting(true);
    const qs = buildQueryString(period, filterEspace, filterAnnonceur) + "&section=all";
    const link = document.createElement("a");
    link.href = `/api/publicites/statistics/export?${qs}`;
    link.download = "";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => setExporting(false), 1500);
  }

  function handleExportPdf() {
    const t = data?.totals;
    if (!t) return;

    const from = data.period.from;
    const to = data.period.to;
    const filters = [
      filterEspace ? `Espace : ${filterEspace}` : "",
      filterAnnonceur ? `Annonceur : ${filterAnnonceur}` : "",
    ].filter(Boolean).join(" | ");

    const rows = (items: { name?: string; headline?: string; advertiserName?: string; placement?: string; placementKey?: string; impressions: number; clicks: number; ctr: number }[], cols: string[][]) =>
      items.map((r) => `<tr>${cols.map((c) => {
        if (c[0] === "name") return `<td>${r.name ?? r.headline ?? ""}</td>`;
        if (c[0] === "adv") return `<td>${r.advertiserName ?? ""}</td>`;
        if (c[0] === "placement") return `<td>${r.placement ?? r.placementKey ?? ""}</td>`;
        if (c[0] === "impressions") return `<td class="num">${r.impressions.toLocaleString("fr-FR")}</td>`;
        if (c[0] === "clicks") return `<td class="num">${r.clicks.toLocaleString("fr-FR")}</td>`;
        if (c[0] === "ctr") return `<td class="num">${r.ctr} %</td>`;
        return "<td></td>";
      }).join("")}</tr>`).join("");

    const html = `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8"/>
<title>Statistiques publicitaires</title>
<style>
  body { font-family: Arial, sans-serif; font-size: 12px; color: #1d2327; margin: 24px; }
  h1 { font-size: 18px; margin-bottom: 4px; }
  .sub { color: #667085; font-size: 11px; margin-bottom: 20px; }
  .kpis { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 24px; }
  .kpi { border: 1px solid #e5e7eb; border-radius: 8px; padding: 12px 16px; min-width: 130px; }
  .kpi .label { font-size: 10px; text-transform: uppercase; color: #667085; margin-bottom: 4px; }
  .kpi .val { font-size: 20px; font-weight: 600; }
  h2 { font-size: 13px; font-weight: 700; margin: 20px 0 8px; border-bottom: 1px solid #e5e7eb; padding-bottom: 4px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
  th { text-align: left; font-size: 10px; text-transform: uppercase; color: #667085; border-bottom: 1px solid #e5e7eb; padding: 6px 8px; }
  td { border-bottom: 1px solid #f3f4f6; padding: 6px 8px; font-size: 11px; }
  .num { text-align: right; font-variant-numeric: tabular-nums; }
  @media print { body { margin: 10px; } }
</style>
</head>
<body>
<h1>Statistiques publicitaires</h1>
<p class="sub">Periode : ${from} au ${to}${filters ? ` &nbsp;|&nbsp; ${filters}` : ""} &nbsp;|&nbsp; Genere le ${new Date().toLocaleString("fr-FR")}</p>

<div class="kpis">
  <div class="kpi"><div class="label">Impressions</div><div class="val">${t.totalImpressions.toLocaleString("fr-FR")}</div></div>
  <div class="kpi"><div class="label">Clics</div><div class="val">${t.totalClicks.toLocaleString("fr-FR")}</div></div>
  <div class="kpi"><div class="label">CTR moyen</div><div class="val">${t.avgCTR} %</div></div>
  <div class="kpi"><div class="label">Sessions uniques</div><div class="val">${t.uniqueSessions.toLocaleString("fr-FR")}</div></div>
  <div class="kpi"><div class="label">Reservations actives</div><div class="val">${t.activeReservations}</div></div>
  <div class="kpi"><div class="label">Revenus</div><div class="val">${Math.round(t.totalRevenue).toLocaleString("fr-FR")} FCFA</div></div>
</div>

<h2>Top publicites (reservations)</h2>
<table>
  <thead><tr><th>Publicite</th><th>Annonceur</th><th>Espace</th><th class="num">Impressions</th><th class="num">Clics</th><th class="num">CTR</th></tr></thead>
  <tbody>${rows(data?.topReservations ?? [], [["name"], ["adv"], ["placement"], ["impressions"], ["clicks"], ["ctr"]])}</tbody>
</table>

<h2>Performance par espace</h2>
<table>
  <thead><tr><th>Espace</th><th class="num">Impressions</th><th class="num">Clics</th><th class="num">CTR</th></tr></thead>
  <tbody>${rows(data?.topPlacements ?? [], [["placement"], ["impressions"], ["clicks"], ["ctr"]])}</tbody>
</table>

<h2>Top annonceurs</h2>
<table>
  <thead><tr><th>Annonceur</th><th class="num">Impressions</th><th class="num">Clics</th><th class="num">CTR</th></tr></thead>
  <tbody>${rows(data?.topAdvertisers ?? [], [["name"], ["impressions"], ["clicks"], ["ctr"]])}</tbody>
</table>
</body>
</html>`;

    const win = window.open("", "_blank");
    if (!win) return;
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => { win.print(); }, 400);
  }

  const t = data?.totals;
  const activeFilters = [filterEspace, filterAnnonceur].filter(Boolean);

  const espaceOptions = (data?.filterOptions?.espaces ?? []).map((e) => ({ value: e.key, label: e.label }));
  const annonceurOptions = (data?.filterOptions?.annonceurs ?? []).map((a) => ({ value: a.label, label: a.label }));

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white border border-gray-100 rounded-xl p-3 shadow-[0_1px_2px_rgba(0,0,0,.04)]">
        <div className="flex flex-wrap items-center gap-3">
          {/* Periode */}
          <div className="flex items-center gap-1">
            {(["7", "30", "90", "365"] as Period[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => startTransition(() => setPeriod(p))}
                className={`${btnSecondary} ${period === p ? "border-[#1d2327] bg-gray-50 font-semibold" : ""}`}
              >
                {p}j
              </button>
            ))}
          </div>

          <div className="w-px h-5 bg-gray-200 hidden sm:block" />

          {/* Filtres */}
          <div className="flex items-center gap-2 flex-1 min-w-0 flex-wrap">
            <Filter size={13} className="text-gray-400 shrink-0" />
            <div className="w-44">
              <Select
                value={filterEspace}
                onChange={setFilterEspace}
                placeholder="Tous les espaces"
                options={espaceOptions}
              />
            </div>
            <div className="w-44">
              <Select
                value={filterAnnonceur}
                onChange={setFilterAnnonceur}
                placeholder="Tous les annonceurs"
                options={annonceurOptions}
              />
            </div>
            {activeFilters.length > 0 && (
              <button
                type="button"
                onClick={() => { setFilterEspace(""); setFilterAnnonceur(""); }}
                className="flex items-center gap-1 text-[11px] text-gray-500 hover:text-red-500 transition-colors"
              >
                <X size={12} /> Effacer filtres
              </button>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 ml-auto">
            <ExportMenu
              onExportCsv={handleExportCsv}
              onExportPdf={handleExportPdf}
              loading={exporting}
            />
            <button
              type="button"
              onClick={() => fetchStats(period, filterEspace, filterAnnonceur)}
              className={btnSecondary}
              title="Rafraichir"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        </div>

        {/* Badges filtres actifs */}
        {activeFilters.length > 0 && (
          <div className="flex items-center gap-2 mt-2 pt-2 border-t border-gray-50 flex-wrap">
            <span className="text-[11px] text-gray-400">Filtres actifs :</span>
            {filterEspace && (
              <span className="inline-flex items-center gap-1 text-[11px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">
                Espace : {filterEspace}
                <button onClick={() => setFilterEspace("")}><X size={10} /></button>
              </span>
            )}
            {filterAnnonceur && (
              <span className="inline-flex items-center gap-1 text-[11px] bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full">
                Annonceur : {filterAnnonceur}
                <button onClick={() => setFilterAnnonceur("")}><X size={10} /></button>
              </span>
            )}
          </div>
        )}
      </div>

      {error && <WpNotice type="error">{error}</WpNotice>}

      {loading && !data && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-24 bg-gray-100 rounded-xl animate-pulse" />
          ))}
        </div>
      )}

      {t && (
        <div className={loading ? "opacity-60 pointer-events-none" : ""}>
          {/* KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-8 gap-3">
            <Kpi label={`Impressions ${period}j`} value={t.totalImpressions.toLocaleString("fr-FR")} icon={Eye} />
            <Kpi label={`Clics ${period}j`} value={t.totalClicks.toLocaleString("fr-FR")} icon={MousePointerClick} />
            <Kpi label="CTR moyen" value={`${t.avgCTR} %`} icon={TrendingUp} />
            <Kpi label="Sessions uniques" value={t.uniqueSessions.toLocaleString("fr-FR")} icon={Users} />
            <Kpi label="Reservations actives" value={t.activeReservations} icon={Megaphone} />
            <Kpi label="Total reservations" value={t.totalReservations} icon={Megaphone} />
            <Kpi label="Revenus (campagnes)" value={`${Math.round(t.totalRevenue).toLocaleString("fr-FR")} FCFA`} icon={Banknote} />
            <Kpi label="Evenements" value={t.eventsCollected.toLocaleString("fr-FR")} icon={Eye} />
          </div>

          {/* Graphiques */}
          <div className="grid lg:grid-cols-2 gap-4 mt-4">
            <Postbox title="Evolution impressions / clics">
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={data.dailySeries.map((d) => ({ ...d, label: fmtDate(d.date) }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="impressions" name="Impressions" fill="#646970" radius={[2, 2, 0, 0]} />
                    <Line type="monotone" dataKey="clicks" name="Clics" stroke="#0A8A43" strokeWidth={2} dot={false} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </Postbox>

            <Postbox title="CTR journalier (%)">
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.dailySeries.map((d) => ({ ...d, label: fmtDate(d.date) }))}>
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

          <div className="grid lg:grid-cols-2 gap-4">
            <Postbox title="Activite horaire">
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.hourlyActivity}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="hour" tick={{ fontSize: 10 }} tickFormatter={(h) => `${h}h`} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip labelFormatter={(h) => `${h}h`} />
                    <Bar dataKey="events" name="Evenements" fill="#1d2327" radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Postbox>

            <Postbox title="Reservations par statut">
              <ul className="space-y-2 text-[13px]">
                {Object.entries(data.statusCount).map(([status, count]) => (
                  <li key={status} className="flex justify-between border-b border-gray-50 pb-2">
                    <span className="text-gray-600">{STATUS_LABEL[status] ?? status}</span>
                    <span className="font-semibold tabular-nums">{count}</span>
                  </li>
                ))}
              </ul>
            </Postbox>
          </div>

          {/* Top réservations */}
          <Postbox title={`Top publicites (reservations)${filterAnnonceur ? ` - ${filterAnnonceur}` : ""}${filterEspace ? ` - ${filterEspace}` : ""}`}>
            <div className="overflow-x-auto">
              <table className="w-full text-[12px]">
                <thead>
                  <tr className="border-b border-gray-100 text-left text-[11px] text-gray-400 uppercase">
                    <th className="py-2 pr-3">Publicite</th>
                    <th className="py-2 pr-3">Annonceur</th>
                    <th className="py-2 pr-3">Espace</th>
                    <th className="py-2 pr-3 text-right">Impressions</th>
                    <th className="py-2 pr-3 text-right">Clics</th>
                    <th className="py-2 text-right">CTR</th>
                  </tr>
                </thead>
                <tbody>
                  {data.topReservations.length === 0 && (
                    <tr><td colSpan={6} className="py-6 text-center text-gray-400">Aucune donnee sur la periode</td></tr>
                  )}
                  {data.topReservations.map((r) => (
                    <tr key={r.documentId} className="border-b border-gray-50 hover:bg-gray-50/50">
                      <td className="py-2.5 pr-3">
                        <Link
                          href={`/admin/publicites/reservations/${r.documentId}/statistiques`}
                          className="font-medium text-[#1d2327] hover:underline"
                        >
                          {r.headline || r.placement || r.documentId}
                        </Link>
                      </td>
                      <td className="py-2.5 pr-3 text-gray-500">{r.advertiserName}</td>
                      <td className="py-2.5 pr-3 text-gray-400 text-[11px] font-mono">{r.placement}</td>
                      <td className="py-2.5 pr-3 text-right tabular-nums">{r.impressions.toLocaleString("fr-FR")}</td>
                      <td className="py-2.5 pr-3 text-right tabular-nums">{r.clicks.toLocaleString("fr-FR")}</td>
                      <td className="py-2.5 text-right tabular-nums">{r.ctr} %</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Postbox>

          {/* Espaces + Annonceurs */}
          <div className="grid lg:grid-cols-2 gap-4">
            <Postbox title="Performance par espace">
              <div className="overflow-x-auto">
                <table className="w-full text-[12px]">
                  <thead>
                    <tr className="border-b border-gray-100 text-left text-[11px] text-gray-400 uppercase">
                      <th className="py-2 pr-3">Espace</th>
                      <th className="py-2 pr-3 text-right">Impressions</th>
                      <th className="py-2 pr-3 text-right">Clics</th>
                      <th className="py-2 text-right">CTR</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.topPlacements.length === 0 && (
                      <tr><td colSpan={4} className="py-4 text-center text-gray-400">Aucune donnee</td></tr>
                    )}
                    {data.topPlacements.map((p) => (
                      <tr
                        key={p.placementKey}
                        className={`border-b border-gray-50 ${filterEspace === p.placementKey ? "bg-blue-50/50" : ""}`}
                      >
                        <td className="py-2 pr-3">
                          <button
                            type="button"
                            onClick={() => setFilterEspace(filterEspace === p.placementKey ? "" : p.placementKey)}
                            className="font-mono text-[11px] text-[#1d2327] hover:text-blue-600 hover:underline text-left"
                            title="Filtrer par cet espace"
                          >
                            {p.placementKey}
                          </button>
                        </td>
                        <td className="py-2 pr-3 text-right tabular-nums">{p.impressions.toLocaleString("fr-FR")}</td>
                        <td className="py-2 pr-3 text-right tabular-nums">{p.clicks.toLocaleString("fr-FR")}</td>
                        <td className="py-2 text-right tabular-nums">{p.ctr} %</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Postbox>

            <Postbox title="Top annonceurs">
              <div className="overflow-x-auto">
                <table className="w-full text-[12px]">
                  <thead>
                    <tr className="border-b border-gray-100 text-left text-[11px] text-gray-400 uppercase">
                      <th className="py-2 pr-3">Annonceur</th>
                      <th className="py-2 pr-3 text-right">Impressions</th>
                      <th className="py-2 pr-3 text-right">Clics</th>
                      <th className="py-2 text-right">CTR</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.topAdvertisers.length === 0 && (
                      <tr><td colSpan={4} className="py-4 text-center text-gray-400">Aucune donnee</td></tr>
                    )}
                    {data.topAdvertisers.map((a) => (
                      <tr
                        key={a.name}
                        className={`border-b border-gray-50 ${filterAnnonceur === a.name ? "bg-purple-50/50" : ""}`}
                      >
                        <td className="py-2 pr-3">
                          <button
                            type="button"
                            onClick={() => setFilterAnnonceur(filterAnnonceur === a.name ? "" : a.name)}
                            className="font-medium text-[#1d2327] hover:text-purple-600 hover:underline text-left"
                            title="Filtrer par cet annonceur"
                          >
                            {a.name}
                          </button>
                        </td>
                        <td className="py-2 pr-3 text-right tabular-nums">{a.impressions.toLocaleString("fr-FR")}</td>
                        <td className="py-2 pr-3 text-right tabular-nums">{a.clicks.toLocaleString("fr-FR")}</td>
                        <td className="py-2 text-right tabular-nums">{a.ctr} %</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Postbox>
          </div>

          {/* Top referrers */}
          {data.topReferrers.length > 0 && (
            <Postbox title="Sources de trafic">
              <div className="overflow-x-auto">
                <table className="w-full text-[12px]">
                  <thead>
                    <tr className="border-b border-gray-100 text-left text-[11px] text-gray-400 uppercase">
                      <th className="py-2 pr-3">Source</th>
                      <th className="py-2 text-right">Evenements</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.topReferrers.map((r) => (
                      <tr key={r.referrer} className="border-b border-gray-50">
                        <td className="py-2 pr-3 text-[11px] font-mono text-gray-600 truncate max-w-[300px]">{r.referrer}</td>
                        <td className="py-2 text-right tabular-nums font-medium">{r.count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Postbox>
          )}
        </div>
      )}
    </div>
  );
}
