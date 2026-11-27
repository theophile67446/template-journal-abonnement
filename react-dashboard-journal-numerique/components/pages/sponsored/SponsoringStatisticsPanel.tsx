"use client";

import { useState, useEffect, useTransition, useRef, useCallback } from "react";
import Link from "next/link";
import {
  ResponsiveContainer,
  ComposedChart,
  LineChart,
  Line,
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import {
  Eye, MousePointerClick, Users, BookOpen, Target, TrendingUp,
  Clock, RefreshCw, Banknote, ChevronDown, Search, X, Building2,
} from "lucide-react";
import { MODEL_META, type SponsorshipModel } from "@/lib/sponsored/model-config";
import { Postbox, btnSecondary, WpNotice } from "./SponsoringUi";

type Period = "7" | "30" | "90" | "365";

interface StatsData {
  period: { from: string; to: string };
  totals: {
    totalPageViews: number;
    totalClicks: number;
    totalSessions: number;
    totalReadComplete: number;
    totalConversions: number;
    avgCTR: number;
    readCompleteRate: number;
    avgDwellSeconds: number;
    totalRevenue: number;
    totalCampaigns: number;
    activeCampaigns: number;
    eventsCollected: number;
  };
  dailySeries: {
    date: string;
    pageViews: number;
    outboundClicks: number;
    uniqueSessions: number;
    readCompleteCount: number;
    conversionCount: number;
    ctr: number;
    avgDwellSeconds: number;
    readCompleteRate: number;
  }[];
  eventTypes: { eventType: string; count: number }[];
  hourlyActivity: { hour: number; events: number }[];
  topCampaigns: {
    documentId: string;
    title: string;
    advertiserName: string;
    model: string;
    pageViews: number;
    clicks: number;
    ctr: number;
  }[];
  topArticles: { title: string; pageViews: number; clicks: number }[];
  topAdvertisers: { name: string; pageViews: number; clicks: number; ctr: number }[];
  topReferrers: { referrer: string; count: number }[];
  modelPerformance: { model: string; pageViews: number; clicks: number; ctr: number }[];
  statusCount: Record<string, number>;
  revenueByModel: Record<string, number>;
}

const CHART_COLORS = ["#1d2327", "#646970", "#0A8A43", "#94a3b8", "#cbd5e1", "#475569"];
const PIE_COLORS = ["#1d2327", "#0A8A43", "#646970", "#94a3b8", "#cbd5e1"];

const EVENT_LABELS: Record<string, string> = {
  page_view: "Vues page",
  outbound_click: "Clics sortants",
  read_progress: "Progression lecture",
  read_complete: "Lecture complète",
};

const STATUS_LABELS: Record<string, string> = {
  draft: "Brouillon",
  scheduled: "Planifiée",
  active: "Active",
  boost_ended: "Boost exp.",
  completed: "Terminée",
  cancelled: "Annulée",
};

function daysAgo(n: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

function todayUTC(): string {
  return new Date().toISOString().slice(0, 10);
}

function fmt(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)} M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)} k`;
  return String(n);
}

function fmtXAF(n: number): string {
  return n.toLocaleString("fr-FR") + " XAF";
}

function fmtDateShort(iso: string): string {
  return new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit", month: "short" });
}

function fmtDuration(sec: number): string {
  if (sec < 60) return `${Math.round(sec)} s`;
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m} min ${s}s`;
}

function modelLabel(m: string): string {
  return MODEL_META[m as SponsorshipModel]?.label ?? m;
}

function ChartTooltip({ active, payload, label }: {
  active?: boolean;
  payload?: { name?: string; value?: number; color?: string }[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-lg px-3 py-2 text-[12px]">
      <p className="font-medium text-[#1d2327] mb-1">{label ? fmtDateShort(String(label)) : ""}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }} className="text-gray-600">
          {p.name}: <strong className="text-[#1d2327]">{typeof p.value === "number" ? p.value.toLocaleString("fr-FR") : p.value}</strong>
        </p>
      ))}
    </div>
  );
}

