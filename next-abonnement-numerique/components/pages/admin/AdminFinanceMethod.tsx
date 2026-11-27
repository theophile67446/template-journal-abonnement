"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Filter,
  History,
  Loader2,
  Plug,
  Search,
  Settings2,
  SlidersHorizontal,
  TrendingUp,
  Trophy,
  XCircle,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  Tooltip as ReTooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Card, CardContent } from "@/components/ui/card";
import { MeasuredChart } from "@/components/ui/measured-chart";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useApp } from "@/contexts/AppContext";
import { apiPaymentTransactions } from "@/lib/api";
import { getCachedClientIp } from "@/lib/client-ip";
import { formatDateTime, parseFrDate, type PaymentTransaction } from "@/lib/data";
import {
  PAYMENT_METHODS,
  PAYMENT_PROVIDERS,
  PaymentMethodKey,
  PaymentProviderId,
  detectMethodKey,
  isProviderConfigured,
  providersForMethod,
} from "@/lib/payment-providers";

type DetailTab = "historique" | "fournisseurs" | "analytique";

const TABS: Array<{ value: DetailTab; icon: React.ElementType; label: string; description: string }> = [
  {
    value: "historique",
    icon: History,
    label: "Historique",
    description: "Liste complète des transactions",
  },
  {
    value: "fournisseurs",
    icon: Plug,
    label: "Fournisseurs",
    description: "Passerelles API disponibles",
  },
  {
    value: "analytique",
    icon: BarChart3,
    label: "Analytique",
    description: "Indicateurs et tendances",
  },
];

function parseAmount(amountStr: string | undefined): number {
  if (!amountStr) return 0;
  const digits = amountStr.replace(/[^\d]/g, "");
  return digits ? Number(digits) : 0;
}

function formatXAF(value: number): string {
  return `${value.toLocaleString("fr-FR")} FCFA`;
}

function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function monthLabel(d: Date): string {
  return d.toLocaleDateString("fr-FR", { month: "short", year: "2-digit" });
}

