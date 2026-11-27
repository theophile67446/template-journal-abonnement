"use client";

import { useState, useTransition, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  MessageSquare, ThumbsUp, ThumbsDown, Pin, Eye, EyeOff,
  Trash2, Search, ChevronDown, Calendar, User, FileText,
} from "lucide-react";

const UID = "api::comment.comment";

interface CommentItem {
  documentId: string;
  authorName?: string;
  authorEmail?: string;
  body?: string;
  likes?: number;
  dislikes?: number;
  isPinned?: boolean;
  isActive?: boolean;
  createdAt?: string;
  article?: { id: number; title?: string; documentId?: string } | null;
}

function formatDate(s?: string) {
  if (!s) return "—";
  return new Date(s).toLocaleDateString("fr-FR", {
    day: "2-digit", month: "short", year: "numeric",
  });
}

function formatDateTime(s?: string) {
  if (!s) return "—";
  return new Date(s).toLocaleDateString("fr-FR", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

export default function CommentairesClient({
  items,
  pagination,
}: {
  items: CommentItem[];
  pagination: { page?: number; pageSize?: number; pageCount?: number; total?: number };
}) {
  const router = useRouter();
  const [, start] = useTransition();

  // ── Filtres ────────────────────────────────────────────────────────────────
  const [search,       setSearch]       = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "inactive">("all");
  const [filterArticle, setFilterArticle] = useState("");
  const [filterDate,   setFilterDate]   = useState<"all" | "today" | "week" | "month">("all");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  // ── Articles uniques pour le select ───────────────────────────────────────
  const articleOptions = useMemo(() => {
    const seen = new Map<string, string>();
    items.forEach((i) => {
      if (i.article?.documentId && i.article?.title) {
        seen.set(i.article.documentId, i.article.title);
      }
    });
    return Array.from(seen.entries()).map(([id, title]) => ({ id, title }));
  }, [items]);

  // ── Filtrage local ─────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    const now = new Date();
    return items.filter((i) => {
      // Recherche auteur / contenu
      if (search) {
        const q = search.toLowerCase();
        const matches =
          (i.authorName ?? "").toLowerCase().includes(q) ||
          (i.authorEmail ?? "").toLowerCase().includes(q) ||
          (i.body ?? "").toLowerCase().includes(q);
        if (!matches) return false;
      }
      // Statut
      if (filterStatus === "active"   && i.isActive === false) return false;
      if (filterStatus === "inactive" && i.isActive !== false) return false;
      // Article
      if (filterArticle && i.article?.documentId !== filterArticle) return false;
      // Date
      if (filterDate !== "all" && i.createdAt) {
        const d = new Date(i.createdAt);
        if (filterDate === "today") {
          if (d.toDateString() !== now.toDateString()) return false;
        } else if (filterDate === "week") {
          const diff = now.getTime() - d.getTime();
          if (diff > 7 * 86_400_000) return false;
        } else if (filterDate === "month") {
          if (d.getMonth() !== now.getMonth() || d.getFullYear() !== now.getFullYear()) return false;
        }
      }
      return true;
    });
  }, [items, search, filterStatus, filterArticle, filterDate]);

  // ── Compteurs pour les tabs ─────────────────────────────────────────────────
  const counts = {
    total:    items.length,
    active:   items.filter((i) => i.isActive !== false).length,
    inactive: items.filter((i) => i.isActive === false).length,
    pinned:   items.filter((i) => i.isPinned).length,
  };

  // ── Actions ────────────────────────────────────────────────────────────────
  async function toggleActive(documentId: string, current: boolean) {
    await fetch(`/api/strapi/collection-types/${UID}/${documentId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !current }),
    });
    start(() => router.refresh());
  }

  async function togglePin(documentId: string, current: boolean) {
    await fetch(`/api/strapi/collection-types/${UID}/${documentId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPinned: !current }),
    });
    start(() => router.refresh());
  }

  async function del(documentId: string) {
    await fetch(`/api/strapi/collection-types/${UID}/${documentId}`, { method: "DELETE" });
    setConfirmDelete(null);
    start(() => router.refresh());
  }

  // ── Tabs ───────────────────────────────────────────────────────────────────
  const tabs: { label: string; value: typeof filterStatus; count: number }[] = [
    { label: "Tous",      value: "all",      count: counts.total    },
    { label: "Actifs",    value: "active",   count: counts.active   },
    { label: "Désactivés",value: "inactive", count: counts.inactive },
  ];

  return (
    <div className="space-y-0 max-w-6xl">

      {/* ── Top bar style WordPress ─── */}
      <div className="flex items-center justify-between mb-3">
        <h1 className="text-xl font-semibold text-[#1d2327] leading-tight">Commentaires</h1>
      </div>

      {/* ── Tabs ─── */}
      <ul className="flex items-center gap-0 mb-3 text-[13px]">
        {tabs.map((tab, i) => {
          const isActive = filterStatus === tab.value;
          return (
            <li key={tab.value} className="flex items-center">
              {i > 0 && <span className="text-gray-200 mx-1.5 select-none">|</span>}
              <button
                type="button"
                onClick={() => setFilterStatus(tab.value)}
                className={isActive
                  ? "font-semibold text-[#1d2327] cursor-default"
                  : "text-[#2271b1] hover:text-[#135e96] cursor-pointer transition-colors"}
              >
                {tab.label} <span className="text-gray-400">({tab.count})</span>
              </button>
            </li>
          );
        })}
      </ul>

      {/* ── Barre de filtres ─── */}
      <div className="flex flex-wrap items-center gap-2 mb-2">
        {/* Recherche */}
        <div className="relative flex-1 min-w-[200px] max-w-[300px]">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher auteur, email, contenu…"
            className="w-full pl-7 pr-3 py-1.5 text-[13px] border border-gray-200 rounded bg-white focus:outline-none focus:border-[#2271b1] focus:shadow-[0_0_0_1px_#2271b1]"
          />
        </div>

        {/* Filtre article */}
        <div className="relative">
          <FileText size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <select
            value={filterArticle}
            onChange={(e) => setFilterArticle(e.target.value)}
            className="pl-7 pr-6 py-1.5 text-[13px] border border-gray-200 rounded bg-white focus:outline-none focus:border-[#2271b1] appearance-none min-w-[160px] max-w-[220px]"
          >
            <option value="">Tous les articles</option>
            {articleOptions.map((a) => (
              <option key={a.id} value={a.id}>{a.title.slice(0, 40)}{a.title.length > 40 ? "…" : ""}</option>
            ))}
          </select>
          <ChevronDown size={11} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        </div>

        {/* Filtre date */}
        <div className="relative">
          <Calendar size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <select
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value as typeof filterDate)}
            className="pl-7 pr-6 py-1.5 text-[13px] border border-gray-200 rounded bg-white focus:outline-none focus:border-[#2271b1] appearance-none"
          >
            <option value="all">Toutes les dates</option>
            <option value="today">Aujourd'hui</option>
            <option value="week">Cette semaine</option>
            <option value="month">Ce mois-ci</option>
          </select>
          <ChevronDown size={11} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        </div>

        <span className="text-[12px] text-gray-500 ml-auto">
          {filtered.length} commentaire{filtered.length > 1 ? "s" : ""}
        </span>
      </div>

      {/* ── Table ─── */}
      <div className="bg-white border border-gray-200 rounded">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="text-left px-4 py-2.5 text-[12px] font-semibold text-gray-600">Auteur</th>
              <th className="text-left px-4 py-2.5 text-[12px] font-semibold text-gray-600">Commentaire</th>
              <th className="text-left px-4 py-2.5 text-[12px] font-semibold text-gray-600 hidden lg:table-cell">Article</th>
              <th className="text-center px-4 py-2.5 text-[12px] font-semibold text-gray-600 hidden md:table-cell">Votes</th>
              <th className="text-left px-4 py-2.5 text-[12px] font-semibold text-gray-600 hidden xl:table-cell">Date</th>
              <th className="text-center px-4 py-2.5 text-[12px] font-semibold text-gray-600">Statut</th>
              <th className="px-4 py-2.5" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="py-12 text-center text-gray-400">
                  <MessageSquare size={28} className="mx-auto mb-2 opacity-30" />
                  <p className="text-[13px]">Aucun commentaire</p>
                </td>
              </tr>
            )}
            {filtered.map((item) => (
              <tr
                key={item.documentId}
                className={`hover:bg-[#f0f6fc] transition-colors group ${item.isActive === false ? "opacity-60" : ""}`}
              >
                {/* Auteur */}
                <td className="px-4 py-3 align-top">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-gray-200 flex items-center justify-center flex-shrink-0">
                      <User size={12} className="text-gray-500" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-[#1d2327] truncate">
                        {item.authorName || "Anonyme"}
                      </p>
                      {item.authorEmail && (
                        <p className="text-[11px] text-gray-400 truncate max-w-[130px]">
                          {item.authorEmail}
                        </p>
                      )}
                    </div>
                  </div>
                </td>

                {/* Contenu */}
                <td className="px-4 py-3 max-w-[260px] align-top">
                  <p className="text-[13px] text-[#1d2327] line-clamp-2">{item.body || ""}</p>
                  {item.isPinned && (
                    <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">
                      <Pin size={9} /> Épinglé
                    </span>
                  )}
                  {/* Actions au survol */}
                  <div className="flex items-center gap-2 mt-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={() => toggleActive(item.documentId, item.isActive !== false)}
                      className="text-[11px] text-[#2271b1] hover:text-[#135e96] font-medium"
                    >
                      {item.isActive !== false ? "Désactiver" : "Activer"}
                    </button>
                    <span className="text-gray-300">|</span>
                    <button
                      type="button"
                      onClick={() => togglePin(item.documentId, !!item.isPinned)}
                      className="text-[11px] text-[#2271b1] hover:text-[#135e96] font-medium"
                    >
                      {item.isPinned ? "Dépingler" : "Épingler"}
                    </button>
                    <span className="text-gray-300">|</span>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(item.documentId)}
                      className="text-[11px] text-[#b32d2e] hover:text-[#a00] font-medium"
                    >
                      Supprimer
                    </button>
                  </div>
                </td>

                {/* Article */}
                <td className="px-4 py-3 hidden lg:table-cell align-top">
                  <p className="text-[12px] text-[#2271b1] line-clamp-2 max-w-[180px] hover:text-[#135e96]">
                    {item.article?.title || "—"}
                  </p>
                </td>

                {/* Votes */}
                <td className="px-4 py-3 hidden md:table-cell align-top">
                  <div className="flex items-center justify-center gap-3 text-[12px]">
                    <span className="flex items-center gap-1 text-gray-500">
                      <ThumbsUp size={11} /> {item.likes ?? 0}
                    </span>
                    <span className="flex items-center gap-1 text-red-400">
                      <ThumbsDown size={11} /> {item.dislikes ?? 0}
                    </span>
                  </div>
                </td>

                {/* Date */}
                <td className="px-4 py-3 text-[12px] text-gray-500 hidden xl:table-cell align-top whitespace-nowrap">
                  {formatDateTime(item.createdAt)}
                </td>

                {/* Statut */}
                <td className="px-4 py-3 text-center align-top">
                  <button
                    type="button"
                    onClick={() => toggleActive(item.documentId, item.isActive !== false)}
                    className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold transition-colors ${
                      item.isActive !== false
                        ? "bg-green-100 text-green-700 hover:bg-green-200"
                        : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                    }`}
                  >
                    {item.isActive !== false ? "Actif" : "Désactivé"}
                  </button>
                </td>

                {/* Actions rapides */}
                <td className="px-4 py-3 align-top">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => toggleActive(item.documentId, item.isActive !== false)}
                      className="p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-[#1d2327] transition-colors"
                      title={item.isActive !== false ? "Désactiver" : "Activer"}
                    >
                      {item.isActive !== false ? <EyeOff size={13} /> : <Eye size={13} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => togglePin(item.documentId, !!item.isPinned)}
                      className={`p-1 rounded hover:bg-gray-100 transition-colors ${item.isPinned ? "text-amber-500" : "text-gray-400 hover:text-amber-500"}`}
                      title={item.isPinned ? "Dépingler" : "Épingler"}
                    >
                      <Pin size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(item.documentId)}
                      className="p-1 rounded hover:bg-red-50 text-gray-400 hover:text-red-600 transition-colors"
                      title="Supprimer"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Footer pagination */}
        {(pagination.total ?? 0) > 0 && (
          <div className="px-4 py-2.5 border-t border-gray-100 text-[12px] text-gray-500 flex items-center justify-between">
            <span>
              {filtered.length} affichés
              {search || filterArticle || filterStatus !== "all" || filterDate !== "all"
                ? ` (filtre actif sur ${pagination.total ?? items.length} total)`
                : ` sur ${pagination.total ?? items.length}`}
            </span>
            {counts.pinned > 0 && (
              <span className="flex items-center gap-1 text-amber-600">
                <Pin size={11} /> {counts.pinned} épinglé{counts.pinned > 1 ? "s" : ""}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Modal confirmation suppression */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-2xl p-6 max-w-sm w-full border border-gray-200">
            <h3 className="font-semibold text-[#1d2327] mb-2">Supprimer ce commentaire ?</h3>
            <p className="text-[13px] text-gray-500 mb-5">Cette action est irréversible.</p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded text-[13px] font-medium hover:bg-gray-50 transition-colors"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => del(confirmDelete)}
                className="flex-1 px-4 py-2 bg-[#b32d2e] text-white rounded text-[13px] font-medium hover:bg-[#a00] transition-colors"
              >
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
