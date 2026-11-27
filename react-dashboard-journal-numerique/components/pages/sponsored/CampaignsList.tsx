"use client";

/**
 * Liste filtrée des campagnes sponsorisées — pagination serveur, filtres dropdown
 */

import { useState, useCallback, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  X, ChevronLeft, ChevronRight, Eye, Ban, Loader2, Search,
} from "lucide-react";
import {
  CampaignStatusBadge,
  SponsorshipModelBadge,
  type CampaignStatus,
  type SponsorshipModel,
} from "./CampaignStatusBadge";
import {
  btnSecondary,
  btnPrimary,
  card,
  wpInput,
  wpLabel,
  FilterDropdown,
  FilterMenuItem,
  FilterMenuCheckbox,
} from "./SponsoringUi";

export interface Campaign {
  documentId: string;
  status: CampaignStatus;
  sponsorshipModel: SponsorshipModel;
  startAt?: string | null;
  endAt?: string | null;
  priceAmount?: number | null;
  article?: { documentId: string; title?: string } | null;
  advertiser?: { documentId: string; name?: string } | null;
}

interface Advertiser {
  documentId: string;
  name: string;
}

interface Props {
  initialCampaigns: Campaign[];
  advertisers: Advertiser[];
  totalCount: number;
  lockedAdvertiserId?: string;
  hidePrice?: boolean;
  hideCancel?: boolean;
  /** Intégré au tableau de bord — sans bouton Ajouter, carte unifiée */
  embedded?: boolean;
}

const PAGE_SIZE = 25;

const ALL_STATUSES: CampaignStatus[] = [
  "draft", "scheduled", "active", "boost_ended", "completed", "cancelled",
];

const ALL_MODELS: SponsorshipModel[] = [
  "evergreen", "featured_window", "auto_archive", "full_unpublish",
];

const STATUS_LABELS: Record<CampaignStatus, string> = {
  draft: "Brouillon",
  scheduled: "Planifiée",
  active: "Active",
  boost_ended: "Boost exp.",
  completed: "Terminée",
  cancelled: "Annulée",
};

const MODEL_LABELS: Record<SponsorshipModel, string> = {
  evergreen: "Evergreen",
  featured_window: "À la une",
  auto_archive: "Auto-archive",
  full_unpublish: "Dépublication",
};

