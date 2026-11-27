"use client";

import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowDownRight,
  ArrowUpRight,
  BadgeDollarSign,
  BarChart3,
  CreditCard,
  Download,
  Eye,
  Filter,
  Layers,
  PieChart as PieChartIcon,
  Receipt,
  TrendingUp,
  Users,
  Building2,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent } from "@/components/ui/card";
import { MeasuredChart } from "@/components/ui/measured-chart";
import { Button } from "@/components/ui/button";
import { useApp } from "@/contexts/AppContext";
import {
  formatCurrency,
  formatFrDate,
  parseFrDate,
  getCategoryLabel,
  createFileDownload,
} from "@/lib/data";
import { buildOrganizationArrReport } from "@/lib/organization-analytics";
import { getOrganizationCategoryLabel } from "@/lib/organization";

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  Constants                                                                 */
/* ═══════════════════════════════════════════════════════════════════════════ */

const TABS = [
  { id: "ventes", label: "Ventes & CA", icon: BadgeDollarSign },
  { id: "b2b", label: "Organisations B2B", icon: Building2 },
  { id: "audience", label: "Audience", icon: Users },
] as const;
type TabId = (typeof TABS)[number]["id"];

const PERIOD_PRESETS = [
  { id: "7d", label: "7 jours" },
  { id: "30d", label: "30 jours" },
  { id: "90d", label: "3 mois" },
  { id: "6m", label: "6 mois" },
  { id: "12m", label: "12 mois" },
  { id: "all", label: "Tout" },
] as const;
type PeriodId = (typeof PERIOD_PRESETS)[number]["id"];

const PIE_COLORS = [
  "#1B4332", "#2D6A4F", "#40916C", "#52B788",
  "#74C69D", "#95D5B2", "#B7E4C7", "#D8F3DC",
];
const CG = "#1B4332";
const CGL = "#40916C";

const TT: React.CSSProperties = {
  background: "white",
  border: "1px solid #e5e1d8",
  borderRadius: "8px",
  fontSize: "12px",
  boxShadow: "0 4px 12px rgba(0,0,0,.08)",
};

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  Helpers                                                                   */
/* ═══════════════════════════════════════════════════════════════════════════ */

function parseAmount(raw: string): number {
  return Number(raw.replace(/[^\d]/g, "")) || 0;
}

function getDateRange(p: PeriodId): Date {
  const n = new Date();
  switch (p) {
    case "7d": return new Date(n.getFullYear(), n.getMonth(), n.getDate() - 7);
    case "30d": return new Date(n.getFullYear(), n.getMonth(), n.getDate() - 30);
    case "90d": return new Date(n.getFullYear(), n.getMonth() - 3, n.getDate());
    case "6m": return new Date(n.getFullYear(), n.getMonth() - 6, n.getDate());
    case "12m": return new Date(n.getFullYear() - 1, n.getMonth(), n.getDate());
    case "all": return new Date(2000, 0, 1);
  }
}

const MONTHS_FR = ["Jan", "Fév", "Mars", "Avr", "Mai", "Juin", "Juil", "Août", "Sep", "Oct", "Nov", "Déc"];

