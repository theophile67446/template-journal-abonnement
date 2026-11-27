import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  Users, TrendingUp, Clock, CheckCircle, XCircle, Download,
  Search, Filter, ChevronLeft, ChevronRight, Eye, RefreshCw,
  FileText, Megaphone, Banknote, ArrowUpDown, BarChart2, LogOut
} from "lucide-react";

// ── Types ──────────────────────────────────────────────────────────────────

type OfferType = "subscription" | "advertising";
type Status = "pending" | "confirmed" | "paid" | "cancelled";
type PaymentMethod = "cash" | "transfer";

interface Subscription {
  id: number;
  reference: string;
  offerType: OfferType;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  city: string;
  company?: string | null;
  offerDetails: string;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  status: Status;
  receiptUrl?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

// ── Helpers ────────────────────────────────────────────────────────────────

function formatFCFA(n: number) {
  return new Intl.NumberFormat("fr-FR").format(n) + " FCFA";
}

function formatDate(d: Date | string) {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  }).format(new Date(d));
}

function getOfferLabel(offerDetails: string): string {
  try { return JSON.parse(offerDetails).label ?? "—"; } catch { return offerDetails; }
}

const STATUS_CONFIG: Record<Status, { label: string; color: string; icon: React.ReactNode }> = {
  pending:   { label: "En attente",  color: "bg-amber-100 text-amber-800 border-amber-200",   icon: <Clock className="w-3 h-3" /> },
  confirmed: { label: "Confirmé",    color: "bg-blue-100 text-blue-800 border-blue-200",      icon: <CheckCircle className="w-3 h-3" /> },
  paid:      { label: "Payé",        color: "bg-green-100 text-green-800 border-green-200",   icon: <CheckCircle className="w-3 h-3" /> },
  cancelled: { label: "Annulé",      color: "bg-red-100 text-red-800 border-red-200",         icon: <XCircle className="w-3 h-3" /> },
};

