"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Clock,
  Mail,
  MailOpen,
  MousePointer2,
  RefreshCw,
  Search,
  Send,
  Users,
  XCircle,
  AlertTriangle,
  Inbox,
  Loader2,
  Copy,
  CalendarClock,
  Server,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useApp } from "@/contexts/AppContext";
import { apiCampaigns } from "@/lib/api";
import {
  getAudienceLabel,
  type Campaign,
  type CampaignRecipient,
} from "@/lib/data";

interface Props {
  campaignId: string;
}

const PROVIDER_LABELS: Record<string, string> = {
  gmail: "Gmail (SMTP)",
  mailersend: "MailerSend",
  resend: "Resend",
};

const STATUS_META: Record<
  string,
  { label: string; dot: string; pill: string; Icon: typeof CheckCircle2 }
> = {
  queued: {
    label: "En file",
    dot: "bg-slate-400",
    pill: "text-slate-700 bg-slate-100 border-slate-200",
    Icon: Clock,
  },
  sent: {
    label: "Envoyé",
    dot: "bg-blue-500",
    pill: "text-blue-700 bg-blue-50 border-blue-200",
    Icon: Send,
  },
  delivered: {
    label: "Délivré",
    dot: "bg-emerald-500",
    pill: "text-emerald-700 bg-emerald-50 border-emerald-200",
    Icon: CheckCircle2,
  },
  opened: {
    label: "Ouvert",
    dot: "bg-amber-500",
    pill: "text-amber-800 bg-amber-50 border-amber-200",
    Icon: MailOpen,
  },
  clicked: {
    label: "Cliqué",
    dot: "bg-violet-500",
    pill: "text-violet-700 bg-violet-50 border-violet-200",
    Icon: MousePointer2,
  },
  failed: {
    label: "Échec",
    dot: "bg-red-500",
    pill: "text-red-700 bg-red-50 border-red-200",
    Icon: XCircle,
  },
};