function mKey(d: Date) {
  return `${MONTHS_FR[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`;
}
function wKey(d: Date) {
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  Component                                                                 */
/* ═══════════════════════════════════════════════════════════════════════════ */

export default function AdminAnalytics() {
  const { editions, subscribers, subscriptions, invoices, offers, stats, organizations } =
    useApp();

  const [activeTab, setActiveTab] = useState<TabId>("ventes");
  const [period, setPeriod] = useState<PeriodId>("12m");
  const [offerFilter, setOfferFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");

  /* ── filtered data ─────────────────────── */

  const cutoff = useMemo(() => getDateRange(period), [period]);

  const fSubs = useMemo(() => {
    return subscriptions.filter((s) => {
      const d = parseFrDate(s.startDate);
      if (d < cutoff) return false;
      if (offerFilter !== "all" && s.offerId !== offerFilter) return false;
      if (paymentFilter === "paid" && s.status !== "actif") return false;
      if (paymentFilter === "pending" && s.status !== "en_attente") return false;
      if (categoryFilter !== "all") {
        const sub = subscribers.find((x) => x.id === s.subscriberId);
        if (!sub || sub.category !== categoryFilter) return false;
      }
      return true;
    });
  }, [subscriptions, subscribers, cutoff, offerFilter, categoryFilter, paymentFilter]);

  const fInv = useMemo(() => {
    return invoices.filter((inv) => {
      const d = parseFrDate(inv.date);
      if (d < cutoff) return false;
      if (offerFilter !== "all") {
        const sub = subscriptions.find((x) => x.id === inv.subscriptionId);
        if (!sub || sub.offerId !== offerFilter) return false;
      }
      if (paymentFilter === "paid" && inv.status !== "Payée") return false;
      if (paymentFilter === "pending" && inv.status !== "En attente") return false;
      if (categoryFilter !== "all") {
        const sub = subscribers.find((x) => x.id === inv.subscriberId);
        if (!sub || sub.category !== categoryFilter) return false;
      }
      return true;
    });
  }, [invoices, subscriptions, subscribers, cutoff, offerFilter, categoryFilter, paymentFilter]);

  /* ── KPIs ──────────────────────────────── */

  const kpis = useMemo(() => {
    const totalRevenue = fInv.filter((i) => i.status === "Payée").reduce((a, i) => a + parseAmount(i.amount), 0);
    const pendingRevenue = fInv.filter((i) => i.status === "En attente").reduce((a, i) => a + parseAmount(i.amount), 0);
    const totalSales = fSubs.length;
    const activeSubs = fSubs.filter((s) => s.status === "actif").length;
    const avgTicket = totalSales > 0 ? Math.round(totalRevenue / totalSales) : 0;

    // previous period comparison
    const days = Math.max(1, Math.round((Date.now() - cutoff.getTime()) / 86400000));
    const prevCutoff = new Date(cutoff.getTime() - days * 86400000);
    const prevRev = invoices
      .filter((i) => { const d = parseFrDate(i.date); return d >= prevCutoff && d < cutoff && i.status === "Payée"; })
      .reduce((a, i) => a + parseAmount(i.amount), 0);
    const revenueGrowth = prevRev > 0 ? Math.round(((totalRevenue - prevRev) / prevRev) * 100) : totalRevenue > 0 ? 100 : 0;

    const prevSales = subscriptions.filter((s) => {
      const d = parseFrDate(s.startDate); return d >= prevCutoff && d < cutoff;
    }).length;
    const salesGrowth = prevSales > 0 ? Math.round(((totalSales - prevSales) / prevSales) * 100) : totalSales > 0 ? 100 : 0;

    return { totalRevenue, pendingRevenue, totalSales, activeSubs, avgTicket, revenueGrowth, salesGrowth };
  }, [fSubs, fInv, invoices, subscriptions, cutoff]);

  /* ── revenue time series ──────────────── */

  const revenueSeries = useMemo(() => {
    const weekly = period === "7d" || period === "30d";
    const map = new Map<string, { ca: number; ventes: number }>();
    fInv.forEach((inv) => {
      const d = parseFrDate(inv.date);
      const k = weekly ? wKey(d) : mKey(d);
      const p = map.get(k) || { ca: 0, ventes: 0 };
      if (inv.status === "Payée") p.ca += parseAmount(inv.amount);
      p.ventes += 1;
      map.set(k, p);
    });
    // also count subscriptions without invoices
    fSubs.forEach((sub) => {
      const d = parseFrDate(sub.startDate);
      const k = weekly ? wKey(d) : mKey(d);
      if (!map.has(k)) map.set(k, { ca: 0, ventes: 0 });
    });
    if (map.size === 0) {
      map.set(weekly ? wKey(new Date()) : mKey(new Date()), { ca: 0, ventes: 0 });
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([label, data]) => ({ label, ...data }));
  }, [fInv, fSubs, period]);

  /* ── revenue by offer ─────────────────── */

  const revenueByOffer = useMemo(() => {
    const map = new Map<string, { name: string; revenue: number; count: number }>();
    fSubs.forEach((sub) => {
      const o = offers.find((x) => String(x.id) === sub.offerId);
      const name = o?.name || sub.offer || "Personnalisé";
      const p = map.get(name) || { name, revenue: 0, count: 0 };
      p.revenue += parseAmount(sub.amount);
      p.count += 1;
      map.set(name, p);
    });
    return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue);
  }, [fSubs, offers]);

  /* ── revenue by category ──────────────── */

  const revenueByCategory = useMemo(() => {
    const map = new Map<string, { name: string; revenue: number; count: number }>();
    fSubs.forEach((sub) => {
      const s = subscribers.find((x) => x.id === sub.subscriberId);
      const label = getCategoryLabel(s?.category || "non défini");
      const p = map.get(label) || { name: label, revenue: 0, count: 0 };
      p.revenue += parseAmount(sub.amount);
      p.count += 1;
      map.set(label, p);
    });
    return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue);
  }, [fSubs, subscribers]);

  /* ── payment methods ──────────────────── */

  const paymentMethods = useMemo(() => {
    const map = new Map<string, number>();
    fSubs.forEach((s) => {
      const m = s.paymentMethod || "Non renseigné";
      map.set(m, (map.get(m) || 0) + 1);
    });
    return Array.from(map.entries()).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
  }, [fSubs]);

  /* ── top subscribers ──────────────────── */

  const topSubscribers = useMemo(() => {
    const map = new Map<string, { name: string; email: string; company: string; revenue: number; count: number }>();
    fSubs.forEach((sub) => {
      const s = subscribers.find((x) => x.id === sub.subscriberId);
      if (!s) return;
      const p = map.get(s.id) || { name: s.name, email: s.email, company: s.company || "", revenue: 0, count: 0 };
      p.revenue += parseAmount(sub.amount);
      p.count += 1;
      map.set(s.id, p);
    });
    return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 10);
  }, [fSubs, subscribers]);

  /* ── audience data ────────────────────── */

  const dailyViews = useMemo(
    () => editions.filter((e) => e.status === "published").slice(0, 10).reverse().map((e) => ({ day: e.date.slice(0, 5), vues: e.views })),
    [editions],
  );

  const subscriptionGrowth = useMemo(() => {
    const map = new Map<string, number>();
    subscriptions.forEach((s) => { const k = mKey(parseFrDate(s.startDate)); map.set(k, (map.get(k) || 0) + 1); });
    let cum = 0;
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b)).map(([label, count]) => { cum += count; return { label, nouveaux: count, total: cum }; });
  }, [subscriptions]);

  /* ── unique category list ─────────────── */

  const categories = useMemo(() => {
    const s = new Set<string>();
    subscribers.forEach((x) => x.category && s.add(x.category));
    return Array.from(s).sort();
  }, [subscribers]);

  const orgArrRows = useMemo(
    () =>
      buildOrganizationArrReport({
        organizations,
        subscribers,
        invoices,
        subscriptions,
        cutoff,
      }),
    [organizations, subscribers, invoices, subscriptions, cutoff]
  );

  const b2bKpis = useMemo(() => {
    const totalArr = orgArrRows.reduce((sum, row) => sum + row.arrEstimate, 0);
    const withRevenue = orgArrRows.filter((row) => row.paidRevenue > 0).length;
    const totalMembers = orgArrRows.reduce((sum, row) => sum + row.memberCount, 0);
    return { totalArr, withRevenue, totalMembers, orgCount: orgArrRows.length };
  }, [orgArrRows]);

  /* ── export CSV ───────────────────────── */

  function exportCSV() {
    const h = "Type d'offre;Abonné;E-mail;Montant;Statut;Date début;Date fin;Méthode paiement\n";
    const rows = fSubs.map((s) => {
      const sub = subscribers.find((x) => x.id === s.subscriberId);
      return `${s.offer};${s.subscriberName};${sub?.email || ""};${s.amount};${s.status};${s.startDate};${s.endDate};${s.paymentMethod}`;
    });
    createFileDownload(`ventes-${formatFrDate(new Date()).replace(/\//g, "-")}.csv`, "\uFEFF" + h + rows.join("\n"));
  }

  function exportOrgArrCsv() {
    const header =
      "Organisation;Catégorie;Membres;CA payé période;Factures;Abonnements org actifs;ARR période\n";
    const rows = orgArrRows.map(
      (row) =>
        `${row.name};${getOrganizationCategoryLabel(row.category as never)};${row.memberCount};${row.paidRevenue};${row.invoiceCount};${row.activeOrgSubscriptions};${row.arrEstimate}`
    );
    createFileDownload(
      `arr-organisations-${formatFrDate(new Date()).replace(/\//g, "-")}.csv`,
      "\uFEFF" + header + rows.join("\n")
    );
  }

  /* ═══════════════════════════════════════════════════════════════════════ */
  /*  Render                                                                */
  /* ═══════════════════════════════════════════════════════════════════════ */

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Tableau de bord analytique</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">Suivi des ventes, chiffre d&apos;affaires et indicateurs de performance</p>
        </div>
        {activeTab === "ventes" && (
          <Button variant="outline" size="sm" className="gap-1.5" onClick={exportCSV}>
            <Download className="h-3.5 w-3.5" />
            Exporter CSV
          </Button>
        )}
        {activeTab === "b2b" && (
          <Button variant="outline" size="sm" className="gap-1.5" onClick={exportOrgArrCsv}>
            <Download className="h-3.5 w-3.5" />
            Exporter ARR org.
          </Button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 rounded-xl border border-border bg-secondary/30 p-1">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${activeTab === tab.id ? "bg-white text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
          >
            <tab.icon className="h-4 w-4" />
            {tab.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {activeTab === "b2b" ? (
          <motion.div key="b2b" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-5">
            <Card className="border-border/60">
              <CardContent className="flex flex-wrap items-center gap-3 p-4">
                <div className="flex flex-wrap items-center gap-1 rounded-lg border border-border bg-secondary/30 p-0.5">
                  {PERIOD_PRESETS.map((p) => (
                    <button key={p.id} type="button" onClick={() => setPeriod(p.id)} className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${period === p.id ? "bg-white text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
                      {p.label}
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {[
                { label: "CA org. (période)", value: formatCurrency(b2bKpis.totalArr), color: "bg-emerald-50 text-emerald-600" },
                { label: "Organisations suivies", value: b2bKpis.orgCount.toLocaleString("fr-FR"), color: "bg-violet-50 text-violet-600" },
                { label: "Avec encaissement", value: b2bKpis.withRevenue.toLocaleString("fr-FR"), color: "bg-blue-50 text-blue-600" },
                { label: "Membres rattachés", value: b2bKpis.totalMembers.toLocaleString("fr-FR"), color: "bg-amber-50 text-amber-600" },
              ].map((kpi, idx) => (
                <motion.div key={kpi.label} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.04 }}>
                  <Card className="border-border/60 h-full">
                    <CardContent className="p-4">
                      <div className={`mb-3 flex h-9 w-9 items-center justify-center rounded-lg ${kpi.color}`}>
                        <Building2 className="h-4 w-4" />
                      </div>
                      <div className="text-[11px] text-muted-foreground">{kpi.label}</div>
                      <div className="mt-0.5 text-lg font-bold text-foreground">{kpi.value}</div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>

            <Card className="border-border/60">
              <CardContent className="p-5">
                <h3 className="mb-4 text-sm font-bold text-foreground">
                  ARR / CA par organisation (factures payées, période sélectionnée)
                </h3>
                {orgArrRows.length === 0 ? (
                  <Empty />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[640px] text-sm">
                      <thead>
                        <tr className="border-b border-border text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                          <th className="pb-2 pr-3">Organisation</th>
                          <th className="pb-2 pr-3">Membres</th>
                          <th className="pb-2 pr-3 text-right">CA payé</th>
                          <th className="pb-2 pr-3 text-right">Factures</th>
                          <th className="pb-2 pr-3 text-right">Abo. org actifs</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orgArrRows.slice(0, 50).map((row) => (
                          <tr key={row.organizationId} className="border-b border-border/50">
                            <td className="py-2.5 pr-3">
                              <div className="font-medium text-foreground">{row.name}</div>
                              <div className="text-[10px] text-muted-foreground">
                                {getOrganizationCategoryLabel(row.category as never)}
                              </div>
                            </td>
                            <td className="py-2.5 pr-3 text-muted-foreground">{row.memberCount}</td>
                            <td className="py-2.5 pr-3 text-right font-semibold">{formatCurrency(row.paidRevenue)}</td>
                            <td className="py-2.5 pr-3 text-right text-muted-foreground">{row.invoiceCount}</td>
                            <td className="py-2.5 text-right text-muted-foreground">{row.activeOrgSubscriptions}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        ) : activeTab === "ventes" ? (
          <motion.div key="ventes" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-5">

            {/* ── Filters ── */}
            <Card className="border-border/60">
              <CardContent className="flex flex-wrap items-center gap-3 p-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <Filter className="h-3.5 w-3.5" />
                  Filtres
                </div>
                <div className="flex flex-wrap items-center gap-1 rounded-lg border border-border bg-secondary/30 p-0.5">
                  {PERIOD_PRESETS.map((p) => (
                    <button key={p.id} type="button" onClick={() => setPeriod(p.id)} className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${period === p.id ? "bg-white text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
                      {p.label}
                    </button>
                  ))}
                </div>
                <select className="h-8 rounded-md border border-border bg-background px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ct-green/40" value={offerFilter} onChange={(e) => setOfferFilter(e.target.value)}>
                  <option value="all">Toutes les offres</option>
                  {offers.map((o) => (<option key={o.id} value={String(o.id)}>{o.name}</option>))}
                  <option value="custom">Personnalisé</option>
                </select>
                <select className="h-8 rounded-md border border-border bg-background px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ct-green/40" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                  <option value="all">Toutes les catégories</option>
                  {categories.map((c) => (<option key={c} value={c}>{getCategoryLabel(c)}</option>))}
                </select>
                <select className="h-8 rounded-md border border-border bg-background px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ct-green/40" value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value)}>
                  <option value="all">Tous les paiements</option>
                  <option value="paid">Payés uniquement</option>
                  <option value="pending">En attente</option>
                </select>
              </CardContent>
            </Card>

            {/* ── KPI cards ── */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
              {([
                { label: "Chiffre d'affaires", value: formatCurrency(kpis.totalRevenue), icon: BadgeDollarSign, color: "bg-emerald-50 text-emerald-600", growth: kpis.revenueGrowth },
                { label: "En attente", value: formatCurrency(kpis.pendingRevenue), icon: Receipt, color: "bg-amber-50 text-amber-600", growth: null },
                { label: "Ventes", value: kpis.totalSales.toLocaleString("fr-FR"), icon: CreditCard, color: "bg-blue-50 text-blue-600", growth: kpis.salesGrowth },
                { label: "Actifs", value: kpis.activeSubs.toLocaleString("fr-FR"), icon: Users, color: "bg-violet-50 text-violet-600", growth: null },
                { label: "Panier moyen", value: formatCurrency(kpis.avgTicket), icon: Layers, color: "bg-rose-50 text-rose-600", growth: null },
              ] as const).map((kpi, idx) => (
                <motion.div key={kpi.label} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.04 }}>
                  <Card className="border-border/60 h-full">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${kpi.color}`}>
                          <kpi.icon className="h-4 w-4" />
                        </div>
                        {kpi.growth !== null && kpi.growth !== 0 && (
                          <span className={`flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${kpi.growth > 0 ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"}`}>
                            {kpi.growth > 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                            {Math.abs(kpi.growth)}%
                          </span>
                        )}
                      </div>
                      <div className="mt-3 text-[11px] text-muted-foreground">{kpi.label}</div>
                      <div className="mt-0.5 text-lg font-bold text-foreground">{kpi.value}</div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>

            {/* ── Revenue evolution ── */}
            <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
              <Card className="border-border/60">
                <CardContent className="p-5">
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
                      <TrendingUp className="h-4 w-4 text-ct-green" />
                      Évolution du chiffre d&apos;affaires
                    </h3>
                    <span className="rounded-full bg-secondary/50 px-2.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                      {PERIOD_PRESETS.find((p) => p.id === period)?.label}
                    </span>
                  </div>
                  <MeasuredChart className="h-72 min-h-[288px] min-w-0" minHeight={288}>
                      <AreaChart data={revenueSeries}>
                        <defs>
                          <linearGradient id="gCA" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={CG} stopOpacity={0.2} />
                            <stop offset="100%" stopColor={CG} stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0ede6" />
                        <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#9CA3AF" }} />
                        <YAxis tickFormatter={(v: number) => v >= 1000 ? `${Math.round(v / 1000)}k` : `${v}`} tick={{ fontSize: 11, fill: "#9CA3AF" }} />
                        {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                        <Tooltip contentStyle={TT} formatter={((value: number, name: string) => [name === "ca" ? formatCurrency(value) : value, name === "ca" ? "Chiffre d'affaires" : "Ventes"]) as any} />
                        <Area type="monotone" dataKey="ca" stroke={CG} fill="url(#gCA)" strokeWidth={2.5} name="ca" />
                        <Line type="monotone" dataKey="ventes" stroke={CGL} strokeWidth={2} dot={{ r: 3, fill: CGL }} name="ventes" />
                      </AreaChart>
                  </MeasuredChart>
                </CardContent>
              </Card>
            </motion.div>

            {/* ── Breakdown row ── */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {/* By offer */}
              <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
                <Card className="border-border/60 h-full">
                  <CardContent className="p-5">
                    <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-foreground">
                      <BarChart3 className="h-4 w-4 text-ct-green" />
                      CA par type d&apos;offre
                    </h3>
                    {revenueByOffer.length > 0 ? (
                      <MeasuredChart className="h-64 min-h-[256px] min-w-0" minHeight={256}>
                          <BarChart data={revenueByOffer} layout="vertical">
                            <CartesianGrid strokeDasharray="3 3" stroke="#f0ede6" horizontal={false} />
                            <XAxis type="number" tickFormatter={(v: number) => v >= 1000 ? `${Math.round(v / 1000)}k` : `${v}`} tick={{ fontSize: 11, fill: "#9CA3AF" }} />
                            <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11, fill: "#9CA3AF" }} />
                            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                            <Tooltip contentStyle={TT} formatter={((v: number) => formatCurrency(v)) as any} />
                            <Bar dataKey="revenue" radius={[0, 6, 6, 0]} maxBarSize={28}>
                              {revenueByOffer.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                            </Bar>
                          </BarChart>
                      </MeasuredChart>
                    ) : <Empty />}
                  </CardContent>
                </Card>
              </motion.div>

              {/* By category */}
              <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
                <Card className="border-border/60 h-full">
                  <CardContent className="p-5">
                    <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-foreground">
                      <PieChartIcon className="h-4 w-4 text-ct-green" />
                      Répartition par catégorie
                    </h3>
                    {revenueByCategory.length > 0 ? (
                      <MeasuredChart className="h-64 min-h-[256px] min-w-0" minHeight={256}>
                          <PieChart>
                            <Pie data={revenueByCategory} dataKey="revenue" nameKey="name" cx="50%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={3}
                              label={(({ name, percent }: { name: string; percent: number }) => `${name} ${(percent * 100).toFixed(0)}%`) as any}>
                              {revenueByCategory.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                            </Pie>
                            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                            <Tooltip contentStyle={TT} formatter={((v: number) => formatCurrency(v)) as any} />
                          </PieChart>
                      </MeasuredChart>
                    ) : <Empty />}
                  </CardContent>
                </Card>
              </motion.div>
            </div>

            {/* ── Payment methods + Top subscribers ── */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
                <Card className="border-border/60 h-full">
                  <CardContent className="p-5">
                    <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-foreground">
                      <CreditCard className="h-4 w-4 text-ct-green" />
                      Modes de paiement
                    </h3>
                    {paymentMethods.length > 0 ? (
                      <div className="space-y-3">
                        {paymentMethods.map((pm, i) => {
                          const pct = Math.round((pm.count / (paymentMethods[0]?.count || 1)) * 100);
                          return (
                            <div key={pm.name}>
                              <div className="mb-1 flex items-center justify-between text-xs">
                                <span className="font-medium text-foreground">{pm.name}</span>
                                <span className="text-muted-foreground">{pm.count} vente{pm.count > 1 ? "s" : ""}</span>
                              </div>
                              <div className="h-2 overflow-hidden rounded-full bg-secondary/40">
                                <motion.div className="h-full rounded-full" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.6, delay: i * 0.08 }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : <Empty />}
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}>
                <Card className="border-border/60 h-full">
                  <CardContent className="p-5">
                    <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-foreground">
                      <Users className="h-4 w-4 text-ct-green" />
                      Top 10 abonnés (par CA)
                    </h3>
                    {topSubscribers.length > 0 ? (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="border-b border-border">
                              <th className="pb-2 text-left font-semibold text-muted-foreground">#</th>
                              <th className="pb-2 text-left font-semibold text-muted-foreground">Abonné</th>
                              <th className="pb-2 text-right font-semibold text-muted-foreground">Abon.</th>
                              <th className="pb-2 text-right font-semibold text-muted-foreground">CA</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border/50">
                            {topSubscribers.map((s, i) => (
                              <tr key={i}>
                                <td className="py-2 font-bold text-muted-foreground">{i + 1}</td>
                                <td className="py-2">
                                  <div className="font-medium text-foreground">{s.name}</div>
                                  <div className="text-[10px] text-muted-foreground">{s.company ? `${s.company} • ` : ""}{s.email}</div>
                                </td>
                                <td className="py-2 text-right text-muted-foreground">{s.count}</td>
                                <td className="py-2 text-right font-bold text-foreground">{formatCurrency(s.revenue)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : <Empty />}
                  </CardContent>
                </Card>
              </motion.div>
            </div>
          </motion.div>
        ) : (
          /* ═══ AUDIENCE TAB ═══ */
          <motion.div key="audience" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-5">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
              {([
                { label: "Total abonnés", value: stats.totalSubscribers.toLocaleString("fr-FR"), icon: Users, color: "bg-violet-50 text-violet-600" },
                { label: "Abonnements actifs", value: stats.activeSubscriptions.toLocaleString("fr-FR"), icon: TrendingUp, color: "bg-emerald-50 text-emerald-600" },
                { label: "Taux de renouvellement", value: `${stats.renewalRate}%`, icon: BarChart3, color: "bg-blue-50 text-blue-600" },
                { label: "Vues quotidiennes moy.", value: stats.avgDailyViews.toLocaleString("fr-FR"), icon: Eye, color: "bg-amber-50 text-amber-600" },
              ] as const).map((stat, idx) => (
                <motion.div key={stat.label} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.04 }}>
                  <Card className="border-border/60">
                    <CardContent className="p-4">
                      <div className={`mb-3 flex h-9 w-9 items-center justify-center rounded-lg ${stat.color}`}>
                        <stat.icon className="h-4 w-4" />
                      </div>
                      <div className="text-[11px] text-muted-foreground">{stat.label}</div>
                      <div className="mt-0.5 text-lg font-bold text-foreground">{stat.value}</div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                <Card className="border-border/60">
                  <CardContent className="p-5">
                    <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-foreground">
                      <Eye className="h-4 w-4 text-ct-green" />
                      Évolution des vues (dernières éditions)
                    </h3>
                    <MeasuredChart className="h-64 min-h-[256px] min-w-0" minHeight={256}>
                        <AreaChart data={dailyViews}>
                          <defs>
                            <linearGradient id="gV" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor={CG} stopOpacity={0.15} />
                              <stop offset="100%" stopColor={CG} stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f0ede6" />
                          <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#9CA3AF" }} />
                          <YAxis tick={{ fontSize: 11, fill: "#9CA3AF" }} />
                          <Tooltip contentStyle={TT} />
                          <Area type="monotone" dataKey="vues" stroke={CG} fill="url(#gV)" strokeWidth={2.5} />
                        </AreaChart>
                    </MeasuredChart>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
                <Card className="border-border/60">
                  <CardContent className="p-5">
                    <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-foreground">
                      <TrendingUp className="h-4 w-4 text-ct-green" />
                      Croissance des abonnements
                    </h3>
                    <MeasuredChart className="h-64 min-h-[256px] min-w-0" minHeight={256}>
                        <BarChart data={subscriptionGrowth}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f0ede6" />
                          <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#9CA3AF" }} />
                          <YAxis tick={{ fontSize: 11, fill: "#9CA3AF" }} />
                          <Tooltip contentStyle={TT} />
                          <Legend wrapperStyle={{ fontSize: "11px" }} />
                          <Bar dataKey="nouveaux" name="Nouveaux" fill={CGL} radius={[4, 4, 0, 0]} maxBarSize={24} />
                          <Line type="monotone" dataKey="total" name="Cumul" stroke={CG} strokeWidth={2.5} dot={false} />
                        </BarChart>
                    </MeasuredChart>
                  </CardContent>
                </Card>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Empty() {
  return <div className="flex h-40 items-center justify-center text-sm text-muted-foreground">Aucune donnée pour les filtres sélectionnés</div>;
}