function KpiTile({
  label,
  value,
  sub,
  icon: Icon,
}: {
  label: string;
  value: string;
  sub?: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}) {
  return (
    <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-[0_1px_2px_rgba(0,0,0,.04)]">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[12px] font-medium text-gray-500">{label}</span>
        <Icon size={15} className="text-gray-400" />
      </div>
      <p className="text-xl font-semibold text-[#1d2327] tabular-nums leading-none">{value}</p>
      {sub && <p className="text-[11px] text-gray-400 mt-1.5">{sub}</p>}
    </div>
  );
}

function Skeleton({ className }: { className: string }) {
  return <div className={`animate-pulse bg-gray-200 rounded ${className}`} />;
}

interface AdvertiserOption { documentId: string; name: string; }

function AdvertiserDropdown({
  value, onChange,
}: {
  value: string; onChange: (id: string, name: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState<AdvertiserOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedName, setSelectedName] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    if (options.length > 0) return;
    setLoading(true);
    try {
      const res = await fetch("/api/sponsored/advertisers");
      const json = res.ok ? await res.json() : { advertisers: [] };
      setOptions(json.advertisers ?? []);
    } finally { setLoading(false); }
  }, [options.length]);

  useEffect(() => {
    if (open) { load(); setTimeout(() => inputRef.current?.focus(), 50); }
  }, [open, load]);

  useEffect(() => {
    function outside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", outside);
    return () => document.removeEventListener("mousedown", outside);
  }, []);

  const filtered = query
    ? options.filter((o) => o.name.toLowerCase().includes(query.toLowerCase()))
    : options;

  function select(o: AdvertiserOption) {
    setSelectedName(o.name);
    onChange(o.documentId, o.name);
    setOpen(false);
    setQuery("");
  }

  function clear(e: React.MouseEvent) {
    e.stopPropagation();
    setSelectedName("");
    onChange("", "");
    setQuery("");
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 px-3 py-1.5 text-[13px] border border-gray-200 rounded-lg bg-white hover:border-gray-400 transition-colors min-w-[180px] text-left"
      >
        <Building2 size={13} className="text-gray-400 shrink-0" />
        <span className={`flex-1 truncate ${value ? "text-[#1d2327]" : "text-gray-400"}`}>
          {value ? selectedName : "Tous les annonceurs"}
        </span>
        <span className="flex items-center gap-1 shrink-0">
          {value && <span onClick={clear} className="text-gray-400 hover:text-gray-600"><X size={11} /></span>}
          <ChevronDown size={13} className={`text-gray-400 transition-transform ${open ? "rotate-180" : ""}`} />
        </span>
      </button>
      {open && (
        <div className="absolute z-50 mt-1 left-0 w-64 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden">
          <div className="flex items-center gap-2 px-3 py-2 border-b border-gray-100">
            <Search size={12} className="text-gray-400 shrink-0" />
            <input ref={inputRef} value={query} onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher…" className="flex-1 text-[13px] outline-none placeholder:text-gray-400" />
          </div>
          <ul className="max-h-48 overflow-y-auto divide-y divide-gray-50">
            <li onClick={() => { setSelectedName(""); onChange("", ""); setOpen(false); setQuery(""); }}
              className={`px-3 py-2 text-[13px] cursor-pointer hover:bg-gray-50 ${!value ? "text-[#0A8A43] font-medium" : "text-gray-500"}`}>
              Tous les annonceurs
            </li>
            {loading && <li className="px-3 py-3 text-[12px] text-gray-400 text-center">Chargement…</li>}
            {!loading && filtered.map((o) => (
              <li key={o.documentId} onClick={() => select(o)}
                className={`px-3 py-2.5 text-[13px] cursor-pointer hover:bg-gray-50 truncate ${value === o.documentId ? "text-[#0A8A43] font-medium bg-green-50" : "text-[#1d2327]"}`}>
                {o.name}
              </li>
            ))}
            {!loading && filtered.length === 0 && query && (
              <li className="px-3 py-3 text-[12px] text-gray-400 text-center">Aucun résultat</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function SponsoringStatisticsPanel() {
  const [period, setPeriod] = useState<Period>("30");
  const [advertiserDocumentId, setAdvertiserDocumentId] = useState("");
  const [advertiserName, setAdvertiserName] = useState("");
  const [data, setData] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  async function fetchStats(p: Period, advId: string) {
    setLoading(true);
    setError(null);
    const from = daysAgo(Number(p));
    const to = todayUTC();
    try {
      const qs = new URLSearchParams({ from, to });
      if (advId) qs.set("advertiserDocumentId", advId);
      const res = await fetch(`/api/sponsored/statistics?${qs}`);
      if (!res.ok) throw new Error(`Erreur serveur ${res.status}`);
      setData(await res.json());
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur inconnue");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchStats(period, advertiserDocumentId);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period, advertiserDocumentId]);

  const t = data?.totals;
  const daily = data?.dailySeries ?? [];

  const statusPie = Object.entries(data?.statusCount ?? {})
    .map(([status, count]) => ({ name: STATUS_LABELS[status] ?? status, value: count }));

  const revenuePie = Object.entries(data?.revenueByModel ?? {})
    .filter(([, v]) => v > 0)
    .map(([model, value]) => ({ name: modelLabel(model), value }));

  const eventPie = (data?.eventTypes ?? []).map((e) => ({
    name: EVENT_LABELS[e.eventType] ?? e.eventType,
    value: e.count,
  }));

  const hourly = (data?.hourlyActivity ?? []).map((h) => ({
    hour: `${String(h.hour).padStart(2, "0")}h`,
    events: h.events,
  }));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <p className="text-[13px] text-gray-500">
            {advertiserName ? (
              <span>Annonceur : <strong className="text-[#1d2327]">{advertiserName}</strong></span>
            ) : "Tous les annonceurs — événements analytics Strapi"}
          </p>
          <AdvertiserDropdown
            value={advertiserDocumentId}
            onChange={(id, name) => {
              setAdvertiserDocumentId(id);
              setAdvertiserName(name);
            }}
          />
        </div>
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
          <button type="button" onClick={() => fetchStats(period, advertiserDocumentId)} className={btnSecondary} title="Rafraîchir">
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {error && <WpNotice type="error">{error}</WpNotice>}

      {loading && !data && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[...Array(8)].map((_, i) => <Skeleton key={i} className="h-24" />)}
        </div>
      )}

      {t && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-8 gap-3">
            <KpiTile label={`Vues (${period}j)`} value={fmt(t.totalPageViews)} icon={Eye} sub="page_view" />
            <KpiTile label={`Clics (${period}j)`} value={fmt(t.totalClicks)} icon={MousePointerClick} />
            <KpiTile label="Sessions uniques" value={fmt(t.totalSessions)} icon={Users} />
            <KpiTile label="Lectures complètes" value={fmt(t.totalReadComplete)} icon={BookOpen} sub={`${t.readCompleteRate} % des vues`} />
            <KpiTile label="Conversions" value={fmt(t.totalConversions)} icon={Target} />
            <KpiTile label="CTR moyen" value={`${t.avgCTR} %`} icon={TrendingUp} />
            <KpiTile label="Temps lecture moy." value={fmtDuration(t.avgDwellSeconds)} icon={Clock} />
            <KpiTile label="Revenus campagnes" value={fmtXAF(t.totalRevenue)} icon={Banknote} sub={`${t.activeCampaigns} active(s)`} />
          </div>

          <p className="text-[11px] text-gray-400">
            {t.eventsCollected.toLocaleString("fr-FR")} événements bruts sur la période · {t.totalCampaigns} campagnes au total
          </p>
        </>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <Postbox title="Vues et clics — évolution journalière">
          {loading ? <Skeleton className="h-64 w-full" /> : daily.length === 0 ? (
            <p className="text-[13px] text-gray-400 py-8 text-center">Aucune donnée sur la période.</p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <ComposedChart data={daily} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tickFormatter={fmtDateShort} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis yAxisId="left" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <Tooltip content={<ChartTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar yAxisId="left" dataKey="pageViews" name="Vues" fill="#cbd5e1" radius={[2, 2, 0, 0]} />
                <Line yAxisId="right" type="monotone" dataKey="outboundClicks" name="Clics" stroke="#1d2327" strokeWidth={2} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </Postbox>

        <Postbox title="CTR et taux de lecture complète">
          {loading ? <Skeleton className="h-64 w-full" /> : (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={daily} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tickFormatter={fmtDateShort} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" unit=" %" />
                <Tooltip content={<ChartTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="ctr" name="CTR (%)" stroke="#1d2327" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="readCompleteRate" name="Lecture complète (%)" stroke="#0A8A43" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </Postbox>

        <Postbox title="Sessions uniques et conversions">
          {loading ? <Skeleton className="h-64 w-full" /> : (
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={daily} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tickFormatter={fmtDateShort} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <Tooltip content={<ChartTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area type="monotone" dataKey="uniqueSessions" name="Sessions" stackId="1" stroke="#646970" fill="#e5e7eb" />
                <Area type="monotone" dataKey="conversionCount" name="Conversions" stackId="2" stroke="#1d2327" fill="#cbd5e1" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </Postbox>

        <Postbox title="Activité horaire (événements bruts)">
          {loading ? <Skeleton className="h-64 w-full" /> : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={hourly} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="hour" tick={{ fontSize: 10 }} stroke="#94a3b8" interval={2} />
                <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <Tooltip />
                <Bar dataKey="events" name="Événements" fill="#1d2327" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Postbox>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Postbox title="Types d'événements (next-journal-numerique)">
          {loading ? <Skeleton className="h-52 w-full" /> : eventPie.length === 0 ? (
            <p className="text-[13px] text-gray-400 py-6 text-center">Aucun événement</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={eventPie} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`} labelLine={false}>
                  {eventPie.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Postbox>

        <Postbox title="Campagnes par statut">
          {loading ? <Skeleton className="h-52 w-full" /> : statusPie.length === 0 ? (
            <p className="text-[13px] text-gray-400 py-6 text-center">Aucune campagne</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={statusPie} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={45} outerRadius={80}>
                  {statusPie.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Postbox>

        <Postbox title="Revenus par modèle">
          {loading ? <Skeleton className="h-52 w-full" /> : revenuePie.length === 0 ? (
            <p className="text-[13px] text-gray-400 py-6 text-center">Aucun revenu enregistré</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={revenuePie} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80}>
                  {revenuePie.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v) => fmtXAF(Number(v))} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Postbox>
      </div>

      <Postbox title="Performance par modèle de sponsoring">
        {loading ? <Skeleton className="h-56 w-full" /> : (data?.modelPerformance.length ?? 0) === 0 ? (
          <p className="text-[13px] text-gray-400 py-6 text-center">Aucune donnée</p>
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <BarChart
              data={(data?.modelPerformance ?? []).map((m) => ({ ...m, label: modelLabel(m.model) }))}
              layout="vertical"
              margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11 }} stroke="#94a3b8" />
              <YAxis type="category" dataKey="label" width={100} tick={{ fontSize: 11 }} stroke="#94a3b8" />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="pageViews" name="Vues" fill="#cbd5e1" radius={[0, 2, 2, 0]} />
              <Bar dataKey="clicks" name="Clics" fill="#1d2327" radius={[0, 2, 2, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </Postbox>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <Postbox title="Top 10 campagnes (vues)">
          {loading ? <Skeleton className="h-64 w-full" /> : (data?.topCampaigns.length ?? 0) === 0 ? (
            <p className="text-[13px] text-gray-400 py-6 text-center">Aucune campagne avec trafic</p>
          ) : (
            <ResponsiveContainer width="100%" height={Math.max(280, (data?.topCampaigns.length ?? 0) * 36)}>
              <BarChart
                data={(data?.topCampaigns ?? []).map((c) => ({
                  name: c.title.length > 28 ? `${c.title.slice(0, 28)}…` : c.title,
                  vues: c.pageViews,
                  clics: c.clicks,
                  fullTitle: c.title,
                  id: c.documentId,
                }))}
                layout="vertical"
                margin={{ top: 4, right: 8, left: 4, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 10 }} stroke="#94a3b8" />
                <Tooltip />
                <Bar dataKey="vues" name="Vues" fill="#1d2327" radius={[0, 2, 2, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
          {!loading && (data?.topCampaigns.length ?? 0) > 0 && (
            <ul className="mt-4 space-y-1 border-t border-gray-100 pt-3">
              {data!.topCampaigns.slice(0, 5).map((c) => (
                <li key={c.documentId} className="flex items-center justify-between text-[12px]">
                  <Link href={`/admin/articles-sponsorises/campagnes/${c.documentId}`} className="text-[#1d2327] hover:underline truncate flex-1 mr-2">
                    {c.title}
                  </Link>
                  <span className="text-gray-500 shrink-0 tabular-nums">{fmt(c.pageViews)} v · {c.ctr}%</span>
                </li>
              ))}
            </ul>
          )}
        </Postbox>

        <Postbox title="Top 10 sources de trafic">
          {loading ? <Skeleton className="h-64 w-full" /> : (data?.topReferrers.length ?? 0) === 0 ? (
            <p className="text-[13px] text-gray-400 py-6 text-center">Aucune source enregistrée</p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={data?.topReferrers.map((r) => ({ ...r, short: r.referrer.length > 24 ? `${r.referrer.slice(0, 24)}…` : r.referrer }))} margin={{ top: 8, right: 8, left: 0, bottom: 60 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="short" angle={-35} textAnchor="end" tick={{ fontSize: 9 }} stroke="#94a3b8" height={70} interval={0} />
                <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <Tooltip labelFormatter={(_, payload) => payload?.[0]?.payload?.referrer ?? ""} />
                <Bar dataKey="count" name="Visites" fill="#646970" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Postbox>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <Postbox title="Top 10 articles sponsorisés">
          {!loading && (data?.topArticles.length ?? 0) === 0 ? (
            <p className="text-[13px] text-gray-400 py-6 text-center">Aucun article avec trafic</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="border-b border-gray-100 text-[11px] text-gray-400 uppercase">
                    <th className="text-left py-2 font-semibold">Article</th>
                    <th className="text-right py-2 font-semibold">Vues</th>
                    <th className="text-right py-2 font-semibold">Clics</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {(loading ? [] : data?.topArticles ?? []).map((a, i) => (
                    <tr key={i} className="hover:bg-gray-50/50">
                      <td className="py-2.5 text-[#1d2327] truncate max-w-[240px]">{a.title}</td>
                      <td className="py-2.5 text-right tabular-nums text-gray-600">{a.pageViews.toLocaleString("fr-FR")}</td>
                      <td className="py-2.5 text-right tabular-nums text-gray-600">{a.clicks.toLocaleString("fr-FR")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Postbox>

        <Postbox title="Top 10 annonceurs">
          {!loading && (data?.topAdvertisers.length ?? 0) === 0 ? (
            <p className="text-[13px] text-gray-400 py-6 text-center">Aucun annonceur avec trafic</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="border-b border-gray-100 text-[11px] text-gray-400 uppercase">
                    <th className="text-left py-2 font-semibold">Annonceur</th>
                    <th className="text-right py-2 font-semibold">Vues</th>
                    <th className="text-right py-2 font-semibold">CTR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {(loading ? [] : data?.topAdvertisers ?? []).map((a, i) => (
                    <tr key={i} className="hover:bg-gray-50/50">
                      <td className="py-2.5 text-[#1d2327]">{a.name}</td>
                      <td className="py-2.5 text-right tabular-nums text-gray-600">{a.pageViews.toLocaleString("fr-FR")}</td>
                      <td className="py-2.5 text-right tabular-nums text-gray-600">{a.ctr} %</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Postbox>
      </div>

      <Postbox title="Temps de lecture moyen (secondes / jour)">
        {loading ? <Skeleton className="h-48 w-full" /> : (
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={daily} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tickFormatter={fmtDateShort} tick={{ fontSize: 11 }} stroke="#94a3b8" />
              <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" />
              <Tooltip content={<ChartTooltip />} />
              <Area type="monotone" dataKey="avgDwellSeconds" name="Secondes" stroke="#646970" fill="#e5e7eb" />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </Postbox>
    </div>
  );
}
