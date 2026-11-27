"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Inbox, Loader2, Search, ShieldOff, X } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { hasPermission } from "@/lib/rbac";
import {
  listSubscriptionLeads,
  updateSubscriptionLeadStatus,
  LEAD_STATUS_LABELS,
  LEAD_STATUS_COLORS,
  LEAD_CATEGORY_LABELS,
  type LeadStatus,
  type SubscriptionLead,
} from "@/lib/subscription-leads";

// ─────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────

const STATUS_OPTIONS: { value: LeadStatus | ""; label: string }[] = [
  { value: "", label: "Tous les statuts" },
  { value: "pending",   label: "En attente" },
  { value: "contacted", label: "Contacté" },
  { value: "converted", label: "Converti" },
  { value: "rejected",  label: "Rejeté" },
];

const PAGE_SIZE = 20;

// ─────────────────────────────────────────────────────────────
// Detail Panel
// ─────────────────────────────────────────────────────────────

interface DetailPanelProps {
  lead: SubscriptionLead;
  onClose: () => void;
  onSaved: (updated: SubscriptionLead) => void;
}

function DetailPanel({ lead, onClose, onSaved }: DetailPanelProps) {
  const [status, setStatus] = useState<LeadStatus>(lead.status);
  const [notes, setNotes] = useState<string>(lead.adminNotes ?? "");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saved, setSaved] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  // Sync quand le lead change
  useEffect(() => {
    setStatus(lead.status);
    setNotes(lead.adminNotes ?? "");
    setSaved(false);
    setSaveError("");
  }, [lead.documentId, lead.status, lead.adminNotes]);

  // Fermeture Escape
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const isDirty = status !== lead.status || notes !== (lead.adminNotes ?? "");

  async function handleSave() {
    setSaving(true);
    setSaveError("");
    setSaved(false);
    try {
      const updated = await updateSubscriptionLeadStatus(lead.documentId, status, notes || null);
      onSaved(updated);
      setSaved(true);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Erreur lors de l'enregistrement.");
    } finally {
      setSaving(false);
    }
  }

  function formatDate(iso: string) {
    if (!iso) return "—";
    try {
      return new Intl.DateTimeFormat("fr-FR", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  }

  return (
    <div className="flex h-full flex-col">
      {/* Header panneau */}
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <div>
          <p className="font-semibold text-foreground">{lead.fullName}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{lead.email}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer le panneau"
          className="rounded-md p-1.5 text-muted-foreground transition hover:bg-secondary hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Corps scrollable */}
      <div ref={panelRef} className="flex-1 overflow-y-auto px-5 py-5 space-y-5">

        {/* Bloc informations */}
        <section>
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Informations
          </p>
          <dl className="space-y-2.5 text-sm">
            <Row label="Téléphone"  value={lead.phone} />
            <Row label="Produit"    value={lead.productLabel} />
            <Row label="Catégorie"  value={LEAD_CATEGORY_LABELS[lead.productCategory] ?? lead.productCategory} />
            <Row label="Tarif"      value={lead.priceLabel ?? "—"} />
            <Row label="Source"     value={lead.source} />
            <Row label="Référence"  value={lead.documentId} mono />
            <Row label="Soumis le"  value={formatDate(lead.submittedAt)} />
          </dl>
        </section>

        {/* Actions admin */}
        <section className="border-t border-border pt-5">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Actions admin
          </p>

          {/* Statut */}
          <label className="block text-xs font-medium text-foreground mb-1.5">
            Statut
          </label>
          <select
            value={status}
            onChange={(e) => { setStatus(e.target.value as LeadStatus); setSaved(false); }}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ct-green"
          >
            {STATUS_OPTIONS.filter((o) => o.value !== "").map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>

          {/* Notes */}
          <label className="mt-4 block text-xs font-medium text-foreground mb-1.5">
            Notes admin
          </label>
          <textarea
            value={notes}
            onChange={(e) => { setNotes(e.target.value); setSaved(false); }}
            rows={4}
            placeholder="Observations, suivi, date de contact…"
            className="w-full resize-y rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-ct-green"
          />

          {saveError && (
            <p className="mt-2 text-xs text-red-500">{saveError}</p>
          )}
          {saved && (
            <p className="mt-2 text-xs text-ct-green">Enregistré avec succès.</p>
          )}

          <button
            type="button"
            onClick={handleSave}
            disabled={saving || !isDirty}
            className="mt-3 flex min-h-[38px] w-full items-center justify-center gap-2 rounded-md bg-ct-green px-4 py-2 text-sm font-semibold text-white transition hover:bg-ct-green/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (
              <><Loader2 className="h-4 w-4 animate-spin" />Enregistrement…</>
            ) : (
              "Enregistrer"
            )}
          </button>
        </section>
      </div>
    </div>
  );
}