export default function AdminFinanceMethod({ methodKey }: { methodKey: PaymentMethodKey }) {
  const method = PAYMENT_METHODS.find((m) => m.key === methodKey)!;
  const {
    settings,
    subscriptions,
    subscribers,
    renewalIntents,
    paymentTransactions,
    persistEntity,
    refreshData,
    currentAdmin,
  } = useApp();
  const [activeTab, setActiveTab] = useState<DetailTab>("historique");
  const [busyTransactionId, setBusyTransactionId] = useState<string | null>(null);

  const methodTransactions = useMemo(
    () => {
      const realTransactions = paymentTransactions
        .filter((t) => t.method === methodKey)
        .map((t) => {
          const subscriber = subscribers.find((s) => s.id === t.subscriberId);
          const intent = renewalIntents.find((i) => i.id === t.renewalIntentId);
          const date = t.paidAt || t.createdAt || t.lastCheckedAt || new Date().toISOString();
          return {
            id: t.id,
            subscriberName: subscriber?.name ?? intent?.subscriberEmail ?? t.subscriberId,
            offer: intent?.offerName ?? "Renouvellement",
            startDate: date,
            amount: t.amount,
            amountNum: t.amountNum || parseAmount(t.amount),
            status: t.status,
            paymentMethod: t.provider,
            date: new Date(date),
            transaction: t,
          };
        });

      if (realTransactions.length > 0) {
        return realTransactions.sort((a, b) => b.date.getTime() - a.date.getTime());
      }

      return subscriptions
        .filter((s) => detectMethodKey(s.paymentMethod) === methodKey)
        .map((s) => ({ ...s, amountNum: parseAmount(s.amount), date: parseFrDate(s.startDate) }))
        .sort((a, b) => b.date.getTime() - a.date.getTime());
    },
    [paymentTransactions, subscribers, renewalIntents, subscriptions, methodKey]
  );

  async function confirmTransaction(transaction: PaymentTransaction) {
    if (!currentAdmin) {
      toast.error("Session admin expirée.");
      return;
    }

    setBusyTransactionId(transaction.id);
    try {
      const result = await apiPaymentTransactions.confirm(transaction.id);
      await persistEntity("activityLogs", "create", {
        actor: `${currentAdmin.name} (Admin)`,
        action: "Validation paiement renouvellement",
        target: transaction.internalReference,
        date: formatDateTime(new Date()),
        ip: await getCachedClientIp(),
      });
      await refreshData();
      toast.success(
        result.subscription
          ? "Paiement validé et abonnement activé."
          : "Paiement validé."
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Validation impossible.");
    } finally {
      setBusyTransactionId(null);
    }
  }

  async function recheckTransaction(transaction: PaymentTransaction) {
    setBusyTransactionId(transaction.id);
    try {
      await apiPaymentTransactions.recheck(transaction.id);
      await refreshData();
      toast.success("Transaction vérifiée.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Vérification impossible.");
    } finally {
      setBusyTransactionId(null);
    }
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2">
          <Link href="/admin/parametres?tab=finances">
            <ArrowLeft className="h-4 w-4 mr-1" /> Retour aux Finances
          </Link>
        </Button>
        <div className="flex items-center gap-4">
          <div
            className="h-14 w-14 rounded-2xl bg-white border-2 flex items-center justify-center shadow-sm"
            style={{ borderColor: method.color }}
          >
            <img src={method.logoUri} alt={method.name} className="h-9 w-9 object-contain" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
              {method.name}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">{method.description}</p>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[240px_1fr]">
        {/* ── Side nav (desktop) / Top tabs (mobile) ── */}
        <nav className="lg:sticky lg:top-6 lg:self-start">
          <ul className="flex gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1 lg:flex-col lg:overflow-visible">
            {TABS.map((tab) => (
              <li key={tab.value} className="shrink-0 lg:w-full">
                <button
                  type="button"
                  onClick={() => setActiveTab(tab.value)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors",
                    activeTab === tab.value
                      ? "bg-ct-green/10 text-ct-green"
                      : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                  )}
                >
                  <tab.icon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      activeTab === tab.value ? "text-ct-green" : "text-muted-foreground"
                    )}
                  />
                  <div className="min-w-0">
                    <div>{tab.label}</div>
                    <div className="hidden truncate text-[11px] font-normal text-muted-foreground/80 lg:block">
                      {tab.description}
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </nav>

        {/* ── Content ── */}
        <div>
          {activeTab === "historique" && (
            <HistoriqueTab
              transactions={methodTransactions}
              methodName={method.name}
              onConfirmTransaction={confirmTransaction}
              onRecheckTransaction={recheckTransaction}
              busyTransactionId={busyTransactionId}
            />
          )}
          {activeTab === "fournisseurs" && <FournisseursTab method={method.key} />}
          {activeTab === "analytique" && (
            <AnalytiqueTab
              methodKey={method.key}
              methodName={method.name}
              methodColor={method.color}
            />
          )}
        </div>
      </div>
    </div>
  );

  // ───────────────────────────── Historique ─────────────────────────────
  function HistoriqueTab({
    transactions,
    methodName,
    onConfirmTransaction,
    onRecheckTransaction,
    busyTransactionId,
  }: {
    transactions: Array<{
      id: string;
      subscriberName: string;
      offer: string;
      startDate: string;
      amount: string;
      amountNum: number;
      status: string;
      paymentMethod: string;
      date: Date;
      transaction?: PaymentTransaction;
    }>;
    methodName: string;
    onConfirmTransaction: (transaction: PaymentTransaction) => Promise<void>;
    onRecheckTransaction: (transaction: PaymentTransaction) => Promise<void>;
    busyTransactionId: string | null;
  }) {
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<string>("all");
    const [minAmount, setMinAmount] = useState<string>("");
    const [maxAmount, setMaxAmount] = useState<string>("");
    const [fromDate, setFromDate] = useState<string>("");
    const [toDate, setToDate] = useState<string>("");

    const activeFilterCount =
      (statusFilter !== "all" ? 1 : 0) +
      (minAmount ? 1 : 0) +
      (maxAmount ? 1 : 0) +
      (fromDate ? 1 : 0) +
      (toDate ? 1 : 0);

    const filtered = useMemo(() => {
      const q = search.trim().toLowerCase();
      const min = minAmount ? Number(minAmount) : null;
      const max = maxAmount ? Number(maxAmount) : null;
      const from = fromDate ? new Date(`${fromDate}T00:00:00`) : null;
      const to = toDate ? new Date(`${toDate}T23:59:59`) : null;
      return transactions.filter((t) => {
        if (q) {
          const blob = `${t.subscriberName} ${t.offer} ${t.paymentMethod} ${t.status} ${t.transaction?.internalReference ?? ""}`.toLowerCase();
          if (!blob.includes(q)) return false;
        }
        if (statusFilter !== "all" && t.status !== statusFilter) return false;
        if (min !== null && t.amountNum < min) return false;
        if (max !== null && t.amountNum > max) return false;
        if (from && t.date < from) return false;
        if (to && t.date > to) return false;
        return true;
      });
    }, [search, statusFilter, minAmount, maxAmount, fromDate, toDate, transactions]);

    const total = filtered.reduce((acc, t) => acc + t.amountNum, 0);

    function resetFilters() {
      setStatusFilter("all");
      setMinAmount("");
      setMaxAmount("");
      setFromDate("");
      setToDate("");
    }

    return (
      <Card className="border-none shadow-sm">
        <CardContent className="p-6 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold">Historique des transactions — {methodName}</h2>
              <p className="text-xs text-muted-foreground">
                {filtered.length} transaction{filtered.length > 1 ? "s" : ""} · Total{" "}
                {formatXAF(total)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Rechercher…"
                  className="pl-9 h-9"
                />
              </div>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-9 w-9 relative shrink-0"
                    title="Filtrer"
                    aria-label="Filtres"
                  >
                    <Filter className="h-4 w-4" />
                    {activeFilterCount > 0 && (
                      <span className="absolute -top-1 -right-1 h-4 min-w-4 px-1 rounded-full bg-primary text-[10px] font-bold text-primary-foreground flex items-center justify-center">
                        {activeFilterCount}
                      </span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-80 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">Filtres</p>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs"
                      onClick={resetFilters}
                      disabled={activeFilterCount === 0}
                    >
                      Réinitialiser
                    </Button>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Statut</Label>
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                      <SelectTrigger className="h-9 text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Tous</SelectItem>
                        <SelectItem value="actif">Actif</SelectItem>
                        <SelectItem value="paid">Payée</SelectItem>
                        <SelectItem value="pending_user_action">En attente client</SelectItem>
                        <SelectItem value="pending_provider">En attente opérateur</SelectItem>
                        <SelectItem value="failed">Échouée</SelectItem>
                        <SelectItem value="disputed">Litige</SelectItem>
                        <SelectItem value="expiré">Expiré</SelectItem>
                        <SelectItem value="annulé">Annulé</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label className="text-xs">Montant min</Label>
                      <Input
                        type="number"
                        value={minAmount}
                        onChange={(e) => setMinAmount(e.target.value)}
                        placeholder="0"
                        className="h-9 text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Montant max</Label>
                      <Input
                        type="number"
                        value={maxAmount}
                        onChange={(e) => setMaxAmount(e.target.value)}
                        placeholder="∞"
                        className="h-9 text-sm"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label className="text-xs">Du</Label>
                      <Input
                        type="date"
                        value={fromDate}
                        onChange={(e) => setFromDate(e.target.value)}
                        className="h-9 text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Au</Label>
                      <Input
                        type="date"
                        value={toDate}
                        onChange={(e) => setToDate(e.target.value)}
                        className="h-9 text-sm"
                      />
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed py-12 text-center text-sm text-muted-foreground">
              Aucune transaction enregistrée pour ce mode de paiement.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">Date</th>
                    <th className="px-4 py-3 text-left font-semibold">Abonné</th>
                    <th className="px-4 py-3 text-left font-semibold">Offre</th>
                    <th className="px-4 py-3 text-left font-semibold">Référence</th>
                    <th className="px-4 py-3 text-left font-semibold">Statut</th>
                    <th className="px-4 py-3 text-right font-semibold">Montant</th>
                    <th className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((t) => (
                    <tr key={t.id} className="border-t hover:bg-muted/30">
                      <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                        {t.startDate}
                      </td>
                      <td className="px-4 py-3 font-medium text-foreground">{t.subscriberName}</td>
                      <td className="px-4 py-3 text-muted-foreground">{t.offer}</td>
                      <td className="px-4 py-3 text-xs font-semibold text-muted-foreground">
                        {t.transaction?.internalReference ?? "-"}
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant="outline"
                          className={
                            t.status === "actif" || t.status === "paid"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : t.status === "pending_user_action" || t.status === "pending_provider" || t.status === "expiré"
                                ? "border-amber-200 bg-amber-50 text-amber-700"
                                : t.status === "failed" || t.status === "cancelled"
                                  ? "border-rose-200 bg-rose-50 text-rose-700"
                                : "border-slate-200 bg-slate-50 text-slate-700"
                          }
                        >
                          {t.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold whitespace-nowrap">
                        {formatXAF(t.amountNum)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {t.transaction ? (
                          <div className="flex justify-end gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 text-xs"
                              disabled={busyTransactionId === t.transaction.id}
                              onClick={() => onRecheckTransaction(t.transaction!)}
                            >
                              {busyTransactionId === t.transaction.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                "Vérifier"
                              )}
                            </Button>
                            {t.transaction.status !== "paid" && (
                              <Button
                                size="sm"
                                className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700"
                                disabled={busyTransactionId === t.transaction.id}
                                onClick={() => onConfirmTransaction(t.transaction!)}
                              >
                                Valider
                              </Button>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">Historique</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  // ───────────────────────────── Fournisseurs ─────────────────────────────
  function FournisseursTab({ method }: { method: PaymentMethodKey }) {
    const providers = providersForMethod(method);
    const methodDef = PAYMENT_METHODS.find((m) => m.key === method)!;
    const selected: string[] = (settings[methodDef.providersField] as string[] | undefined) ?? [];

    const [pendingProvider, setPendingProvider] = useState<PaymentProviderId | null>(null);
    const [pendingDeselect, setPendingDeselect] = useState<PaymentProviderId | null>(null);
    const [missingProvider, setMissingProvider] = useState<PaymentProviderId | null>(null);
    const [saving, setSaving] = useState(false);

    async function persistProviders(next: string[]) {
      setSaving(true);
      try {
        await persistEntity("settings", "update", {
          ...settings,
          [methodDef.providersField]: next,
        });
        const clientIp = await getCachedClientIp();
        await persistEntity("activityLogs", "create", {
          actor: `Admin (${currentAdmin?.role || "Super Admin"})`,
          action: "Mise à jour fournisseurs de paiement",
          target: `${methodDef.name} → ${next.join(", ") || "(aucun)"}`,
          date: formatDateTime(new Date()),
          ip: clientIp,
        });
        await refreshData();
        toast.success("Fournisseurs mis à jour.");
      } catch (error) {
        console.error("[fournisseurs:persist]", error);
        toast.error("Erreur lors de la sauvegarde.");
      } finally {
        setSaving(false);
      }
    }

    function onCheckChange(providerId: PaymentProviderId, checked: boolean) {
      if (checked) setPendingProvider(providerId);
      else setPendingDeselect(providerId);
    }

    async function confirmActivation() {
      if (!pendingProvider) return;
      const configured = isProviderConfigured(pendingProvider, settings);
      if (!configured) {
        setMissingProvider(pendingProvider);
        setPendingProvider(null);
        return;
      }
      const next = Array.from(new Set([...selected, pendingProvider]));
      setPendingProvider(null);
      await persistProviders(next);
    }

    async function confirmDeactivation() {
      if (!pendingDeselect) return;
      const next = selected.filter((p) => p !== pendingDeselect);
      setPendingDeselect(null);
      await persistProviders(next);
    }

    return (
      <Card className="border-none shadow-sm">
        <CardContent className="p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold">Fournisseurs API</h2>
              <p className="text-xs text-muted-foreground">
                Sélectionnez les passerelles utilisées pour ce mode de paiement. La configuration
                détaillée se fait dans <span className="font-medium">Paramètres → API</span>.
              </p>
            </div>
            {saving && (
              <Badge variant="secondary" className="gap-2">
                <Loader2 className="h-3 w-3 animate-spin" /> Enregistrement…
              </Badge>
            )}
          </div>

          <div className="space-y-3">
            {providers.map((p) => {
              const checked = selected.includes(p.id);
              const configured = isProviderConfigured(p.id, settings);
              return (
                <label
                  key={p.id}
                  htmlFor={`provider-${p.id}`}
                  className={`flex items-center justify-between gap-4 rounded-xl border p-4 cursor-pointer transition-colors ${
                    checked ? "border-primary/50 bg-primary/5" : "hover:bg-muted/40"
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <Checkbox
                      id={`provider-${p.id}`}
                      checked={checked}
                      disabled={saving}
                      onCheckedChange={(v) => onCheckChange(p.id, !!v)}
                      className="mt-0.5"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-foreground">{p.name}</p>
                        {configured ? (
                          <Badge
                            variant="outline"
                            className="gap-1 border-emerald-200 bg-emerald-50 text-[10px] text-emerald-700"
                          >
                            <CheckCircle2 className="h-3 w-3" /> Configuré
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="gap-1 border-amber-200 bg-amber-50 text-[10px] text-amber-700"
                          >
                            <XCircle className="h-3 w-3" /> Non configuré
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{p.description}</p>
                    </div>
                  </div>
                  <Button asChild variant="ghost" size="sm" className="text-xs gap-1.5">
                    <Link href="/admin/parametres?tab=api#payment-providers">
                      <Settings2 className="h-3.5 w-3.5" /> Configurer
                    </Link>
                  </Button>
                </label>
              );
            })}
          </div>
        </CardContent>

        <Dialog open={!!pendingProvider} onOpenChange={(o) => !o && setPendingProvider(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Activer ce fournisseur ?</DialogTitle>
              <DialogDescription>
                Vous êtes sur le point d&apos;activer{" "}
                <strong>
                  {PAYMENT_PROVIDERS.find((p) => p.id === pendingProvider)?.name}
                </strong>{" "}
                pour {methodDef.name}. Toute transaction sur ce mode pourra transiter par ce
                fournisseur.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setPendingProvider(null)}>
                Annuler
              </Button>
              <Button onClick={confirmActivation}>Confirmer</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={!!pendingDeselect} onOpenChange={(o) => !o && setPendingDeselect(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Désactiver ce fournisseur ?</DialogTitle>
              <DialogDescription>
                Les nouvelles transactions ne pourront plus utiliser{" "}
                <strong>
                  {PAYMENT_PROVIDERS.find((p) => p.id === pendingDeselect)?.name}
                </strong>
                .
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setPendingDeselect(null)}>
                Annuler
              </Button>
              <Button variant="destructive" onClick={confirmDeactivation}>
                Désactiver
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={!!missingProvider} onOpenChange={(o) => !o && setMissingProvider(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Configuration API requise</DialogTitle>
              <DialogDescription>
                Le fournisseur{" "}
                <strong>{PAYMENT_PROVIDERS.find((p) => p.id === missingProvider)?.name}</strong>{" "}
                n&apos;est pas encore configuré. Veuillez renseigner ses identifiants API avant de
                l&apos;activer.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setMissingProvider(null)}>
                Plus tard
              </Button>
              <Button asChild>
                <Link href="/admin/parametres?tab=api#payment-providers">
                  Aller à la configuration
                </Link>
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </Card>
    );
  }

  // ───────────────────────────── Analytique ─────────────────────────────
  function AnalytiqueTab({
    methodKey,
    methodName: _methodName,
    methodColor,
  }: {
    methodKey: PaymentMethodKey;
    methodName: string;
    methodColor: string;
  }) {
    const allTransactions = useMemo(
      () =>
        subscriptions.map((s) => ({
          ...s,
          amountNum: parseAmount(s.amount),
          date: parseFrDate(s.startDate),
          methodKey: detectMethodKey(s.paymentMethod),
        })),
      []
    );

    const myTx = allTransactions.filter((t) => t.methodKey === methodKey);

    // Default range: last 60 days
    const today = new Date();
    const defaultFrom = new Date(today.getFullYear(), today.getMonth() - 1, today.getDate());
    const [fromStr, setFromStr] = useState(() => defaultFrom.toISOString().slice(0, 10));
    const [toStr, setToStr] = useState(() => today.toISOString().slice(0, 10));

    const fromDate = useMemo(() => new Date(`${fromStr}T00:00:00`), [fromStr]);
    const toDate = useMemo(() => new Date(`${toStr}T23:59:59`), [toStr]);

    const rangeTx = myTx.filter((t) => t.date >= fromDate && t.date <= toDate);
    const rangeRevenue = rangeTx.reduce((a, t) => a + t.amountNum, 0);

    // Symmetrical previous range
    const rangeMs = toDate.getTime() - fromDate.getTime();
    const prevTo = new Date(fromDate.getTime() - 1);
    const prevFrom = new Date(prevTo.getTime() - rangeMs);
    const prevTx = myTx.filter((t) => t.date >= prevFrom && t.date <= prevTo);
    const prevRevenue = prevTx.reduce((a, t) => a + t.amountNum, 0);
    const rangeDelta = rangeRevenue - prevRevenue;
    const rangeDeltaPct =
      prevRevenue > 0 ? (rangeDelta / prevRevenue) * 100 : rangeRevenue > 0 ? 100 : 0;

    // This month vs last month
    const thisMonthStart = startOfMonth(today);
    const lastMonthStart = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const lastMonthEnd = new Date(thisMonthStart.getTime() - 1);
    const thisMonthRevenue = myTx
      .filter((t) => t.date >= thisMonthStart && t.date <= today)
      .reduce((a, t) => a + t.amountNum, 0);
    const lastMonthRevenue = myTx
      .filter((t) => t.date >= lastMonthStart && t.date <= lastMonthEnd)
      .reduce((a, t) => a + t.amountNum, 0);
    const monthDelta = thisMonthRevenue - lastMonthRevenue;
    const monthDeltaPct =
      lastMonthRevenue > 0
        ? (monthDelta / lastMonthRevenue) * 100
        : thisMonthRevenue > 0
          ? 100
          : 0;

    // 6-month growth curve
    const monthly = useMemo(() => {
      const series: Array<{ month: string; revenue: number; transactions: number }> = [];
      for (let i = 5; i >= 0; i--) {
        const start = new Date(today.getFullYear(), today.getMonth() - i, 1);
        const end =
          i === 0 ? today : new Date(today.getFullYear(), today.getMonth() - i + 1, 0, 23, 59, 59);
        const tx = myTx.filter((t) => t.date >= start && t.date <= end);
        series.push({
          month: monthLabel(start),
          revenue: tx.reduce((a, t) => a + t.amountNum, 0),
          transactions: tx.length,
        });
      }
      return series;
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [myTx]);

    // Method share
    const totals = useMemo(() => {
      const map: Record<string, number> = { om: 0, momo: 0, card: 0 };
      for (const t of allTransactions) {
        if (t.methodKey) map[t.methodKey] += t.amountNum;
      }
      return map;
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const totalAll = totals.om + totals.momo + totals.card;
    const myShare = totalAll > 0 ? (totals[methodKey] / totalAll) * 100 : 0;

    const ranking = (["om", "momo", "card"] as PaymentMethodKey[])
      .map((k) => ({ k, total: totals[k] }))
      .sort((a, b) => b.total - a.total);
    const myRank = ranking.findIndex((r) => r.k === methodKey) + 1;

    const shareData = (["om", "momo", "card"] as PaymentMethodKey[]).map((k) => {
      const def = PAYMENT_METHODS.find((m) => m.key === k)!;
      return {
        name: def.name,
        value: totals[k],
        color: def.color,
        isMe: k === methodKey,
      };
    });

    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard
            title="Ce mois-ci"
            value={formatXAF(thisMonthRevenue)}
            delta={monthDeltaPct}
            deltaLabel={`vs mois dernier (${formatXAF(lastMonthRevenue)})`}
            icon={TrendingUp}
            color={methodColor}
          />
          <KpiCard
            title="Sur la période"
            value={formatXAF(rangeRevenue)}
            delta={rangeDeltaPct}
            deltaLabel={`vs période précédente (${formatXAF(prevRevenue)})`}
            icon={BarChart3}
            color={methodColor}
          />
          <Card className="border-none shadow-sm">
            <CardContent className="p-5">
              <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                Part de marché
              </div>
              <div className="mt-2 text-2xl font-black text-foreground">
                {myShare.toFixed(1)}%
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                des revenus tous modes confondus
              </div>
            </CardContent>
          </Card>
          <Card className="border-none shadow-sm">
            <CardContent className="p-5">
              <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold flex items-center gap-1">
                <Trophy className="h-3.5 w-3.5" /> Classement
              </div>
              <div className="mt-2 text-2xl font-black text-foreground">
                #{myRank} <span className="text-sm font-medium text-muted-foreground">/ 3</span>
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                {myTx.length} transaction{myTx.length > 1 ? "s" : ""} · total{" "}
                {formatXAF(totals[methodKey])}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <ChartCard
            title="Croissance des revenus (6 mois)"
            fromStr={fromStr}
            toStr={toStr}
            onFromChange={setFromStr}
            onToChange={setToStr}
            footer={`${rangeTx.length} transaction(s) sur la période · ${formatXAF(rangeRevenue)}`}
          >
            <MeasuredChart className="h-full min-h-[240px] w-full min-w-0" minHeight={240}>
              <LineChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                <XAxis dataKey="month" stroke="#888" fontSize={11} />
                <YAxis stroke="#888" fontSize={11} />
                <ReTooltip formatter={(v) => formatXAF(Number(v))} labelStyle={{ color: "#444" }} />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  stroke={methodColor}
                  strokeWidth={2.5}
                  dot={{ fill: methodColor, r: 3 }}
                />
              </LineChart>
            </MeasuredChart>
          </ChartCard>

          <ChartCard
            title="Volume mensuel (transactions)"
            fromStr={fromStr}
            toStr={toStr}
            onFromChange={setFromStr}
            onToChange={setToStr}
          >
            <MeasuredChart className="h-full min-h-[240px] w-full min-w-0" minHeight={240}>
              <BarChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                <XAxis dataKey="month" stroke="#888" fontSize={11} />
                <YAxis stroke="#888" fontSize={11} allowDecimals={false} />
                <ReTooltip />
                <Bar dataKey="transactions" fill={methodColor} radius={[6, 6, 0, 0]} />
              </BarChart>
            </MeasuredChart>
          </ChartCard>

          <ChartCard
            title="Préférence vs autres modes"
            fromStr={fromStr}
            toStr={toStr}
            onFromChange={setFromStr}
            onToChange={setToStr}
            extraFooter={
              <div className="flex flex-wrap gap-3 mt-2">
                {shareData.map((s) => (
                  <div key={s.name} className="flex items-center gap-1.5 text-xs">
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-full"
                      style={{ background: s.color }}
                    />
                    <span className={s.isMe ? "font-semibold" : "text-muted-foreground"}>
                      {s.name}
                    </span>
                  </div>
                ))}
              </div>
            }
          >
            <MeasuredChart className="h-full min-h-[240px] w-full min-w-0" minHeight={240}>
              <PieChart>
                <Pie
                  data={shareData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={90}
                  paddingAngle={2}
                >
                  {shareData.map((entry, i) => (
                    <Cell
                      key={i}
                      fill={entry.color}
                      stroke={entry.isMe ? "#0f172a" : "transparent"}
                      strokeWidth={entry.isMe ? 2 : 0}
                    />
                  ))}
                </Pie>
                <ReTooltip formatter={(v) => formatXAF(Number(v))} />
              </PieChart>
            </MeasuredChart>
          </ChartCard>

          <ChartCard
            title="Comparatif revenus par mode"
            fromStr={fromStr}
            toStr={toStr}
            onFromChange={setFromStr}
            onToChange={setToStr}
          >
            <MeasuredChart className="h-full min-h-[240px] w-full min-w-0" minHeight={240}>
              <BarChart
                data={shareData.map((s) => ({ name: s.name, revenue: s.value, color: s.color }))}
                layout="vertical"
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                <XAxis type="number" stroke="#888" fontSize={11} />
                <YAxis dataKey="name" type="category" stroke="#888" fontSize={11} width={110} />
                <ReTooltip formatter={(v) => formatXAF(Number(v))} />
                <Bar dataKey="revenue" radius={[0, 6, 6, 0]}>
                  {shareData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </MeasuredChart>
          </ChartCard>
        </div>
      </div>
    );
  }
}

function ChartCard({
  title,
  children,
  fromStr,
  toStr,
  onFromChange,
  onToChange,
  footer,
  extraFooter,
}: {
  title: string;
  children: React.ReactNode;
  fromStr: string;
  toStr: string;
  onFromChange: (v: string) => void;
  onToChange: (v: string) => void;
  footer?: string;
  extraFooter?: React.ReactNode;
}) {
  return (
    <Card className="border-none shadow-sm">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-2 mb-4">
          <h3 className="text-sm font-semibold">{title}</h3>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 -mr-1 -mt-1 text-muted-foreground hover:text-foreground"
                title="Filtrer la période"
                aria-label="Filtrer"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-72 p-4 space-y-3">
              <p className="text-sm font-semibold">Période</p>
              <div className="space-y-1">
                <Label className="text-xs">Du</Label>
                <Input
                  type="date"
                  value={fromStr}
                  onChange={(e) => onFromChange(e.target.value)}
                  className="h-9 text-sm"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Au</Label>
                <Input
                  type="date"
                  value={toStr}
                  onChange={(e) => onToChange(e.target.value)}
                  className="h-9 text-sm"
                />
              </div>
            </PopoverContent>
          </Popover>
        </div>
        <div className="h-64 min-h-[1px] min-w-0">{children}</div>
        {footer && (
          <p className="text-[11px] text-muted-foreground mt-2">{footer}</p>
        )}
        {extraFooter}
      </CardContent>
    </Card>
  );
}

function KpiCard({
  title,
  value,
  delta,
  deltaLabel,
  icon: Icon,
  color,
}: {
  title: string;
  value: string;
  delta: number;
  deltaLabel: string;
  icon: React.ElementType;
  color: string;
}) {
  const positive = delta >= 0;
  return (
    <Card className="border-none shadow-sm">
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
            {title}
          </div>
          <div
            className="h-8 w-8 rounded-lg flex items-center justify-center"
            style={{ background: `${color}1a`, color }}
          >
            <Icon className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2 text-2xl font-black text-foreground">{value}</div>
        <div
          className={`flex items-center gap-1 text-xs font-semibold mt-1 ${
            positive ? "text-emerald-600" : "text-rose-600"
          }`}
        >
          {positive ? (
            <ArrowUpRight className="h-3 w-3" />
          ) : (
            <ArrowDownRight className="h-3 w-3" />
          )}
          {Math.abs(delta).toFixed(1)}%
        </div>
        <div className="text-[11px] text-muted-foreground mt-0.5 truncate">{deltaLabel}</div>
      </CardContent>
    </Card>
  );
}
