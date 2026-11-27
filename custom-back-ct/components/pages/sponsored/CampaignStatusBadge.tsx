"use client";

// CT-DOC-SPONSOR-001 §M6 — Badges statut et modèle campagne sponsorisée

export type CampaignStatus =
  | "draft" | "scheduled" | "active" | "boost_ended" | "completed" | "cancelled";

export type SponsorshipModel =
  | "evergreen" | "featured_window" | "auto_archive" | "full_unpublish";

// ---------------------------------------------------------------------------
// Status badge
// ---------------------------------------------------------------------------

const STATUS_META: Record<CampaignStatus, { label: string; dot: string; pill: string }> = {
  draft:       { label: "Brouillon",  dot: "bg-gray-400",    pill: "bg-gray-100 text-gray-600 border-gray-200" },
  scheduled:   { label: "Planifiée",  dot: "bg-blue-500",    pill: "bg-blue-50 text-blue-700 border-blue-200" },
  active:      { label: "Active",     dot: "bg-emerald-500", pill: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  boost_ended: { label: "Boost exp.", dot: "bg-amber-500",   pill: "bg-amber-50 text-amber-700 border-amber-200" },
  completed:   { label: "Terminée",   dot: "bg-purple-500",  pill: "bg-purple-50 text-purple-700 border-purple-200" },
  cancelled:   { label: "Annulée",    dot: "bg-red-500",     pill: "bg-red-50 text-red-600 border-red-200" },
};

export function CampaignStatusBadge({ status }: { status: string }) {
  const meta = STATUS_META[status as CampaignStatus] ?? {
    label: status,
    dot: "bg-gray-400",
    pill: "bg-gray-100 text-gray-600 border-gray-200",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${meta.pill}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Model badge
// ---------------------------------------------------------------------------

const MODEL_META: Record<SponsorshipModel, { label: string; pill: string }> = {
  evergreen:      { label: "Evergreen",    pill: "bg-emerald-100 text-emerald-800" },
  featured_window:{ label: "À la une",     pill: "bg-blue-100 text-blue-800" },
  auto_archive:   { label: "Auto-archive", pill: "bg-orange-100 text-orange-800" },
  full_unpublish: { label: "Dépublication",pill: "bg-red-100 text-red-800" },
};

export function SponsorshipModelBadge({ model }: { model: string }) {
  const meta = MODEL_META[model as SponsorshipModel] ?? { label: model, pill: "bg-gray-100 text-gray-600" };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold ${meta.pill}`}>
      {meta.label}
    </span>
  );
}
