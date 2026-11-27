"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  Edit2,
  FileText,
  MoreHorizontal,
  Power,
  Trash2,
} from "lucide-react";
import { Badge, formatDateTime } from "@/components/CrudPage";

import { stripBreakingCmPublicationStatus } from "@/lib/breaking/cm-payload";

export interface BreakingNewsRow {
  documentId: string;
  text?: string;
  title?: string;
  link?: string;
  externalUrl?: string;
  url?: string;
  level?: string;
  priority?: "critical" | "elevated" | "normal" | string;
  status?: string;
  isActive?: boolean;
  startAt?: string;
  publishedDate?: string;
  expiresAt?: string;
  createdByAdmin?: string;
  displayModes?: string[] | unknown;
  updatedAt?: string;
  article?: { documentId?: string; title?: string; slug?: string } | null;
}

const STATUS_LABEL: Record<string, string> = {
  draft: "Brouillon",
  scheduled: "Programmé",
  active: "Actif",
  expired: "Expiré",
  archived: "Archivé",
  disabled: "Inactif",
  article: "Article",
};

const STATUS_COLOR: Record<string, "green" | "red" | "yellow" | "blue" | "gray" | "purple"> = {
  draft: "gray",
  scheduled: "blue",
  active: "green",
  expired: "purple",
  archived: "gray",
  disabled: "gray",
  article: "red",
};

function readTitle(item: BreakingNewsRow) {
  if (item.article?.title?.trim()) return item.article.title.trim();
  return item.title?.trim() || item.text?.trim() || "";
}

import { hasLinkedArticle } from "@/lib/breaking/normalize-entry";

function isArticleLinked(item: BreakingNewsRow) {
  return hasLinkedArticle(item.article ?? null);
}

function readStatus(item: BreakingNewsRow) {
  if (item.status) return item.status;
  return item.isActive ? "active" : "disabled";
}

function readStartAt(item: BreakingNewsRow) {
  return item.startAt || item.publishedDate;
}

type RowAction = {
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  onClick?: () => void;
  href?: string;
  variant?: "default" | "danger";
  disabled?: boolean;
};

