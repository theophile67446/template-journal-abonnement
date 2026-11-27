"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Video, Podcast, Images, Radio,
  CalendarDays, Eye, Pencil, Trash2, Search, Crown, Star,
  ImageIcon, LayoutGrid, List, X, ExternalLink,
  ChevronLeft, ChevronRight, Loader2,
} from "lucide-react";
import { formatDate } from "@/lib/utils";
import { getMultimediaUrl, type MediaType as FrontMediaType } from "@/lib/frontUrls";

const STRAPI = process.env.NEXT_PUBLIC_STRAPI_URL ?? "http://localhost:1337";

type MediaType = FrontMediaType;

interface MM {
  documentId: string;
  title?: string;
  type?: MediaType;
  category?: string;
  publishedDate?: string;
  isPremium?: boolean;
  isFeatured?: boolean;
  isActive?: boolean;
  thumbnailMedia?: { url: string } | null;
  thumbnail?: string;
  duration?: string;
  description?: string;
  views?: number;
}

const TYPE_META: Record<
  MediaType,
  { label: string; Icon: React.ComponentType<{ size?: number; className?: string }>; color: string; bg: string; border: string }
> = {
  video:       { label: "Vidéo",       Icon: Video,     color: "text-blue-700",    bg: "bg-blue-50",    border: "border-blue-200" },
  podcast:     { label: "Podcast",     Icon: Podcast,   color: "text-emerald-700", bg: "bg-emerald-50", border: "border-emerald-200" },
  gallery:     { label: "Galerie",     Icon: Images,    color: "text-amber-700",   bg: "bg-amber-50",   border: "border-amber-200" },
  live:        { label: "Live",        Icon: Radio,     color: "text-rose-700",    bg: "bg-rose-50",    border: "border-rose-200" },
};

const ALL_TYPES = ["all", "video", "podcast", "gallery", "live"] as const;
const PAGE_SIZE = 24;

function frontUrl(m: MM): string {
  return getMultimediaUrl((m.type ?? "video") as FrontMediaType, m.documentId);
}

function thumbSrc(m: MM): string {
  const u = m.thumbnailMedia?.url ?? m.thumbnail ?? "";
  return u.startsWith("http") ? u : u ? `${STRAPI}${u}` : "";
}

function categoryDisplay(m: MM): string {
  const cat = m.category ?? "";
  return cat.replace(/^__status__(upcoming|live|ended)\s*\|\s*/, "").replace(/^__status__(upcoming|live|ended)/, "");
}

function liveStatus(m: MM): "upcoming" | "live" | "ended" | null {
  if (m.type !== "live") return null;
  const match = (m.category ?? "").match(/^__status__(upcoming|live|ended)/);
  return match ? (match[1] as "upcoming" | "live" | "ended") : null;
}

