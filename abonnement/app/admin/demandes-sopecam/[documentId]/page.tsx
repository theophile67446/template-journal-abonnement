"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Phone,
  Mail,
  Loader2,
  Tag,
  CalendarDays,
  ShieldCheck,
  ShieldOff,
} from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { hasPermission } from "@/lib/rbac";
import {
  getSubscriptionLead,
  updateSubscriptionLeadStatus,
  type SubscriptionLead,
  type LeadStatus,
  LEAD_STATUS_LABELS,
  LEAD_STATUS_COLORS,
  LEAD_CATEGORY_LABELS,
} from "@/lib/subscription-leads";
import { cn } from "@/lib/utils";

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function fmtDate(iso: string): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("fr-FR", {
      dateStyle: "full",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[160px_1fr] gap-x-4 border-b border-gray-100 py-3 last:border-0">
      <dt className="text-sm font-medium text-gray-500">{label}</dt>
      <dd className="text-sm text-gray-900 break-words">{value ?? "—"}</dd>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Unauthorized screen
// ─────────────────────────────────────────────────────────────────────────────

function UnauthorizedScreen() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-50">
        <ShieldOff className="h-8 w-8 text-red-400" aria-hidden="true" />
      </div>
      <div>
        <p className="text-lg font-semibold text-gray-900">Accès non autorisé</p>
        <p className="mt-1 text-sm text-gray-500">
          Vous n'avez pas la permission d'accéder à cette demande.
        </p>
        <p className="mt-0.5 text-xs text-gray-400">
          Rôle requis : <span className="font-medium">Commercial SOPECAM</span> ou{" "}
          <span className="font-medium">Super Admin</span>.
        </p>
      </div>
      <Link
        href="/admin"
        className="mt-2 inline-flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour au tableau de bord
      </Link>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Inner page (rendered only when authorized)
// ─────────────────────────────────────────────────────────────────────────────

function LeadDetailInner({ documentId }: { documentId: string }) {
  const router = useRouter();

  const [lead, setLead] = useState<SubscriptionLead | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // ── Fetch lead ──────────────────────────────────────────────────────────
  const loadLead = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getSubscriptionLead(documentId);
      setLead(data);
      setNotes(data.adminNotes ?? "");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur de chargement.");
    } finally {
      setLoading(false);
    }
  }, [documentId]);

  useEffect(() => {
    loadLead();
  }, [loadLead]);

  // ── Save status/notes ───────────────────────────────────────────────────
  const handleSave = async (status: LeadStatus) => {
    if (!lead) return;
    setSaving(true);
    setSaveError(null);
    setSaveSuccess(false);
    try {
      const updated = await updateSubscriptionLeadStatus(documentId, status, notes);
      setLead(updated);
      setNotes(updated.adminNotes ?? "");
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "Erreur lors de la sauvegarde.");
    } finally {
      setSaving(false);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // Render states
  // ─────────────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  if (error || !lead) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <XCircle className="mx-auto mb-4 h-12 w-12 text-red-400" />
        <p className="mb-6 text-gray-600">{error ?? "Demande introuvable."}</p>
        <Link
          href="/admin/demandes-sopecam"
          className="inline-flex items-center gap-2 rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour à la liste
        </Link>
      </div>
    );
  }

  const statusColor = LEAD_STATUS_COLORS[lead.status];
  const statusLabel = LEAD_STATUS_LABELS[lead.status];

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 space-y-6">
      {/* ── Fil d'Ariane / retour ────────────────────────────────────── */}
      <nav className="flex items-center gap-2 text-sm text-gray-500">
        <Link href="/admin/demandes-sopecam" className="flex items-center gap-1 hover:text-gray-900 transition-colors">
          <ArrowLeft className="h-4 w-4" />
          Demandes SOPECAM
        </Link>
        <span>/</span>
        <span className="truncate text-gray-900 max-w-[240px]">{lead.fullName}</span>
      </nav>

      {/* ── En-tête ───────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{lead.fullName}</h1>
          <p className="mt-1 text-sm text-gray-500">Réf. {lead.documentId}</p>
        </div>
        <span className={cn("rounded-full px-3 py-1 text-sm font-semibold", statusColor)}>
          {statusLabel}
        </span>
      </div>

      {/* ── Informations contact ──────────────────────────────────────── */}
      <section className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <h2 className="border-b border-gray-100 px-5 py-3 text-sm font-semibold uppercase tracking-wide text-gray-500">
          Contact
        </h2>
        <dl className="px-5">
          <InfoRow label="Nom complet" value={lead.fullName} />
          <InfoRow
            label="Email"
            value={
              <a
                href={`mailto:${lead.email}`}
                className="inline-flex items-center gap-1 text-[#066833] hover:underline"
              >
                <Mail className="h-3.5 w-3.5" />
                {lead.email}
              </a>
            }
          />
          <InfoRow
            label="Téléphone"
            value={
              <a
                href={`tel:${lead.phone}`}
                className="inline-flex items-center gap-1 text-[#066833] hover:underline"
              >
                <Phone className="h-3.5 w-3.5" />
                {lead.phone}
              </a>
            }
          />
        </dl>
      </section>

      {/* ── Offre sélectionnée ────────────────────────────────────────── */}
      <section className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <h2 className="border-b border-gray-100 px-5 py-3 text-sm font-semibold uppercase tracking-wide text-gray-500">
          Offre
        </h2>
        <dl className="px-5">
          <InfoRow
            label="Produit"
            value={
              <span className="flex items-center gap-1.5">
                <Tag className="h-3.5 w-3.5 text-gray-400" />
                {lead.productLabel}
              </span>
            }
          />
          <InfoRow label="Code produit" value={<code className="rounded bg-gray-100 px-1.5 py-0.5 text-xs">{lead.productCode}</code>} />
          <InfoRow label="Catégorie" value={LEAD_CATEGORY_LABELS[lead.productCategory] ?? lead.productCategory} />
          <InfoRow label="Prix" value={lead.priceLabel ?? "Non précisé"} />
          <InfoRow label="Source" value={lead.source} />
        </dl>
      </section>

      {/* ── Historique statut ─────────────────────────────────────────── */}
      <section className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <h2 className="border-b border-gray-100 px-5 py-3 text-sm font-semibold uppercase tracking-wide text-gray-500">
          Historique
        </h2>
        <div className="px-5 py-4">
          <ol className="relative border-l border-gray-200 ml-3 space-y-4">
            <li className="ml-4">
              <div className="absolute -left-1.5 mt-1 h-3 w-3 rounded-full border border-white bg-gray-400" />
              <p className="text-sm font-medium text-gray-800">Demande soumise</p>
              <p className="mt-0.5 flex items-center gap-1 text-xs text-gray-500">
                <CalendarDays className="h-3 w-3" />
                {fmtDate(lead.submittedAt)}
              </p>
            </li>
            {lead.status !== "pending" && (
              <li className="ml-4">
                <div className={cn("absolute -left-1.5 mt-1 h-3 w-3 rounded-full border border-white", {
                  "bg-blue-400": lead.status === "contacted",
                  "bg-green-500": lead.status === "converted",
                  "bg-gray-500": lead.status === "rejected",
                })} />
                <p className="text-sm font-medium text-gray-800">
                  {LEAD_STATUS_LABELS[lead.status]}
                </p>
                <p className="mt-0.5 text-xs text-gray-400">Statut actuel</p>
              </li>
            )}
          </ol>
        </div>
      </section>

      {/* ── Actions rapides ───────────────────────────────────────────── */}
      <section className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <h2 className="border-b border-gray-100 px-5 py-3 text-sm font-semibold uppercase tracking-wide text-gray-500">
          Actions
        </h2>
        <div className="px-5 py-4 space-y-4">
          {/* Contacter */}
          <div className="flex flex-wrap gap-3">
            <a
              href={`mailto:${lead.email}?subject=Votre demande SOPECAM — ${lead.productLabel}`}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
            >
              <Mail className="h-4 w-4" />
              Contacter par email
            </a>
            <a
              href={`tel:${lead.phone}`}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
            >
              <Phone className="h-4 w-4" />
              Appeler
            </a>
          </div>

          {/* Notes admin */}
          <div>
            <label htmlFor="adminNotes" className="mb-1.5 block text-sm font-medium text-gray-700">
              Notes internes
            </label>
            <textarea
              id="adminNotes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={2000}
              rows={4}
              placeholder="Observations, suivi, résultat de l'appel…"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-[#066833] focus:outline-none focus:ring-1 focus:ring-[#066833] resize-none"
            />
            <p className="mt-1 text-right text-xs text-gray-400">{notes.length}/2000</p>
          </div>

          {/* Boutons statut */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => handleSave("contacted")}
              disabled={saving || lead.status === "contacted"}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
              Marquer contacté
            </button>
            <button
              onClick={() => handleSave("converted")}
              disabled={saving || lead.status === "converted"}
              className="inline-flex items-center gap-2 rounded-lg bg-[#066833] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#055a2c] disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              Marquer converti
            </button>
            <button
              onClick={() => handleSave("rejected")}
              disabled={saving || lead.status === "rejected"}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
              Marquer rejeté
            </button>
          </div>

          {saveError && (
            <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">{saveError}</p>
          )}
          {saveSuccess && (
            <p className="rounded-lg bg-green-50 px-4 py-2 text-sm text-green-700">
              Modifications enregistrées.
            </p>
          )}
        </div>
      </section>

      {/* ── Retour ───────────────────────────────────────────────────────── */}
      <div className="pb-8">
        <Link
          href="/admin/demandes-sopecam"
          className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour à la liste des demandes
        </Link>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Page export — guard RBAC avant de monter l'inner
// ─────────────────────────────────────────────────────────────────────────────

export default function LeadDetailPage() {
  const { currentAdmin } = useApp();
  const { documentId } = useParams<{ documentId: string }>();

  if (!hasPermission(currentAdmin?.role, "leads-sopecam.view")) {
    return <UnauthorizedScreen />;
  }

  return <LeadDetailInner documentId={documentId} />;
}