function Row({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex gap-2">
      <dt className="w-24 shrink-0 text-muted-foreground">{label}</dt>
      <dd className={`min-w-0 flex-1 break-all text-foreground ${mono ? "font-mono text-xs" : ""}`}>
        {value || "—"}
      </dd>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────────

function AdminSubscriptionLeadsInner() {
  const [leads, setLeads] = useState<SubscriptionLead[]>([]);
  const [total, setTotal] = useState(0);
  const [pageCount, setPageCount] = useState(1);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<LeadStatus | "">("");
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedLead, setSelectedLead] = useState<SubscriptionLead | null>(null);

  const load = useCallback(async (p: number, status: LeadStatus | "", q: string) => {
    setLoading(true);
    setError("");
    try {
      const result = await listSubscriptionLeads({ page: p, pageSize: PAGE_SIZE, status, search: q });
      setLeads(result.data);
      setTotal(result.meta.pagination.total);
      setPageCount(result.meta.pagination.pageCount);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur de chargement.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(page, statusFilter, search);
  }, [load, page, statusFilter, search]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  function handleClearSearch() {
    setSearchInput("");
    setSearch("");
    setPage(1);
  }

  function handleStatusChange(value: LeadStatus | "") {
    setStatusFilter(value);
    setPage(1);
  }

  function handleLeadSaved(updated: SubscriptionLead) {
    setLeads((prev) => prev.map((l) => l.documentId === updated.documentId ? { ...l, ...updated } : l));
    setSelectedLead((prev) => prev?.documentId === updated.documentId ? { ...prev, ...updated } : prev);
  }

  function formatDate(iso: string) {
    if (!iso) return "—";
    try {
      return new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short" }).format(new Date(iso));
    } catch {
      return iso;
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col">

      {/* Header */}
      <div className="border-b border-border bg-background px-6 py-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Inbox className="h-5 w-5 text-ct-green" />
            <div>
              <h1 className="text-lg font-bold text-foreground">Demandes SOPECAM</h1>
              <p className="text-xs text-muted-foreground">
                {total} demande{total !== 1 ? "s" : ""} au total
              </p>
            </div>
          </div>

          {/* Filtres */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Filtre statut */}
            <select
              value={statusFilter}
              onChange={(e) => handleStatusChange(e.target.value as LeadStatus | "")}
              className="rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ct-green"
            >
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>

            {/* Recherche */}
            <form onSubmit={handleSearch} className="flex items-center gap-1">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Nom ou email…"
                  className="rounded-md border border-border bg-background py-2 pl-8 pr-8 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-ct-green w-48"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    aria-label="Effacer la recherche"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                className="rounded-md border border-border bg-background px-3 py-2 text-sm font-medium text-foreground transition hover:bg-secondary"
              >
                Rechercher
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Corps — table + panneau latéral */}
      <div className="flex min-h-0 flex-1">

        {/* Table */}
        <div className={`flex min-h-0 flex-1 flex-col overflow-hidden transition-all duration-200 ${selectedLead ? "hidden md:flex" : "flex"}`}>
          <div className="flex-1 overflow-auto">
            {loading ? (
              <div className="flex items-center justify-center py-24 text-muted-foreground">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Chargement…
              </div>
            ) : error ? (
              <div className="px-6 py-12 text-center text-sm text-red-500">{error}</div>
            ) : leads.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 text-center text-muted-foreground">
                <Inbox className="mb-3 h-10 w-10 opacity-30" />
                <p className="text-sm font-medium">Aucune demande</p>
                <p className="mt-1 text-xs">
                  {search || statusFilter ? "Modifiez les filtres pour voir d'autres résultats." : "Les demandes de la landing /promote apparaîtront ici."}
                </p>
              </div>
            ) : (
              <table className="min-w-full divide-y divide-border text-sm">
                <thead className="sticky top-0 bg-secondary/80 backdrop-blur-sm">
                  <tr>
                    {["Date", "Nom", "Email", "Téléphone", "Produit", "Prix", "Statut"].map((h) => (
                      <th
                        key={h}
                        scope="col"
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-background">
                  {leads.map((lead) => {
                    const isSelected = selectedLead?.documentId === lead.documentId;
                    return (
                      <tr
                        key={lead.documentId}
                        onClick={() => setSelectedLead(isSelected ? null : lead)}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? "bg-ct-green/5 ring-1 ring-inset ring-ct-green/20"
                            : "hover:bg-secondary/50"
                        }`}
                      >
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                          {formatDate(lead.submittedAt)}
                        </td>
                        <td className="px-4 py-3 font-medium text-foreground whitespace-nowrap">
                          {lead.fullName}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {lead.email}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                          {lead.phone}
                        </td>
                        <td className="max-w-[180px] truncate px-4 py-3 text-muted-foreground">
                          {lead.productLabel}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-muted-foreground tabular-nums">
                          {lead.priceLabel ?? "—"}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${LEAD_STATUS_COLORS[lead.status]}`}
                          >
                            {LEAD_STATUS_LABELS[lead.status]}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {/* Pagination */}
          {pageCount > 1 && (
            <div className="flex items-center justify-between border-t border-border bg-background px-4 py-3">
              <p className="text-xs text-muted-foreground">
                Page {page} / {pageCount} — {total} résultat{total !== 1 ? "s" : ""}
              </p>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="rounded-md p-1.5 text-muted-foreground transition hover:bg-secondary disabled:opacity-40"
                  aria-label="Page précédente"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
                  disabled={page === pageCount}
                  className="rounded-md p-1.5 text-muted-foreground transition hover:bg-secondary disabled:opacity-40"
                  aria-label="Page suivante"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Panneau détail */}
        {selectedLead && (
          <div className="w-full border-l border-border bg-background md:w-[360px] md:shrink-0">
            <DetailPanel
              lead={selectedLead}
              onClose={() => setSelectedLead(null)}
              onSaved={handleLeadSaved}
            />
          </div>
        )}
      </div>
    </div>
  );
}

const UnauthorizedBlock = () => (
  <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center">
    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-50">
      <ShieldOff className="h-8 w-8 text-red-400" aria-hidden="true" />
    </div>
    <div>
      <p className="text-lg font-semibold text-gray-900">Accès non autorisé</p>
      <p className="mt-1 text-sm text-gray-500">
        Vous n'avez pas la permission d'accéder aux demandes SOPECAM.
      </p>
      <p className="mt-0.5 text-xs text-gray-400">
        Rôle requis : <span className="font-medium">Commercial SOPECAM</span> ou <span className="font-medium">Super Admin</span>.
      </p>
    </div>
  </div>
);

export default function AdminSubscriptionLeads() {
  const { currentAdmin } = useApp();
  if (!hasPermission(currentAdmin?.role, "leads-sopecam.view")) {
    return <UnauthorizedBlock />;
  }
  return <AdminSubscriptionLeadsInner />;
}