function RowActionsMenu({ actions }: { actions: RowAction[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  if (actions.length === 0) return null;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="p-1.5 rounded-lg border border-gray-100 bg-white hover:bg-gray-50 text-gray-600"
        aria-label="Actions"
      >
        <MoreHorizontal size={16} />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 z-20 min-w-[180px] rounded-lg border border-gray-100 bg-white shadow-lg py-1">
          {actions.map((action) => {
            const Icon = action.icon;
            const cls = `w-full flex items-center gap-2 px-3 py-2 text-sm text-left hover:bg-gray-50 ${
              action.variant === "danger" ? "text-red-600" : "text-[#1d2327]"
            } ${action.disabled ? "opacity-40 pointer-events-none" : ""}`;

            if (action.href) {
              return (
                <Link
                  key={action.label}
                  href={action.href}
                  className={cls}
                  onClick={() => setOpen(false)}
                >
                  <Icon size={14} />
                  {action.label}
                </Link>
              );
            }

            return (
              <button
                key={action.label}
                type="button"
                className={cls}
                disabled={action.disabled}
                onClick={() => {
                  setOpen(false);
                  action.onClick?.();
                }}
              >
                <Icon size={14} />
                {action.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function BreakingNewsTable({
  items,
  basePath,
}: {
  items: BreakingNewsRow[];
  basePath: string;
}) {
  const router = useRouter();
  const [, start] = useTransition();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const filteredEntries = useMemo(() => {
    if (statusFilter === "article") {
      return items.filter((item) => isArticleLinked(item));
    }
    let list = items;
    if (statusFilter) list = list.filter((item) => readStatus(item) === statusFilter);
    if (search) {
      const q = search.toLowerCase();
      list = list.filter((item) => readTitle(item).toLowerCase().includes(q));
    }
    return list;
  }, [items, search, statusFilter]);

  const totalCount = filteredEntries.length;

  async function patch(documentId: string, data: Record<string, unknown>) {
    setBusyId(documentId);
    await fetch(`/api/admin/breaking-news/${documentId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(stripBreakingCmPublicationStatus(data)),
    });
    setBusyId(null);
    start(() => router.refresh());
  }

  async function activate(item: BreakingNewsRow) {
    setBusyId(item.documentId);
    await fetch(`/api/admin/breaking-news/${item.documentId}/activate`, { method: "POST" });
    setBusyId(null);
    start(() => router.refresh());
  }

  async function deactivate(item: BreakingNewsRow) {
    setBusyId(item.documentId);
    await fetch(`/api/admin/breaking-news/${item.documentId}/deactivate`, { method: "POST" });
    setBusyId(null);
    start(() => router.refresh());
  }

  async function softDelete(item: BreakingNewsRow) {
    if (!confirm("Supprimer cette alerte ?")) return;
    await patch(item.documentId, {
      status: "archived",
      isActive: false,
      archivedAt: new Date().toISOString(),
    });
  }

  function buildEntryActions(item: BreakingNewsRow): RowAction[] {
    const disabled = busyId === item.documentId;
    const linkedArticle = isArticleLinked(item);
    const hasArticleLink = linkedArticle && item.article?.documentId;
    const actions: RowAction[] = [];

    if (hasArticleLink) {
      actions.push({
        label: "Modifier l'article",
        icon: FileText,
        href: `/admin/articles/${item.article!.documentId}/modifier`,
      });
    }

    actions.push({
      label: hasArticleLink ? "Modifier l'alerte" : "Modifier",
      icon: Edit2,
      href: `${basePath}/${item.documentId}/modifier`,
    });

    // Basé sur isActive — plus fiable que le champ status Strapi
    if (item.isActive) {
      actions.push({
        label: "Désactiver",
        icon: Power,
        disabled,
        onClick: () => deactivate(item),
      });
    } else {
      actions.push({
        label: "Activer",
        icon: Power,
        disabled,
        onClick: () => activate(item),
      });
    }

    actions.push({
      label: "Supprimer",
      icon: Trash2,
      variant: "danger",
      disabled,
      onClick: () => softDelete(item),
    });

    return actions;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 items-center">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher par titre…"
          className="text-sm border border-gray-100 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:border-gray-400 min-w-[200px]"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="text-sm border border-gray-100 rounded-lg px-3 py-2 bg-white"
        >
          <option value="">Tous statuts</option>
          <option value="article">Lié à un article</option>
          <option value="active">Actif</option>
          <option value="disabled">Inactif</option>
        </select>
        <span className="text-xs text-gray-500 ml-auto">{totalCount} résultat(s)</span>
      </div>

      <div className="bg-white border border-gray-100 rounded-xl overflow-x-auto">
        <table className="w-full text-sm min-w-[700px]">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50/50">
              <th className="text-left px-4 py-3 font-semibold text-gray-500 text-xs uppercase">Titre</th>
              <th className="text-left px-3 py-3 font-semibold text-gray-500 text-xs uppercase">Statut</th>
              <th className="text-left px-3 py-3 font-semibold text-gray-500 text-xs uppercase">Début</th>
              <th className="text-left px-3 py-3 font-semibold text-gray-500 text-xs uppercase">Expiration</th>
              <th className="text-right px-4 py-3 font-semibold text-gray-500 text-xs uppercase w-[72px]">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {totalCount === 0 && (
              <tr>
                <td colSpan={5} className="text-center py-10 text-gray-500">
                  Aucun élément pour ce filtre
                </td>
              </tr>
            )}

            {filteredEntries.map((item) => {
              const status = readStatus(item);
              const linkedArticle = isArticleLinked(item);

              return (
                <tr key={item.documentId} className={`hover:bg-gray-50/30 ${linkedArticle ? "bg-red-50/20" : ""}`}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 max-w-[340px]">
                      {linkedArticle ? (
                        <FileText size={13} className="text-red-500 shrink-0" />
                      ) : (
                        <AlertTriangle size={13} className="text-red-500 shrink-0" />
                      )}
                      <span className="line-clamp-2 text-[#1d2327]">{readTitle(item)}</span>
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-1">
                      <Badge color={STATUS_COLOR[status] ?? "gray"}>
                        {STATUS_LABEL[status] ?? status}
                      </Badge>
                      {linkedArticle && (
                        <Badge color="red">Article</Badge>
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-3 text-gray-500 text-xs whitespace-nowrap">
                    {formatDateTime(readStartAt(item))}
                  </td>
                  <td className="px-3 py-3 text-gray-500 text-xs whitespace-nowrap">
                    {formatDateTime(item.expiresAt)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end">
                      <RowActionsMenu actions={buildEntryActions(item)} />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
