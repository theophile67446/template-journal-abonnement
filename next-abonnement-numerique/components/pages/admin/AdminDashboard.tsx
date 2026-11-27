"use client";

import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Clock,
  CreditCard,
  Headphones,
  Newspaper,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MeasuredChart } from "@/components/ui/measured-chart";
import { useApp } from "@/contexts/AppContext";
import { formatCurrency, parseFrDate } from "@/lib/data";

const CHART_COLORS = ["#0ea5e9", "#8b5cf6", "#f97316", "#14b8a6", "#eab308", "#d946ef"];

function isInMonth(date: Date, year: number, month: number) {
  return date.getFullYear() === year && date.getMonth() === month;
}

function parseAmount(value: string): number {
  const numeric = Number((value ?? "").replace(/[^\d]/g, ""));
  return Number.isFinite(numeric) ? numeric : 0;
}

function formatDelta(current: number, previous: number, suffix = ""): string {
  const delta = current - previous;
  const sign = delta > 0 ? "+" : "";
  return `${sign}${delta.toLocaleString("fr-FR")}${suffix}`;
}

export default function AdminDashboard() {
  const { activityLogs, subscribers, subscriptions, editions, supportTickets } = useApp();

  const today = new Date();
  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth();
  const previousMonthDate = new Date(currentYear, currentMonth - 1, 1);
  const previousYear = previousMonthDate.getFullYear();
  const previousMonth = previousMonthDate.getMonth();

  // ── KPI 1: Active subscribers (real subscriber count, not subscription count) ──
  const activeSubscribers = subscribers.filter((s) => s.status === "actif").length;
  const newSubscribersThisMonth = subscribers.filter((s) => {
    const d = parseFrDate(s.createdAt);
    return isInMonth(d, currentYear, currentMonth);
  }).length;
  const newSubscribersLastMonth = subscribers.filter((s) => {
    const d = parseFrDate(s.createdAt);
    return isInMonth(d, previousYear, previousMonth);
  }).length;

  // ── KPI 2: Monthly revenue (subscriptions started in current month) ──
  const monthlyRevenueAmount = subscriptions
    .filter((sub) => isInMonth(parseFrDate(sub.startDate), currentYear, currentMonth))
    .reduce((total, sub) => total + parseAmount(sub.amount), 0);
  const previousMonthRevenueAmount = subscriptions
    .filter((sub) => isInMonth(parseFrDate(sub.startDate), previousYear, previousMonth))
    .reduce((total, sub) => total + parseAmount(sub.amount), 0);
  const revenueDelta = monthlyRevenueAmount - previousMonthRevenueAmount;
  const revenuePct =
    previousMonthRevenueAmount > 0
      ? Math.round((revenueDelta / previousMonthRevenueAmount) * 100)
      : monthlyRevenueAmount > 0
        ? 100
        : 0;

  // ── KPI 3: Editions published this month ──
  const publishedEditions = editions.filter((e) => e.status === "published").length;
  const publishedThisMonth = editions.filter(
    (e) => e.status === "published" && isInMonth(parseFrDate(e.date), currentYear, currentMonth)
  ).length;
  const publishedLastMonth = editions.filter(
    (e) => e.status === "published" && isInMonth(parseFrDate(e.date), previousYear, previousMonth)
  ).length;

  // ── KPI 4: Subscriptions expiring within 7 days ──
  const expiringSoon = subscriptions.filter((subscription) => {
    const diff = Math.ceil(
      (parseFrDate(subscription.endDate).getTime() - today.getTime()) / 86400000
    );
    return subscription.status === "actif" && diff >= 0 && diff <= 7;
  }).length;

  const draftEditions = editions.filter((edition) => edition.status === "draft").length;
  const blockedAccounts = subscribers.filter((subscriber) => subscriber.status === "suspendu").length;
  const pendingTickets = supportTickets.filter((ticket) => ticket.status !== "résolu").length;

  // Build monthly data from the last 6 months using real date parsing
  const monthlyData = (() => {
    const now = new Date();
    const months: { month: string; abonnes: number }[] = [];
    const monthNames = ["Jan", "Fev", "Mar", "Avr", "Mai", "Juin", "Juil", "Aout", "Sep", "Oct", "Nov", "Dec"];
    for (let i = 5; i >= 0; i--) {
      const targetDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const targetMonth = targetDate.getMonth();
      const targetYear = targetDate.getFullYear();
      const count = subscribers.filter((s) => {
        const d = parseFrDate(s.createdAt);
        return d.getMonth() === targetMonth && d.getFullYear() === targetYear;
      }).length;
      months.push({ month: monthNames[targetMonth], abonnes: count });
    }
    return months;
  })();

  const categoryData = Object.entries(
    subscribers.reduce<Record<string, number>>((accumulator, subscriber) => {
      accumulator[subscriber.category] = (accumulator[subscriber.category] || 0) + 1;
      return accumulator;
    }, {})
  ).map(([name, value], index) => ({
    name,
    value,
    color: CHART_COLORS[index % CHART_COLORS.length],
  }));

  const kpiCards = [
    {
      label: "Abonnes actifs",
      value: activeSubscribers.toLocaleString("fr-FR"),
      icon: Users,
      trend: `${formatDelta(newSubscribersThisMonth, newSubscribersLastMonth)} ce mois`,
      up: newSubscribersThisMonth >= newSubscribersLastMonth,
      color: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Revenus mensuels",
      value: formatCurrency(monthlyRevenueAmount),
      icon: CreditCard,
      trend:
        previousMonthRevenueAmount > 0
          ? `${revenuePct >= 0 ? "+" : ""}${revenuePct}% vs mois dernier`
          : monthlyRevenueAmount > 0
            ? "Premier mois"
            : "Aucun revenu",
      up: revenueDelta >= 0,
      color: "bg-blue-50 text-blue-600",
    },
    {
      label: "Editions publiees",
      value: publishedEditions.toLocaleString("fr-FR"),
      icon: Newspaper,
      trend: `${formatDelta(publishedThisMonth, publishedLastMonth)} ce mois`,
      up: publishedThisMonth >= publishedLastMonth,
      color: "bg-violet-50 text-violet-600",
    },
    {
      label: "Abonnements a relancer",
      value: expiringSoon.toLocaleString("fr-FR"),
      icon: AlertTriangle,
      trend: "Sous 7 jours",
      up: expiringSoon === 0,
      color: "bg-amber-50 text-amber-600",
    },
  ];

  const alerts = [
    {
      label: "Comptes bloques a debloquer",
      value: blockedAccounts,
      detail: "Verifier les depassements d'appareils et les suspensions manuelles.",
      tone: "border-red-200 bg-red-50 text-red-700",
    },
    {
      label: "Tickets support en attente",
      value: pendingTickets,
      detail: "Les demandes PDF et renouvellement doivent etre traitees en priorite.",
      tone: "border-blue-200 bg-blue-50 text-blue-700",
    },
    {
      label: "Editions en brouillon",
      value: draftEditions,
      detail: "Completer la validation editoriale avant publication.",
      tone: "border-amber-200 bg-amber-50 text-amber-700",
    },
  ];

  const recommendedActions = [
    {
      title: "Relancer les abonnements a risque",
      description: `${expiringSoon} abonnement(s) expirent dans les 7 prochains jours.`,
      action: "Ouvrir les notifications",
    },
    {
      title: "Vider la file support",
      description: `${pendingTickets} ticket(s) necessitent une action cote support.`,
      action: "Traiter les tickets",
    },
    {
      title: "Publier ou corriger les brouillons",
      description: `${draftEditions} edition(s) sont encore hors kiosque.`,
      action: "Verifier les editions",
    },
  ];

  return (
    <div className="space-y-7">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((card, index) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            <Card className="border-border/60 transition-shadow hover:shadow-md">
              <CardContent className="p-5">
                <div className="mb-3 flex items-start justify-between">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${card.color}`}>
                    <card.icon className="h-5 w-5" />
                  </div>
                  <div className={`flex items-center gap-0.5 text-xs font-semibold ${card.up ? "text-emerald-600" : "text-red-500"}`}>
                    {card.up ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
                    {card.trend}
                  </div>
                </div>
                <div className="mb-1 text-sm text-muted-foreground">{card.label}</div>
                <div className="text-xl font-bold text-foreground">{card.value}</div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="lg:col-span-2">
          <Card className="border-border/60">
            <CardContent className="p-5">
              <h3 className="mb-4 text-sm font-bold text-foreground">Evolution recente des abonnes</h3>
              <MeasuredChart className="h-64 min-h-[256px] min-w-0" minHeight={256}>
                  <BarChart data={monthlyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0ede6" />
                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#9CA3AF" }} />
                    <YAxis tick={{ fontSize: 12, fill: "#9CA3AF" }} />
                    <Tooltip
                      contentStyle={{
                        background: "white",
                        border: "1px solid #e5e1d8",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                    />
                    <Bar dataKey="abonnes" fill="#1B4332" radius={[4, 4, 0, 0]} />
                  </BarChart>
              </MeasuredChart>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
          <Card className="border-border/60">
            <CardContent className="p-5">
              <h3 className="mb-4 text-sm font-bold text-foreground">Repartition par categorie</h3>
              <MeasuredChart className="h-48 min-h-[192px] min-w-0" minHeight={192}>
                  <PieChart>
                    <Pie
                      data={categoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={75}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {categoryData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: "white",
                        border: "1px solid #e5e1d8",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                    />
                  </PieChart>
              </MeasuredChart>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {categoryData.map((category) => (
                  <div key={category.name} className="flex items-center gap-2 text-[11px]">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: category.color }} />
                    <span className="truncate text-muted-foreground">{category.name}</span>
                    <span className="ml-auto font-semibold text-foreground">{category.value}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.15fr,0.85fr]">
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.28 }}>
          <Card className="border-border/60">
            <CardContent className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-sm font-bold text-foreground">Points de vigilance</h3>
                <span className="rounded-full bg-secondary px-2.5 py-1 text-[10px] font-semibold text-muted-foreground">
                  Priorite operationnelle
                </span>
              </div>
              <div className="space-y-3">
                {alerts.map((alert) => (
                  <div key={alert.label} className={`rounded-2xl border p-4 ${alert.tone}`}>
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-bold">{alert.label}</div>
                        <p className="mt-1 text-xs opacity-85">{alert.detail}</p>
                      </div>
                      <div className="text-2xl font-bold">{alert.value}</div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.32 }}>
          <Card className="border-border/60">
            <CardContent className="p-5">
              <div className="mb-4 flex items-center gap-2">
                <Headphones className="h-4 w-4 text-ct-green" />
                <h3 className="text-sm font-bold text-foreground">Actions recommandees</h3>
              </div>
              <div className="space-y-3">
                {recommendedActions.map((item) => (
                  <div key={item.title} className="rounded-2xl border border-border bg-secondary/30 p-4">
                    <div className="text-sm font-semibold text-foreground">{item.title}</div>
                    <p className="mt-1 text-xs text-muted-foreground">{item.description}</p>
                    <Button variant="outline" size="sm" className="mt-3">
                      {item.action}
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <Card className="border-border/60">
          <CardContent className="p-0">
            <div className="border-b border-border px-5 py-4">
              <h3 className="text-sm font-bold text-foreground">Activite recente</h3>
            </div>
            <div className="divide-y divide-border">
              {activityLogs.slice(0, 6).map((log) => (
                <div key={log.id} className="flex items-center gap-4 px-5 py-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ct-green/5">
                    <Clock className="h-4 w-4 text-ct-green" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm text-foreground">
                      <span className="font-semibold">{log.actor}</span> — {log.action} →{" "}
                      <span className="font-medium">{log.target}</span>
                    </div>
                  </div>
                  <span className="shrink-0 text-[11px] text-muted-foreground">{log.date}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