function fmtDate(d?: string | null): string {
  if (!d) return "";
  return new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function fmtXAF(n: number): string {
  return n.toLocaleString("fr-FR") + " XAF";
}

function buildListUrl(
  page: number,
  advertiser: string,
  model: string,
  statuses: CampaignStatus[],
  dateFrom: string,
  dateTo: string
): string {
  const p = new URLSearchParams();
  p.set("page", String(page));
  p.set("pageSize", String(PAGE_SIZE));
  if (advertiser) p.set("advertiser", advertiser);
  if (model) p.set("model", model);
  if (dateFrom) p.set("dateFrom", dateFrom);
  if (dateTo) p.set("dateTo", dateTo);
  statuses.forEach((s) => p.append("status", s));
  return `/api/sponsored/campaigns?${p}`;
}

function CancelModal({
  title,
  onConfirm,
  onCancel,
  loading,
}: {
  title: string;
  onConfirm: () => void;
  onCancel: () => void;
  loading: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-sm w-full p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
            <Ban size={16} className="text-red-600" />
          </div>
          <div>
            <h3 className="text-[15px] font-semibold text-[#1d2327]">Annuler cette campagne ?</h3>
            <p className="text-[13px] text-gray-500 mt-1">
              « {title} » passera au statut <strong>cancelled</strong>. Les flags sponsoring de l&apos;article seront réinitialisés.
            </p>
          </div>
        </div>
        <div className="flex gap-2 pt-1">
          <button type="button" onClick={onCancel} disabled={loading} className={`flex-1 ${btnSecondary}`}>
            Retour
          </button>
          <button type="button" onClick={onConfirm} disabled={loading} className={`flex-1 ${btnPrimary} bg-red-600 hover:bg-red-700`}>
            {loading && <Loader2 size={13} className="animate-spin" />}
            Annuler la campagne
          </button>
        </div>
      </div>
    </div>
  );
}

export default function CampaignsList({
  initialCampaigns,
  advertisers,
  totalCount,
  lockedAdvertiserId,
  hidePrice = false,
  hideCancel = false,
  embedded = false,
}: Props) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  const [campaigns, setCampaigns] = useState<Campaign[]>(initialCampaigns);
  const [total, setTotal] = useState(totalCount);
  const [loading, setLoading] = useState(false);

  const [page, setPage] = useState(1);
  const [filterAdvertiser, setFilterAdvertiser] = useState(lockedAdvertiserId ?? "");
  const [filterModel, setFilterModel] = useState("");
  const [filterStatuses, setFilterStatuses] = useState<CampaignStatus[]>([]);
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");
  const [draftDateFrom, setDraftDateFrom] = useState("");
  const [draftDateTo, setDraftDateTo] = useState("");
  const [search, setSearch] = useState("");

  const [cancelTarget, setCancelTarget] = useState<Campaign | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const fetchPage = useCallback(
    async (
      p: number,
      adv: string,
      model: string,
      statuses: CampaignStatus[],
      dateFrom: string,
      dateTo: string
    ) => {
      setLoading(true);
      try {
        const res = await fetch(buildListUrl(p, adv, model, statuses, dateFrom, dateTo));
        if (!res.ok) throw new Error();
        const json = await res.json();
        setCampaigns(json.campaigns ?? []);
        setTotal(json.total ?? 0);
      } catch {
        /* garder l'état précédent */
      } finally {
        setLoading(false);
      }
    },
    []
  );

  function applyFilters(overrides: Partial<{
    page: number; adv: string; model: string;
    statuses: CampaignStatus[]; dateFrom: string; dateTo: string;
  }> = {}) {
    const p = overrides.page ?? 1;
    const adv = overrides.adv ?? filterAdvertiser;
    const mdl = overrides.model ?? filterModel;
    const sts = overrides.statuses ?? filterStatuses;
    const dfr = overrides.dateFrom ?? filterDateFrom;
    const dto = overrides.dateTo ?? filterDateTo;
    setPage(p);
    startTransition(() => fetchPage(p, adv, mdl, sts, dfr, dto));
  }

  function toggleStatus(s: CampaignStatus) {
    const next = filterStatuses.includes(s)
      ? filterStatuses.filter((x) => x !== s)
      : [...filterStatuses, s];
    setFilterStatuses(next);
    applyFilters({ statuses: next });
  }

  function resetFilters() {
    const adv = lockedAdvertiserId ?? "";
    setFilterAdvertiser(adv);
    setFilterModel("");
    setFilterStatuses([]);
    setFilterDateFrom("");
    setFilterDateTo("");
    setDraftDateFrom("");
    setDraftDateTo("");
    setSearch("");
    setPage(1);
    fetchPage(1, adv, "", [], "", "");
  }

  function applyDateRange() {
    setFilterDateFrom(draftDateFrom);
    setFilterDateTo(draftDateTo);
    applyFilters({ dateFrom: draftDateFrom, dateTo: draftDateTo });
  }

  async function confirmCancel() {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const res = await fetch(`/api/sponsored/campaigns/${cancelTarget.documentId}/cancel`, {
        method: "POST",
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error ?? `Erreur ${res.status}`);
      }
      router.refresh();
      fetchPage(page, filterAdvertiser, filterModel, filterStatuses, filterDateFrom, filterDateTo);
    } finally {
      setCancelling(false);
      setCancelTarget(null);
    }
  }

  const displayed = search.trim()
    ? campaigns.filter((c) =>
        (c.article?.title ?? "").toLowerCase().includes(search.toLowerCase())
      )
    : campaigns;

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const hasActiveFilters =
    filterAdvertiser || filterModel || filterStatuses.length > 0 || filterDateFrom || filterDateTo;

  const advertiserLabel = filterAdvertiser
    ? advertisers.find((a) => a.documentId === filterAdvertiser)?.name ?? "Annonceur"
    : "Annonceur";

  const modelLabel = filterModel ? MODEL_LABELS[filterModel as SponsorshipModel] : "Modèle";

  const statusLabel =
    filterStatuses.length === 0
      ? "Statut"
      : filterStatuses.length === 1
        ? STATUS_LABELS[filterStatuses[0]]
        : `Statut (${filterStatuses.length})`;

  const periodLabel =
    filterDateFrom || filterDateTo
      ? `${filterDateFrom ? fmtDate(filterDateFrom) : "…"} → ${filterDateTo ? fmtDate(filterDateTo) : "…"}`
      : "Période";

  const filterBar = (
    <div className="flex flex-wrap items-center gap-2">
      {!lockedAdvertiserId && (
        <FilterDropdown label={advertiserLabel} active={!!filterAdvertiser}>
          <FilterMenuItem
            active={!filterAdvertiser}
            onClick={() => {
              setFilterAdvertiser("");
              applyFilters({ adv: "" });
            }}
          >
            Tous les annonceurs
          </FilterMenuItem>
          <div className="border-t border-gray-100 my-1 max-h-48 overflow-y-auto">
            {advertisers.map((a) => (
              <FilterMenuItem
                key={a.documentId}
                active={filterAdvertiser === a.documentId}
                onClick={() => {
                  setFilterAdvertiser(a.documentId);
                  applyFilters({ adv: a.documentId });
                }}
              >
                {a.name}
              </FilterMenuItem>
            ))}
          </div>
        </FilterDropdown>
      )}

      <FilterDropdown label={modelLabel} active={!!filterModel}>
        <FilterMenuItem
          active={!filterModel}
          onClick={() => {
            setFilterModel("");
            applyFilters({ model: "" });
          }}
        >
          Tous les modèles
        </FilterMenuItem>
        <div className="border-t border-gray-100 my-1">
          {ALL_MODELS.map((m) => (
            <FilterMenuItem
              key={m}
              active={filterModel === m}
              onClick={() => {
                setFilterModel(m);
                applyFilters({ model: m });
              }}
            >
              {MODEL_LABELS[m]}
            </FilterMenuItem>
          ))}
        </div>
      </FilterDropdown>

      <FilterDropdown label={statusLabel} active={filterStatuses.length > 0}>
        {ALL_STATUSES.map((s) => (
          <FilterMenuCheckbox
            key={s}
            checked={filterStatuses.includes(s)}
            onChange={() => toggleStatus(s)}
          >
            {STATUS_LABELS[s]}
          </FilterMenuCheckbox>
        ))}
      </FilterDropdown>

      <FilterDropdown label={periodLabel} active={!!filterDateFrom || !!filterDateTo} align="right">
        <div className="px-3 py-2 space-y-2">
          <div>
            <label className={wpLabel}>Du</label>
            <input
              type="date"
              value={draftDateFrom}
              onChange={(e) => setDraftDateFrom(e.target.value)}
              className={wpInput}
            />
          </div>
          <div>
            <label className={wpLabel}>Au</label>
            <input
              type="date"
              value={draftDateTo}
              onChange={(e) => setDraftDateTo(e.target.value)}
              className={wpInput}
            />
          </div>
          <button type="button" onClick={applyDateRange} className={`w-full ${btnPrimary}`}>
            Appliquer
          </button>
        </div>
      </FilterDropdown>

      {hasActiveFilters && (
        <button type="button" onClick={resetFilters} className={btnSecondary}>
          <X size={12} /> Réinitialiser
        </button>
      )}

      <div className="relative ml-auto">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher un article…"
          className="text-[13px] pl-9 pr-3 py-1.5 border border-gray-200 rounded-lg bg-white w-52 focus:outline-none focus:border-gray-400"
        />
      </div>
    </div>
  );

  const tableContent = (
    <>
      {loading && (
        <div className="flex items-center justify-center py-12 gap-2 text-[13px] text-gray-400">
          <Loader2 size={16} className="animate-spin" /> Chargement…
        </div>
      )}

      {!loading && displayed.length === 0 && (
        <div className="py-16 text-center">
          <p className="text-[13px] text-gray-400">Aucune campagne ne correspond aux filtres.</p>
          {!embedded && (
            <Link
              href="/admin/articles-sponsorises/campagnes/nouveau"
              className="text-[13px] text-ct-green hover:underline mt-2 inline-block"
            >
              Créer une campagne
            </Link>
          )}
        </div>
      )}

      {!loading && displayed.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/60">
                <th className="text-left px-5 py-2.5 font-semibold text-[11px] text-gray-400 uppercase tracking-wider">Article</th>
                <th className="text-left px-4 py-2.5 font-semibold text-[11px] text-gray-400 uppercase tracking-wider hidden md:table-cell">Annonceur</th>
                <th className="text-left px-4 py-2.5 font-semibold text-[11px] text-gray-400 uppercase tracking-wider hidden lg:table-cell">Modèle</th>
                <th className="text-left px-4 py-2.5 font-semibold text-[11px] text-gray-400 uppercase tracking-wider hidden lg:table-cell">Dates</th>
                <th className="text-left px-4 py-2.5 font-semibold text-[11px] text-gray-400 uppercase tracking-wider">Statut</th>
                {!hidePrice && (
                  <th className="text-right px-4 py-2.5 font-semibold text-[11px] text-gray-400 uppercase tracking-wider hidden xl:table-cell">
                    Montant HT
                  </th>
                )}
                <th className="text-right px-5 py-2.5 font-semibold text-[11px] text-gray-400 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {displayed.map((c) => (
                <tr key={c.documentId} className="hover:bg-gray-50/50 transition-colors group">
                  <td className="px-5 py-3">
                    <Link
                      href={`/admin/articles-sponsorises/campagnes/${c.documentId}`}
                      className="font-medium text-[#1d2327] line-clamp-1 max-w-[240px] hover:underline block"
                    >
                      {c.article?.title ?? <span className="text-gray-400 italic font-normal">Sans article</span>}
                    </Link>
                    {c.article?.documentId && (
                      <Link
                        href={`/admin/articles/${c.article.documentId}/modifier`}
                        className="text-[11px] text-gray-400 hover:text-[#1d2327] opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        Éditer l&apos;article
                      </Link>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-600 hidden md:table-cell">
                    {c.advertiser?.name ?? <span className="text-gray-300">—</span>}
                  </td>
                  <td className="px-4 py-3 hidden lg:table-cell">
                    <SponsorshipModelBadge model={c.sponsorshipModel} />
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-[12px] whitespace-nowrap hidden lg:table-cell">
                    {fmtDate(c.startAt) || "-"}
                    {" → "}
                    {c.sponsorshipModel === "evergreen" ? "∞" : fmtDate(c.endAt) || "-"}
                  </td>
                  <td className="px-4 py-3">
                    <CampaignStatusBadge status={c.status} />
                  </td>
                  {!hidePrice && (
                    <td className="px-4 py-3 text-right tabular-nums text-[12px] text-gray-600 hidden xl:table-cell">
                      {(c.priceAmount ?? 0) > 0 ? (
                        <span className="font-medium">{fmtXAF(c.priceAmount!)}</span>
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                  )}
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-1 opacity-80 group-hover:opacity-100">
                      <Link
                        href={`/admin/articles-sponsorises/campagnes/${c.documentId}`}
                        className={btnSecondary}
                        title="Voir le détail"
                      >
                        <Eye size={13} />
                      </Link>
                      {!hideCancel && !["cancelled", "completed"].includes(c.status) && (
                        <button
                          type="button"
                          onClick={() => setCancelTarget(c)}
                          className={`${btnSecondary} hover:text-red-600 hover:border-red-200`}
                          title="Annuler la campagne"
                        >
                          <Ban size={13} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );

  const pagination = (
    <div className="flex items-center justify-between text-[12px] text-gray-500 px-5 py-3 border-t border-gray-100">
      <span>
        {total} campagne{total !== 1 ? "s" : ""}
        {hasActiveFilters ? " (filtrées)" : ""}
      </span>
      {pageCount > 1 && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => applyFilters({ page: page - 1 })}
            disabled={page === 1}
            className={`${btnSecondary} disabled:opacity-40`}
          >
            <ChevronLeft size={13} /> Précédent
          </button>
          <span className="px-2 tabular-nums text-gray-600">{page} / {pageCount}</span>
          <button
            type="button"
            onClick={() => applyFilters({ page: page + 1 })}
            disabled={page === pageCount}
            className={`${btnSecondary} disabled:opacity-40`}
          >
            Suivant <ChevronRight size={13} />
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      {cancelTarget && (
        <CancelModal
          title={cancelTarget.article?.title ?? cancelTarget.documentId}
          onConfirm={confirmCancel}
          onCancel={() => setCancelTarget(null)}
          loading={cancelling}
        />
      )}

      {embedded ? (
        <div className={`${card} overflow-hidden`}>
          <div className="px-5 py-3.5 border-b border-gray-100/80 flex items-center justify-between gap-4 flex-wrap">
            <h3 className="text-[13px] font-semibold text-[#1d2327] shrink-0">
              Campagnes
              <span className="text-gray-400 font-normal ml-1.5">({total})</span>
            </h3>
          </div>
          <div className="px-5 py-3 border-b border-gray-100 bg-gray-50/40">{filterBar}</div>
          {tableContent}
          {pagination}
        </div>
      ) : (
        <div className="space-y-3">
          {!embedded && (
            <div className="flex items-center justify-end">
              <Link
                href="/admin/articles-sponsorises/campagnes/nouveau"
                className="text-[13px] text-gray-500 hover:text-[#1d2327] font-medium transition-colors"
              >
                + Ajouter
              </Link>
            </div>
          )}
          <div className="px-0 py-0">{filterBar}</div>
          <div className={`${card} overflow-hidden`}>
            {tableContent}
            {pagination}
          </div>
        </div>
      )}
    </>
  );
}