/* ── Modale de confirmation ── */
function ConfirmModal({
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
      <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
            <Trash2 size={16} className="text-red-600" />
          </div>
          <div>
            <h3 className="text-[15px] font-semibold text-[#1d2327]">Supprimer ce contenu ?</h3>
            <p className="text-[13px] text-gray-500 mt-1 line-clamp-2">
              « {title} » sera définitivement supprimé. Cette action est irréversible.
            </p>
          </div>
        </div>
        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-[13px] font-medium text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-[13px] font-medium transition-colors disabled:opacity-50"
          >
            {loading && <Loader2 size={13} className="animate-spin" />}
            Supprimer
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Badge type ── */
function TypeBadge({ type }: { type: MediaType }) {
  const { label, Icon, color, bg } = TYPE_META[type];
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold ${bg} ${color}`}>
      <Icon size={10} />
      {label}
    </span>
  );
}

/* ── Badge statut actif/inactif ── */
function StatusBadge({ active }: { active: boolean }) {
  if (active) return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100">
      <span className="w-1 h-1 rounded-full bg-emerald-500" />
      Actif
    </span>
  );
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-gray-100 text-gray-500 border border-gray-200">
      <span className="w-1 h-1 rounded-full bg-gray-400" />
      Inactif
    </span>
  );
}

/* ── Badge statut live ── */
function LiveBadge({ status }: { status: "upcoming" | "live" | "ended" }) {
  if (status === "live") return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-red-500 text-white">
      <span className="w-1 h-1 rounded-full bg-white animate-pulse" />
      LIVE
    </span>
  );
  if (status === "upcoming") return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-50 text-amber-700">À venir</span>
  );
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold bg-gray-100 text-gray-500">Terminé</span>
  );
}

export default function MultimediaClient({
  items,
  pagination,
}: {
  items: MM[];
  pagination: { page?: number; pageCount?: number; total?: number };
}) {
  const router = useRouter();

  const [filterType, setFilterType] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [page, setPage] = useState(1);

  const [confirmItem, setConfirmItem] = useState<MM | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    let list = [...items];
    if (filterType !== "all") list = list.filter((m) => m.type === filterType);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((m) =>
        (m.title ?? "").toLowerCase().includes(q) ||
        (m.category ?? "").toLowerCase().includes(q)
      );
    }
    return list;
  }, [items, filterType, search]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function handleFilterChange(t: string) {
    setFilterType(t);
    setPage(1);
  }
  function handleSearch(v: string) {
    setSearch(v);
    setPage(1);
  }

  async function confirmDelete() {
    if (!confirmItem) return;
    setDeleting(true);
    try {
      const res = await fetch(
        `/api/strapi/collection-types/api::multimedia-item.multimedia-item/${confirmItem.documentId}`,
        { method: "DELETE" }
      );
      if (!res.ok) throw new Error();
      router.refresh();
    } catch {
      // silently refresh anyway — item may have been deleted
      router.refresh();
    } finally {
      setDeleting(false);
      setConfirmItem(null);
    }
  }

  return (
    <>
      {/* Modale confirmation */}
      {confirmItem && (
        <ConfirmModal
          title={confirmItem.title ?? "Sans titre"}
          onConfirm={confirmDelete}
          onCancel={() => setConfirmItem(null)}
          loading={deleting}
        />
      )}

      <div className="space-y-4">
        {/* ── Onglets de type ── */}
        <div className="flex flex-wrap items-center gap-1 bg-white border border-gray-100 rounded-xl p-1">
          {ALL_TYPES.map((t) => {
            const active = filterType === t;
            const count = t === "all" ? items.length : items.filter((m) => m.type === t).length;
            const meta = t === "all" ? null : TYPE_META[t as MediaType];
            const Icon = meta?.Icon;
            return (
              <button
                key={t}
                onClick={() => handleFilterChange(t)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] transition-colors ${
                  active
                    ? "bg-[#1d2327] text-white font-medium shadow-sm"
                    : "text-gray-500 hover:text-[#1d2327] hover:bg-gray-50"
                }`}
              >
                {Icon && <Icon size={12} />}
                {t === "all" ? "Tous" : meta?.label}
                <span className={`text-[11px] tabular-nums ${active ? "text-white/60" : "text-gray-300"}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* ── Barre recherche + bascule vue ── */}
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Rechercher un contenu…"
              className="w-full pl-9 pr-8 py-2 bg-white border border-gray-100 rounded-lg text-sm focus:outline-none focus:border-gray-400 transition-colors"
            />
            {search && (
              <button
                onClick={() => handleSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#1d2327]"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Bascule grille / liste */}
          <div className="flex items-center bg-white border border-gray-100 rounded-lg p-0.5">
            <button
              onClick={() => setView("grid")}
              className={`p-2 rounded-md transition-colors ${view === "grid" ? "bg-[#1d2327] text-white" : "text-gray-400 hover:text-[#1d2327]"}`}
              title="Vue grille"
            >
              <LayoutGrid size={14} />
            </button>
            <button
              onClick={() => setView("list")}
              className={`p-2 rounded-md transition-colors ${view === "list" ? "bg-[#1d2327] text-white" : "text-gray-400 hover:text-[#1d2327]"}`}
              title="Vue liste"
            >
              <List size={14} />
            </button>
          </div>
        </div>

        {/* ── Contenu ── */}
        {paged.length === 0 ? (
          <div className="bg-white border border-gray-100 rounded-xl py-16 text-center">
            <LayoutGrid size={32} className="text-gray-200 mx-auto mb-3" />
            <p className="text-sm text-gray-400">Aucun contenu ne correspond aux filtres.</p>
          </div>

        ) : view === "grid" ? (
          /* ── Vue grille ── */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {paged.map((m) => {
              const meta = m.type ? TYPE_META[m.type] : null;
              const thumb = thumbSrc(m);
              const live = liveStatus(m);
              return (
                <div
                  key={m.documentId}
                  className="group bg-white border border-gray-100 rounded-xl overflow-hidden hover:border-gray-200 hover:shadow-[0_2px_8px_rgba(0,0,0,0.04)] transition-all"
                >
                  {/* Thumbnail */}
                  <div className="relative aspect-video bg-gray-50 overflow-hidden">
                    {thumb ? (
                      <img src={thumb} alt="" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-200">
                        <ImageIcon size={28} />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors" />

                    {/* Type badge */}
                    {meta && (
                      <span className={`absolute top-2.5 left-2.5 flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold ${meta.bg} ${meta.color}`}>
                        <meta.Icon size={10} />
                        {meta.label}
                      </span>
                    )}

                    {/* Live badge */}
                    {live && (
                      <span className="absolute top-2.5 left-[72px]">
                        <LiveBadge status={live} />
                      </span>
                    )}

                    {/* Premium / Featured */}
                    <div className="absolute top-2.5 right-2.5 flex flex-col gap-1 items-end">
                      {m.isPremium && (
                        <span className="flex items-center gap-1 px-1.5 py-0.5 bg-black/60 text-white text-[9px] font-semibold rounded-md">
                          <Crown size={9} /> Premium
                        </span>
                      )}
                      {m.isFeatured && (
                        <span className="flex items-center gap-1 px-1.5 py-0.5 bg-black/60 text-white text-[9px] font-semibold rounded-md">
                          <Star size={9} /> En avant
                        </span>
                      )}
                    </div>

                    {/* Actions hover */}
                    <div className="absolute inset-0 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Link
                        href={`/admin/multimedia/${m.documentId}/modifier`}
                        className="w-9 h-9 bg-white rounded-full flex items-center justify-center text-[#1d2327] hover:bg-gray-100 transition-colors shadow-lg"
                        title="Modifier"
                      >
                        <Pencil size={13} />
                      </Link>
                      <a
                        href={frontUrl(m)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-9 h-9 bg-white rounded-full flex items-center justify-center text-[#1d2327] hover:bg-gray-100 transition-colors shadow-lg"
                        title="Voir sur le site"
                      >
                        <ExternalLink size={13} />
                      </a>
                      <button
                        onClick={() => setConfirmItem(m)}
                        className="w-9 h-9 bg-white rounded-full flex items-center justify-center text-red-500 hover:bg-red-50 transition-colors shadow-lg"
                        title="Supprimer"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>

                    {/* Duration */}
                    {m.duration && (
                      <span className="absolute bottom-2.5 right-2.5 px-1.5 py-0.5 bg-black/60 text-white text-[10px] font-medium rounded">
                        {m.duration}
                      </span>
                    )}

                    {/* Inactive overlay */}
                    {m.isActive === false && (
                      <div className="absolute inset-0 bg-white/60 flex items-center justify-center">
                        <span className="px-2 py-1 bg-gray-200 rounded text-[11px] text-gray-600 font-medium">Inactif</span>
                      </div>
                    )}
                  </div>

                  <div className="p-3.5">
                    <h3 className="text-sm font-semibold text-[#1d2327] line-clamp-1 mb-1">{m.title ?? "Sans titre"}</h3>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-gray-400">
                      <div className="flex items-center gap-2 min-w-0">
                        {categoryDisplay(m) && (
                          <span className="truncate max-w-[80px]">{categoryDisplay(m)}</span>
                        )}
                        {m.publishedDate && (
                          <span className="flex items-center gap-1 shrink-0">
                            <CalendarDays size={10} />
                            {formatDate(m.publishedDate)}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {(m.views ?? 0) > 0 && (
                          <span className="flex items-center gap-1">
                            <Eye size={10} />{m.views}
                          </span>
                        )}
                        <StatusBadge active={m.isActive !== false} />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

        ) : (
          /* ── Vue liste ── */
          <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/60">
                  <th className="text-left px-4 py-2.5 font-semibold text-[11px] text-gray-400 uppercase tracking-wider w-8">#</th>
                  <th className="text-left px-4 py-2.5 font-semibold text-[11px] text-gray-400 uppercase tracking-wider">Titre</th>
                  <th className="text-left px-4 py-2.5 font-semibold text-[11px] text-gray-400 uppercase tracking-wider hidden sm:table-cell">Type</th>
                  <th className="text-left px-4 py-2.5 font-semibold text-[11px] text-gray-400 uppercase tracking-wider hidden md:table-cell">Catégorie</th>
                  <th className="text-left px-4 py-2.5 font-semibold text-[11px] text-gray-400 uppercase tracking-wider hidden lg:table-cell">Date</th>
                  <th className="text-left px-4 py-2.5 font-semibold text-[11px] text-gray-400 uppercase tracking-wider hidden lg:table-cell">Statut</th>
                  <th className="text-right px-4 py-2.5 font-semibold text-[11px] text-gray-400 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {paged.map((m, idx) => {
                  const live = liveStatus(m);
                  return (
                    <tr key={m.documentId} className="hover:bg-gray-50/50 transition-colors">
                      {/* Index */}
                      <td className="px-4 py-3 text-[11px] text-gray-300 tabular-nums">
                        {(safePage - 1) * PAGE_SIZE + idx + 1}
                      </td>

                      {/* Titre + vignette */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-8 rounded-md overflow-hidden border border-gray-100 bg-gray-50 shrink-0">
                            {thumbSrc(m) ? (
                              <img src={thumbSrc(m)} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-gray-200">
                                <ImageIcon size={12} />
                              </div>
                            )}
                          </div>
                          <span className="font-medium text-[#1d2327] line-clamp-1">{m.title ?? "Sans titre"}</span>
                        </div>
                      </td>

                      {/* Type */}
                      <td className="px-4 py-3 hidden sm:table-cell">
                        {m.type && <TypeBadge type={m.type} />}
                      </td>

                      {/* Catégorie */}
                      <td className="px-4 py-3 text-gray-500 hidden md:table-cell">
                        <span className="truncate max-w-[120px] block">{categoryDisplay(m) || "—"}</span>
                      </td>

                      {/* Date */}
                      <td className="px-4 py-3 text-gray-400 hidden lg:table-cell whitespace-nowrap">
                        {m.publishedDate ? formatDate(m.publishedDate) : "—"}
                      </td>

                      {/* Statut */}
                      <td className="px-4 py-3 hidden lg:table-cell">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {live && <LiveBadge status={live} />}
                          <StatusBadge active={m.isActive !== false} />
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            href={`/admin/multimedia/${m.documentId}/modifier`}
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-[#1d2327] hover:bg-gray-100 transition-colors"
                            title="Modifier"
                          >
                            <Pencil size={13} />
                          </Link>
                          <a
                            href={frontUrl(m)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-[#1d2327] hover:bg-gray-100 transition-colors"
                            title="Voir sur le site"
                          >
                            <ExternalLink size={13} />
                          </a>
                          <button
                            onClick={() => setConfirmItem(m)}
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                            title="Supprimer"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* ── Pagination ── */}
        {(pageCount > 1 || (pagination.total ?? 0) > 0) && (
          <div className="flex items-center justify-between text-[12px] text-gray-400">
            <span>
              {filtered.length} résultat{filtered.length !== 1 ? "s" : ""}
              {pagination.total && pagination.total > items.length
                ? ` (${pagination.total} au total — charger plus via le serveur)`
                : ""}
            </span>
            {pageCount > 1 && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={safePage === 1}
                  className="flex items-center gap-1 px-3 py-1.5 border border-gray-200 rounded-lg hover:border-gray-300 disabled:opacity-40 transition-colors"
                >
                  <ChevronLeft size={13} />
                  Précédent
                </button>
                <span className="px-2 tabular-nums">
                  {safePage} / {pageCount}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
                  disabled={safePage === pageCount}
                  className="flex items-center gap-1 px-3 py-1.5 border border-gray-200 rounded-lg hover:border-gray-300 disabled:opacity-40 transition-colors"
                >
                  Suivant
                  <ChevronRight size={13} />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