function formatDateTime(value?: string | null) {
  if (!value) return "—";
  try {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleString("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return value;
  }
}

function StatusPill({ status }: { status: string }) {
  const meta = STATUS_META[status] ?? STATUS_META.queued;
  const Icon = meta.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.pill}`}
    >
      <Icon className="h-3 w-3" />
      {meta.label}
    </span>
  );
}

interface KpiProps {
  label: string;
  value: string | number;
  hint?: string;
  Icon: typeof Send;
  accent: string;
}

function KpiCard({ label, value, hint, Icon, accent }: KpiProps) {
  return (
    <Card className="border-border/60 transition hover:border-border">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
            {label}
          </span>
          <div className={`flex h-7 w-7 items-center justify-center rounded-lg ${accent}`}>
            <Icon className="h-3.5 w-3.5" />
          </div>
        </div>
        <div className="mt-2 text-2xl font-extrabold tracking-tight text-foreground">
          {value}
        </div>
        {hint && (
          <div className="mt-1 text-[11px] text-muted-foreground">{hint}</div>
        )}
      </CardContent>
    </Card>
  );
}

export default function AdminCampaignDetail({ campaignId }: Props) {
  const router = useRouter();
  const { campaigns, settings, refreshData } = useApp();

  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [recipients, setRecipients] = useState<CampaignRecipient[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [recipPage, setRecipPage] = useState(1);
  const [recipPageSize, setRecipPageSize] = useState(20);

  // Hydrate from context cache while we fetch fresh data
  useEffect(() => {
    const cached = campaigns.find((c) => c.id === campaignId);
    if (cached) setCampaign(cached);
  }, [campaigns, campaignId]);

  const loadRecipients = useCallback(async () => {
    try {
      const rows = await apiCampaigns.recipients(campaignId);
      setRecipients(rows);
    } catch (err: any) {
      console.error("[AdminCampaignDetail] loadRecipients", err);
      toast.error("Impossible de charger la liste des destinataires.");
    }
  }, [campaignId]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      try {
        await loadRecipients();
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [loadRecipients]);

  // Effective provider falls back to platform-setting when the campaign was
  // sent before the provider column existed.
  const effectiveProvider = useMemo<string>(() => {
    return (
      campaign?.provider ||
      (settings as any)?.mailProvider ||
      "gmail"
    );
  }, [campaign?.provider, settings]);

  const providerLabel = PROVIDER_LABELS[effectiveProvider] ?? effectiveProvider;
  const isProviderTrackable =
    effectiveProvider === "resend" || effectiveProvider === "mailersend";

  // ── Stats are computed from the per-recipient rows (source of truth) ──
  // For "legacy" sent campaigns (created before per-recipient tracking, or
  // where rows could not be created), fall back to the aggregate counters
  // stored on the campaign itself so the dashboard isn't misleadingly empty.
  const hasRecipientRows = recipients.length > 0;
  const isSent = campaign?.status === "envoyée";
  const isLegacySend = isSent && !loading && !hasRecipientRows;

  const stats = useMemo(() => {
    if (hasRecipientRows) {
      const total = recipients.length;
      const failedRows = recipients.filter((r) => r.status === "failed");
      const sentRows = recipients.filter((r) => r.status !== "failed" && r.status !== "queued");
      const deliveredRows = recipients.filter(
        (r) => Boolean(r.deliveredAt) || ["delivered", "opened", "clicked"].includes(r.status),
      );
      const openedRows = recipients.filter(
        (r) => Boolean(r.openedAt) || ["opened", "clicked"].includes(r.status),
      );
      const clickedRows = recipients.filter(
        (r) => Boolean(r.clickedAt) || r.status === "clicked",
      );

      const sent = sentRows.length;
      const delivered = deliveredRows.length;
      const opened = openedRows.length;
      const clicked = clickedRows.length;
      const failed = failedRows.length;

      const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 100) : 0);

      return {
        total,
        sent,
        delivered,
        opened,
        clicked,
        failed,
        deliveryRate: pct(delivered, sent),
        openRate: pct(opened, delivered || sent),
        clickRate: pct(clicked, delivered || sent),
        failRate: pct(failed, total),
      };
    }

    // Legacy fallback to campaign aggregates
    const sent = campaign?.recipients ?? 0;
    const delivered = campaign?.delivered ?? 0;
    const opened = campaign?.opened ?? 0;
    const clicked = campaign?.clicked ?? 0;
    const failed = campaign?.failed ?? 0;
    const total = sent + failed;
    const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 100) : 0);
    return {
      total,
      sent,
      delivered,
      opened,
      clicked,
      failed,
      deliveryRate: pct(delivered, sent),
      openRate: pct(opened, delivered || sent),
      clickRate: pct(clicked, delivered || sent),
      failRate: pct(failed, total),
    };
  }, [recipients, hasRecipientRows, campaign]);

  const filteredRecipients = useMemo(() => {
    const needle = search.toLowerCase().trim();
    return recipients.filter((r) => {
      if (statusFilter !== "all") {
        if (statusFilter === "opened" && !(r.openedAt || r.status === "opened" || r.status === "clicked")) return false;
        if (statusFilter === "clicked" && !(r.clickedAt || r.status === "clicked")) return false;
        if (statusFilter === "delivered" && !(r.deliveredAt || ["delivered", "opened", "clicked"].includes(r.status))) return false;
        if (statusFilter === "failed" && r.status !== "failed") return false;
        if (statusFilter === "sent" && (r.status === "failed" || r.status === "queued")) return false;
      }
      if (!needle) return true;
      const hay = `${r.email} ${r.name ?? ""}`.toLowerCase();
      return hay.includes(needle);
    });
  }, [recipients, search, statusFilter]);

  const paginatedRecipients = useMemo(() => {
    const start = (recipPage - 1) * recipPageSize;
    return filteredRecipients.slice(start, start + recipPageSize);
  }, [filteredRecipients, recipPage, recipPageSize]);

  async function handleRefreshMetrics() {
    setRefreshing(true);
    try {
      const result = await apiCampaigns.refreshMetrics(campaignId);
      if (result.unsupportedProvider) {
        toast.info(
          `${providerLabel} n'expose pas le suivi détaillé d'ouverture/clic. Les chiffres affichés correspondent aux envois confirmés par SMTP.`,
        );
      } else {
        toast.success(
          `Métriques à jour — ${result.delivered} délivré(s), ${result.opened} ouvert(s), ${result.clicked} clic(s).`,
        );
      }
      await loadRecipients();
      await refreshData();
    } catch (err: any) {
      console.error("[refreshMetrics]", err);
      toast.error(err?.message || "Erreur lors de la mise à jour des métriques.");
    } finally {
      setRefreshing(false);
    }
  }

  async function copySubject() {
    if (!campaign?.subject) return;
    try {
      await navigator.clipboard.writeText(campaign.subject);
      toast.success("Objet copié.");
    } catch {
      toast.error("Impossible de copier.");
    }
  }

  if (!campaign) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin" />
          <p className="text-sm">Chargement de la campagne…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* ─────────────── Header ─────────────── */}
      <div className="flex flex-col gap-4 border-b border-border/60 pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push("/admin/campagnes")}
            title="Retour"
            className="mt-0.5 shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-foreground sm:text-2xl">
                {campaign.name}
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${isSent
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-amber-200 bg-amber-50 text-amber-700"
                  }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${isSent ? "bg-emerald-500" : "bg-amber-500 animate-pulse"}`} />
                {isSent ? "Envoyée" : "Brouillon"}
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5" />
                {getAudienceLabel(campaign.audience)}
              </span>
              {isSent && (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarClock className="h-3.5 w-3.5" />
                  Envoyée le {campaign.date}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Server className="h-3.5 w-3.5" />
                {providerLabel}
              </span>
            </div>
          </div>
        </div>
        {isSent && (
          <Button
            variant="outline"
            onClick={handleRefreshMetrics}
            disabled={refreshing}
            className="shrink-0"
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            Rafraîchir les métriques
          </Button>
        )}
      </div>

      {/* ─────────────── Email content preview ─────────────── */}
      <Card className="border-border/60 overflow-hidden">
        <div className="border-b border-border/60 bg-secondary/40 px-5 py-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                Objet
              </div>
              <div className="mt-0.5 truncate text-sm font-semibold text-foreground">
                {campaign.subject}
              </div>
            </div>
            <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={copySubject} title="Copier l'objet">
              <Copy className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
        <CardContent className="p-5">
          <div className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-lg border border-border/40 bg-background p-4 text-sm leading-relaxed text-foreground">
            {campaign.content}
          </div>
        </CardContent>
      </Card>

      {/* ─────────────── KPIs ─────────────── */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <KpiCard
          label="Destinataires"
          value={stats.total}
          Icon={Users}
          accent="bg-slate-100 text-slate-600"
        />
        <KpiCard
          label="Envoyés"
          value={stats.sent}
          Icon={Send}
          accent="bg-blue-100 text-blue-600"
        />
        <KpiCard
          label="Délivrés"
          value={stats.delivered}
          hint={`${stats.deliveryRate}% des envois`}
          Icon={CheckCircle2}
          accent="bg-emerald-100 text-emerald-600"
        />
        <KpiCard
          label="Ouverts"
          value={isProviderTrackable ? stats.opened : "—"}
          hint={isProviderTrackable ? `${stats.openRate}% des délivrés` : "Suivi indisponible"}
          Icon={MailOpen}
          accent="bg-amber-100 text-amber-600"
        />
        <KpiCard
          label="Cliqués"
          value={isProviderTrackable ? stats.clicked : "—"}
          hint={isProviderTrackable ? `${stats.clickRate}% des délivrés` : "Suivi indisponible"}
          Icon={MousePointer2}
          accent="bg-violet-100 text-violet-600"
        />
        <KpiCard
          label="Échecs"
          value={stats.failed}
          hint={`${stats.failRate}% du total`}
          Icon={XCircle}
          accent="bg-red-100 text-red-600"
        />
      </div>

      {/* ─────────────── Provider note ─────────────── */}
      {isLegacySend && (
        <Card className="border-blue-200 bg-blue-50/60">
          <CardContent className="flex items-start gap-3 p-4">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
            <div className="text-xs leading-relaxed text-blue-900">
              Cette campagne a été envoyée <strong>sans suivi par destinataire</strong>
              {" "}(soit elle est antérieure à la nouvelle infrastructure de tracking,
              soit l'envoi côté serveur a échoué pour les lignes individuelles).
              Les chiffres ci-dessus proviennent des compteurs stockés sur la
              campagne. Pour disposer du suivi complet (ouvertures, clics,
              destinataires individuels), <strong>dupliquez cette campagne</strong> et
              relancez-la.
            </div>
          </CardContent>
        </Card>
      )}
      {!isLegacySend && !isProviderTrackable && isSent && (
        <Card className="border-amber-200 bg-amber-50/60">
          <CardContent className="flex items-start gap-3 p-4">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div className="text-xs leading-relaxed text-amber-900">
              <strong>{providerLabel}</strong> n'expose pas d'API publique pour
              suivre les ouvertures et les clics. Les emails sont considérés
              <strong> délivrés</strong> dès que le serveur SMTP les accepte —
              c'est la métrique la plus fiable que ce fournisseur permet. Pour
              activer le suivi détaillé, configurez{" "}
              <strong>MailerSend</strong> ou <strong>Resend</strong> dans les
              paramètres de la plateforme.
            </div>
          </CardContent>
        </Card>
      )}

      {/* ─────────────── Filters ─────────────── */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 md:max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setRecipPage(1); }}
            placeholder="Rechercher un destinataire…"
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-2 overflow-x-auto">
          {[
            { value: "all", label: "Tous", count: recipients.length },
            { value: "sent", label: "Envoyés", count: stats.sent },
            { value: "delivered", label: "Délivrés", count: stats.delivered },
            { value: "opened", label: "Ouverts", count: stats.opened },
            { value: "clicked", label: "Cliqués", count: stats.clicked },
            { value: "failed", label: "Échecs", count: stats.failed },
          ].map((tab) => (
            <button
              key={tab.value}
              onClick={() => { setStatusFilter(tab.value); setRecipPage(1); }}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${statusFilter === tab.value
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-background text-muted-foreground hover:bg-secondary"
                }`}
            >
              {tab.label}
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${statusFilter === tab.value
                    ? "bg-background/20"
                    : "bg-secondary text-foreground"
                  }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* ─────────────── Recipients ─────────────── */}
      <Card className="border-border/60 overflow-hidden">
        <CardContent className="p-0">
          {loading ? (
            <div className="flex h-40 items-center justify-center text-muted-foreground">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Chargement…
            </div>
          ) : filteredRecipients.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-muted">
                <Inbox className="h-6 w-6 text-muted-foreground" />
              </div>
              <p className="text-sm font-semibold text-foreground">
                {recipients.length === 0
                  ? "Aucun destinataire enregistré"
                  : "Aucun résultat"}
              </p>
              <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                {recipients.length === 0
                  ? "Cette campagne n'a pas encore été envoyée, ou les destinataires n'ont pas pu être suivis."
                  : "Modifiez vos filtres ou votre recherche."}
              </p>
            </div>
          ) : (
            <>
              {/* Mobile cards */}
              <ul className="divide-y divide-border md:hidden">
                {paginatedRecipients.map((r) => (
                  <li key={r.id} className="space-y-2 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-foreground">
                          {r.name || r.email}
                        </div>
                        {r.name && (
                          <div className="truncate text-xs text-muted-foreground">
                            {r.email}
                          </div>
                        )}
                      </div>
                      <StatusPill status={r.status} />
                    </div>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
                      <div>
                        <div className="text-muted-foreground">Envoyé</div>
                        <div className="font-medium text-foreground">
                          {formatDateTime(r.sentAt)}
                        </div>
                      </div>
                      <div>
                        <div className="text-muted-foreground">Délivré</div>
                        <div className="font-medium text-foreground">
                          {formatDateTime(r.deliveredAt)}
                        </div>
                      </div>
                      <div>
                        <div className="text-muted-foreground">Ouvert</div>
                        <div className="font-medium text-foreground">
                          {formatDateTime(r.openedAt)}
                        </div>
                      </div>
                      <div>
                        <div className="text-muted-foreground">Cliqué</div>
                        <div className="font-medium text-foreground">
                          {formatDateTime(r.clickedAt)}
                        </div>
                      </div>
                    </div>
                    {r.errorMessage && (
                      <div className="rounded border border-red-200 bg-red-50 p-2 text-[11px] text-red-700">
                        {r.errorMessage}
                      </div>
                    )}
                  </li>
                ))}
              </ul>

              {/* Desktop table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-secondary/40">
                      <th className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        Destinataire
                      </th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        Statut
                      </th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        Envoyé
                      </th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        Délivré
                      </th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        Ouvert
                      </th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        Cliqué
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {paginatedRecipients.map((r) => (
                      <tr key={r.id} className="transition hover:bg-secondary/30">
                        <td className="px-4 py-3">
                          <div className="font-medium text-foreground">
                            {r.name || r.email}
                          </div>
                          {r.name && (
                            <div className="text-xs text-muted-foreground">
                              {r.email}
                            </div>
                          )}
                          {r.errorMessage && (
                            <div className="mt-1 text-[11px] text-red-700">
                              {r.errorMessage}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <StatusPill status={r.status} />
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {formatDateTime(r.sentAt)}
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {formatDateTime(r.deliveredAt)}
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {formatDateTime(r.openedAt)}
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {formatDateTime(r.clickedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* ── Pagination destinataires ── */}
      {filteredRecipients.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span>
              {Math.min((recipPage - 1) * recipPageSize + 1, filteredRecipients.length)}–{Math.min(recipPage * recipPageSize, filteredRecipients.length)} sur{" "}
              <span className="font-semibold text-foreground">{filteredRecipients.length}</span> destinataire{filteredRecipients.length > 1 ? "s" : ""}
            </span>
            <span className="text-border/70">·</span>
            <span>Afficher :</span>
            <div className="flex gap-1">
              {[10, 20, 50, 100].map((n) => (
                <button
                  key={n}
                  onClick={() => { setRecipPageSize(n); setRecipPage(1); }}
                  className={`min-w-[32px] rounded border px-2 py-0.5 text-xs font-semibold transition ${recipPageSize === n
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-background text-muted-foreground hover:bg-secondary"
                    }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <Button variant="outline" size="icon" className="h-8 w-8" disabled={recipPage === 1} onClick={() => setRecipPage(1)}>
              <ChevronsLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" className="h-8 w-8" disabled={recipPage === 1} onClick={() => setRecipPage((p) => p - 1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="min-w-[60px] text-center text-xs font-medium text-foreground">
              {recipPage} / {Math.max(1, Math.ceil(filteredRecipients.length / recipPageSize))}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              disabled={recipPage >= Math.ceil(filteredRecipients.length / recipPageSize)}
              onClick={() => setRecipPage((p) => p + 1)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              disabled={recipPage >= Math.ceil(filteredRecipients.length / recipPageSize)}
              onClick={() => setRecipPage(Math.ceil(filteredRecipients.length / recipPageSize))}
            >
              <ChevronsRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