function StatusBadge({ status }: { status: Status }) {
  const c = STATUS_CONFIG[status];
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${c.color}`}>
      {c.icon}{c.label}
    </span>
  );
}

// ── Stat Card ──────────────────────────────────────────────────────────────

function StatCard({ title, value, sub, icon, color }: {
  title: string; value: string | number; sub?: string;
  icon: React.ReactNode; color: string;
}) {
  return (
    <Card className="border-0 shadow-sm">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">{title}</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
            {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
          </div>
          <div className={`p-2.5 rounded-xl ${color}`}>{icon}</div>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Detail Dialog ──────────────────────────────────────────────────────────

function SubscriptionDetail({ sub, onClose, onStatusChange }: {
  sub: Subscription; onClose: () => void;
  onStatusChange: (id: number, status: Status) => void;
}) {
  const updateMutation = trpc.admin.updateStatus.useMutation({
    onSuccess: () => { toast.success("Statut mis à jour"); onStatusChange(sub.id, sub.status); },
    onError: (e) => toast.error("Erreur : " + e.message),
  });

  const offerLabel = getOfferLabel(sub.offerDetails);
  let offerDetails = "";
  try { offerDetails = JSON.parse(sub.offerDetails).details ?? ""; } catch {}

  return (
    <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2 text-green-900">
          <FileText className="w-5 h-5" />
          Souscription {sub.reference}
        </DialogTitle>
      </DialogHeader>

      <div className="space-y-4 mt-2">
        {/* Status */}
        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500">Statut actuel :</span>
            <StatusBadge status={sub.status} />
          </div>
          <Select
            value={sub.status}
            onValueChange={(v) => updateMutation.mutate({ id: sub.id, status: v as Status })}
          >
            <SelectTrigger className="w-36 h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="pending">En attente</SelectItem>
              <SelectItem value="confirmed">Confirmé</SelectItem>
              <SelectItem value="paid">Payé</SelectItem>
              <SelectItem value="cancelled">Annulé</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Subscriber */}
        <div>
          <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Souscripteur</h4>
          <div className="grid grid-cols-2 gap-2 text-sm">
            {[
              ["Nom", `${sub.firstName} ${sub.lastName}`],
              ["Email", sub.email],
              ["Téléphone", sub.phone],
              ["Ville", sub.city],
              ...(sub.company ? [["Entreprise", sub.company]] : []),
            ].map(([k, v]) => (
              <div key={k} className="col-span-1">
                <span className="text-gray-400 text-xs">{k}</span>
                <p className="font-medium text-gray-800 truncate">{v}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Offer */}
        <div>
          <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Offre souscrite</h4>
          <div className="bg-green-50 border border-green-200 rounded-lg p-3 space-y-1.5">
            <div className="flex items-center gap-2">
              {sub.offerType === "subscription"
                ? <FileText className="w-4 h-4 text-green-700" />
                : <Megaphone className="w-4 h-4 text-blue-700" />}
              <span className="font-semibold text-green-900">{offerLabel}</span>
            </div>
            {offerDetails && <p className="text-sm text-gray-600">{offerDetails}</p>}
            <div className="flex items-center justify-between pt-1 border-t border-green-200">
              <span className="text-sm text-gray-500">
                {sub.paymentMethod === "cash" ? "💵 Espèces" : "🏦 Virement"}
              </span>
              <span className="font-bold text-green-800 text-lg">{formatFCFA(sub.totalAmount)}</span>
            </div>
          </div>
        </div>

        {/* Dates */}
        <div className="text-xs text-gray-400 flex justify-between">
          <span>Créé le {formatDate(sub.createdAt)}</span>
          <span>Modifié le {formatDate(sub.updatedAt)}</span>
        </div>

        {/* Receipt */}
        {sub.receiptUrl && (
          <a
            href={sub.receiptUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 w-full py-2.5 bg-green-800 hover:bg-green-900 text-white rounded-lg text-sm font-medium transition-colors"
          >
            <Download className="w-4 h-4" />
            Télécharger le reçu PDF
          </a>
        )}
      </div>
    </DialogContent>
  );
}

// ── Main Dashboard ─────────────────────────────────────────────────────────

export default function AdminDashboard() {
  const { user, loading, isAuthenticated } = useAuth();

  // Filters
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [offerType, setOfferType] = useState<"all" | OfferType>("all");
  const [status, setStatus] = useState<"all" | Status>("all");
  const [paymentMethod, setPaymentMethod] = useState<"all" | PaymentMethod>("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortBy, setSortBy] = useState<"createdAt" | "totalAmount" | "lastName">("createdAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [selectedSub, setSelectedSub] = useState<Subscription | null>(null);

  // Debounce search
  const handleSearch = (v: string) => {
    setSearch(v);
    clearTimeout((window as any)._searchTimer);
    (window as any)._searchTimer = setTimeout(() => {
      setDebouncedSearch(v);
      setPage(1);
    }, 400);
  };

  // Data
  const statsQuery = trpc.admin.stats.useQuery(undefined, { enabled: isAuthenticated && user?.role === "admin" });
  const listQuery = trpc.admin.listSubscriptions.useQuery(
    {
      page,
      pageSize: 15,
      offerType,
      status,
      paymentMethod,
      search: debouncedSearch || undefined,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
      sortBy,
      sortDir,
    },
    { enabled: isAuthenticated && user?.role === "admin" }
  );

  const utils = trpc.useUtils();
  const exportMutation = trpc.admin.exportCsv.useMutation({
    onSuccess: ({ csv, count }) => {
      const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `sopecam-souscriptions-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`${count} souscription(s) exportée(s)`);
    },
    onError: (e) => toast.error("Export échoué : " + e.message),
  });

  const handleStatusChange = () => {
    utils.admin.listSubscriptions.invalidate();
    utils.admin.stats.invalidate();
    if (selectedSub) {
      utils.admin.getSubscription.invalidate();
    }
  };

  const stats = statsQuery.data;
  const list = listQuery.data;

  // ── Auth guard ──
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-green-800 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-gray-500 text-sm">Chargement...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-sm text-center shadow-lg border-0">
          <CardContent className="p-8">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Users className="w-8 h-8 text-green-800" />
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Accès administrateur</h2>
            <p className="text-gray-500 text-sm mb-6">Connectez-vous pour accéder au tableau de bord SOPECAM.</p>
            <Button
              className="w-full bg-green-800 hover:bg-green-900 text-white"
              onClick={() => { sessionStorage.setItem('adminRedirect', '/admin'); window.location.href = getLoginUrl(); }}
            >
              Se connecter
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (user?.role !== "admin") {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-sm text-center shadow-lg border-0">
          <CardContent className="p-8">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <XCircle className="w-8 h-8 text-red-600" />
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Accès refusé</h2>
            <p className="text-gray-500 text-sm mb-6">
              Votre compte ne dispose pas des droits administrateur.
              Contactez l'équipe SOPECAM pour obtenir l'accès.
            </p>
            <Button variant="outline" onClick={() => window.location.href = "/"}>
              Retour à l'accueil
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-green-900 text-white shadow-lg sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-white rounded-lg px-2.5 py-1">
              <span className="font-black text-green-900 text-sm">SOPECAM</span>
            </div>
            <div className="hidden sm:block">
              <p className="text-xs text-green-300 leading-none">Tableau de bord</p>
              <p className="font-semibold text-sm leading-tight">Administration</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-green-300 text-sm hidden sm:block">{user.name ?? user.email}</span>
            <Button
              size="sm"
              variant="outline"
              className="border-green-600 text-green-200 hover:bg-green-800 hover:text-white bg-transparent text-xs"
              onClick={() => window.location.href = "/"}
            >
              <LogOut className="w-3.5 h-3.5 mr-1" />
              Quitter
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">

        {/* Page title */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Souscriptions</h1>
            <p className="text-sm text-gray-500 mt-0.5">Gestion des souscriptions Salon Promote</p>
          </div>
          <Button
            onClick={() => exportMutation.mutate({ offerType, status, dateFrom: dateFrom || undefined, dateTo: dateTo || undefined })}
            disabled={exportMutation.isPending}
            className="bg-green-800 hover:bg-green-900 text-white gap-2"
          >
            {exportMutation.isPending
              ? <RefreshCw className="w-4 h-4 animate-spin" />
              : <Download className="w-4 h-4" />}
            Exporter CSV
          </Button>
        </div>

        {/* Stats cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {statsQuery.isLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Card key={i} className="border-0 shadow-sm">
                <CardContent className="p-5">
                  <Skeleton className="h-4 w-24 mb-2" />
                  <Skeleton className="h-8 w-16" />
                </CardContent>
              </Card>
            ))
          ) : stats ? (
            <>
              <StatCard
                title="Total souscriptions"
                value={stats.total}
                sub="depuis le lancement"
                icon={<Users className="w-5 h-5 text-green-700" />}
                color="bg-green-100"
              />
              <StatCard
                title="Montant total"
                value={formatFCFA(stats.totalAmount)}
                sub="toutes offres confondues"
                icon={<Banknote className="w-5 h-5 text-blue-700" />}
                color="bg-blue-100"
              />
              <StatCard
                title="En attente"
                value={stats.byStatus["pending"] ?? 0}
                sub="paiements à confirmer"
                icon={<Clock className="w-5 h-5 text-amber-700" />}
                color="bg-amber-100"
              />
              <StatCard
                title="Payées"
                value={stats.byStatus["paid"] ?? 0}
                sub="souscriptions actives"
                icon={<CheckCircle className="w-5 h-5 text-emerald-700" />}
                color="bg-emerald-100"
              />
            </>
          ) : null}
        </div>

        {/* Filters */}
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex flex-wrap gap-3 items-end">
              {/* Search */}
              <div className="flex-1 min-w-[200px] relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Nom, email, référence, ville..."
                  value={search}
                  onChange={(e) => handleSearch(e.target.value)}
                  className="pl-9 h-9 text-sm"
                />
              </div>

              {/* Offer type */}
              <Select value={offerType} onValueChange={(v) => { setOfferType(v as any); setPage(1); }}>
                <SelectTrigger className="w-40 h-9 text-sm">
                  <SelectValue placeholder="Type d'offre" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les types</SelectItem>
                  <SelectItem value="subscription">Abonnement</SelectItem>
                  <SelectItem value="advertising">Publicité</SelectItem>
                </SelectContent>
              </Select>

              {/* Status */}
              <Select value={status} onValueChange={(v) => { setStatus(v as any); setPage(1); }}>
                <SelectTrigger className="w-36 h-9 text-sm">
                  <SelectValue placeholder="Statut" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous statuts</SelectItem>
                  <SelectItem value="pending">En attente</SelectItem>
                  <SelectItem value="confirmed">Confirmé</SelectItem>
                  <SelectItem value="paid">Payé</SelectItem>
                  <SelectItem value="cancelled">Annulé</SelectItem>
                </SelectContent>
              </Select>

              {/* Payment */}
              <Select value={paymentMethod} onValueChange={(v) => { setPaymentMethod(v as any); setPage(1); }}>
                <SelectTrigger className="w-36 h-9 text-sm">
                  <SelectValue placeholder="Paiement" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous modes</SelectItem>
                  <SelectItem value="cash">Espèces</SelectItem>
                  <SelectItem value="transfer">Virement</SelectItem>
                </SelectContent>
              </Select>

              {/* Date range */}
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
                  className="h-9 px-2 text-sm border border-input rounded-md bg-background text-foreground"
                />
                <span className="text-gray-400 text-xs">→</span>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
                  className="h-9 px-2 text-sm border border-input rounded-md bg-background text-foreground"
                />
              </div>

              {/* Reset */}
              {(search || offerType !== "all" || status !== "all" || paymentMethod !== "all" || dateFrom || dateTo) && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9 text-xs text-gray-500"
                  onClick={() => {
                    setSearch(""); setDebouncedSearch(""); setOfferType("all");
                    setStatus("all"); setPaymentMethod("all"); setDateFrom(""); setDateTo(""); setPage(1);
                  }}
                >
                  <XCircle className="w-3.5 h-3.5 mr-1" />
                  Réinitialiser
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Table */}
        <Card className="border-0 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  {[
                    { label: "Référence", key: null },
                    { label: "Souscripteur", key: "lastName" },
                    { label: "Offre", key: null },
                    { label: "Montant", key: "totalAmount" },
                    { label: "Paiement", key: null },
                    { label: "Statut", key: null },
                    { label: "Date", key: "createdAt" },
                    { label: "", key: null },
                  ].map(({ label, key }) => (
                    <th
                      key={label}
                      className={`px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap ${key ? "cursor-pointer hover:text-gray-800 select-none" : ""}`}
                      onClick={() => {
                        if (!key) return;
                        const k = key as "createdAt" | "totalAmount" | "lastName";
                        if (sortBy === k) setSortDir(d => d === "asc" ? "desc" : "asc");
                        else { setSortBy(k); setSortDir("desc"); }
                        setPage(1);
                      }}
                    >
                      <span className="flex items-center gap-1">
                        {label}
                        {key && <ArrowUpDown className="w-3 h-3 opacity-50" />}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {listQuery.isLoading ? (
                  Array.from({ length: 8 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 8 }).map((_, j) => (
                        <td key={j} className="px-4 py-3">
                          <Skeleton className="h-4 w-full" />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : list?.data.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-16 text-center text-gray-400">
                      <BarChart2 className="w-10 h-10 mx-auto mb-3 opacity-30" />
                      <p className="font-medium">Aucune souscription trouvée</p>
                      <p className="text-xs mt-1">Modifiez vos filtres ou attendez les premières souscriptions.</p>
                    </td>
                  </tr>
                ) : (
                  list?.data.map((sub) => (
                    <tr
                      key={sub.id}
                      className="hover:bg-green-50/50 transition-colors cursor-pointer"
                      onClick={() => setSelectedSub(sub as Subscription)}
                    >
                      <td className="px-4 py-3">
                        <span className="font-mono text-xs font-bold text-green-800 bg-green-50 px-2 py-0.5 rounded">
                          {sub.reference}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900">{sub.firstName} {sub.lastName}</p>
                        <p className="text-xs text-gray-400 truncate max-w-[160px]">{sub.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          {sub.offerType === "subscription"
                            ? <FileText className="w-3.5 h-3.5 text-green-600 flex-shrink-0" />
                            : <Megaphone className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" />}
                          <span className="truncate max-w-[140px] text-gray-700">
                            {getOfferLabel(sub.offerDetails)}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-semibold text-gray-900 whitespace-nowrap">
                        {formatFCFA(sub.totalAmount)}
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-xs text-gray-500">
                          {sub.paymentMethod === "cash" ? "💵 Espèces" : "🏦 Virement"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={sub.status as Status} />
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">
                        {formatDate(sub.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 w-7 p-0 text-gray-400 hover:text-green-800"
                          onClick={(e) => { e.stopPropagation(); setSelectedSub(sub as Subscription); }}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {list && list.totalPages > 1 && (
            <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between bg-gray-50">
              <p className="text-xs text-gray-500">
                {((page - 1) * 15) + 1}–{Math.min(page * 15, list.total)} sur {list.total} souscriptions
              </p>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 w-7 p-0"
                  disabled={page === 1}
                  onClick={() => setPage(p => p - 1)}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                {Array.from({ length: Math.min(list.totalPages, 7) }, (_, i) => {
                  const p = i + 1;
                  return (
                    <Button
                      key={p}
                      variant={p === page ? "default" : "outline"}
                      size="sm"
                      className={`h-7 w-7 p-0 text-xs ${p === page ? "bg-green-800 hover:bg-green-900 text-white border-green-800" : ""}`}
                      onClick={() => setPage(p)}
                    >
                      {p}
                    </Button>
                  );
                })}
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 w-7 p-0"
                  disabled={page === list.totalPages}
                  onClick={() => setPage(p => p + 1)}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </Card>

        {/* Summary by type */}
        {stats && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-2 pt-4 px-5">
                <CardTitle className="text-sm font-semibold text-gray-600 uppercase tracking-wider">
                  Répartition par type
                </CardTitle>
              </CardHeader>
              <CardContent className="px-5 pb-4 space-y-2">
                {[
                  { key: "subscription", label: "Abonnements", icon: <FileText className="w-4 h-4 text-green-600" />, color: "bg-green-500" },
                  { key: "advertising", label: "Publicités", icon: <Megaphone className="w-4 h-4 text-blue-600" />, color: "bg-blue-500" },
                ].map(({ key, label, icon, color }) => {
                  const cnt = stats.byType[key] ?? 0;
                  const pct = stats.total > 0 ? Math.round((cnt / stats.total) * 100) : 0;
                  return (
                    <div key={key}>
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-1.5 text-sm text-gray-700">{icon}{label}</div>
                        <span className="text-sm font-bold text-gray-900">{cnt} <span className="text-gray-400 font-normal text-xs">({pct}%)</span></span>
                      </div>
                      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-2 pt-4 px-5">
                <CardTitle className="text-sm font-semibold text-gray-600 uppercase tracking-wider">
                  Répartition par statut
                </CardTitle>
              </CardHeader>
              <CardContent className="px-5 pb-4 space-y-2">
                {(["pending", "confirmed", "paid", "cancelled"] as Status[]).map((s) => {
                  const cnt = stats.byStatus[s] ?? 0;
                  const pct = stats.total > 0 ? Math.round((cnt / stats.total) * 100) : 0;
                  const cfg = STATUS_CONFIG[s];
                  return (
                    <div key={s}>
                      <div className="flex items-center justify-between mb-1">
                        <StatusBadge status={s} />
                        <span className="text-sm font-bold text-gray-900">{cnt} <span className="text-gray-400 font-normal text-xs">({pct}%)</span></span>
                      </div>
                      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            s === "paid" ? "bg-green-500" :
                            s === "confirmed" ? "bg-blue-500" :
                            s === "pending" ? "bg-amber-400" : "bg-red-400"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </div>
        )}
      </main>

      {/* Detail Dialog */}
      <Dialog open={!!selectedSub} onOpenChange={(o) => !o && setSelectedSub(null)}>
        {selectedSub && (
          <SubscriptionDetail
            sub={selectedSub}
            onClose={() => setSelectedSub(null)}
            onStatusChange={(id, newStatus) => {
              setSelectedSub(prev => prev ? { ...prev, status: newStatus } : null);
              handleStatusChange();
            }}
          />
        )}
      </Dialog>
    </div>
  );
}
