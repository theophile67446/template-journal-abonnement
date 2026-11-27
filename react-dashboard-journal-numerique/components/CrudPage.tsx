"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { formatDateTime } from "@/lib/utils";

export interface Column<T> {
  key: string;
  label: string;
  render?: (row: T) => React.ReactNode;
  className?: string;
}

interface Props<T extends { documentId: string }> {
  rows: T[];
  columns: Column<T>[];
  uid: string;
  newHref?: string;
  editHref: (row: T) => string;
  pagination?: { page?: number; pageCount?: number; total?: number };
  currentPage?: number;
  searchValue?: string;
  onSearchChange?: (v: string) => void;
  extra?: React.ReactNode;
  hideNewButton?: boolean;
  hideDelete?: boolean;
  pageHref?: (page: number) => string;
}

export function CrudPage<T extends { documentId: string }>({
  rows, columns, uid, newHref, editHref, pagination, currentPage = 1, searchValue, onSearchChange, extra, hideNewButton, hideDelete, pageHref,
}: Props<T>) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [search, setSearch] = useState(searchValue ?? "");

  async function del(documentId: string) {
    if (!confirm("Supprimer cette entrée définitivement ?")) return;
    await fetch(`/api/strapi/collection-types/${uid}/${documentId}`, { method: "DELETE" });
    start(() => router.refresh());
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3 flex-1 flex-wrap">
          {onSearchChange && (
            <form onSubmit={(e) => { e.preventDefault(); onSearchChange(search); }} className="flex gap-2">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher…"
                className="text-[13px] border border-gray-200 rounded-lg px-3 py-2 focus:border-gray-400 focus:outline-none bg-white"
              />
              <button type="submit" className="text-[13px] border border-gray-200 rounded-lg px-3 py-2 bg-white hover:bg-gray-50 text-[#1d2327] transition-colors">
                Rechercher
              </button>
            </form>
          )}
          {extra}
        </div>
        {!hideNewButton && newHref && (
          <Link href={newHref} className="bg-[#1d2327] hover:bg-black text-white text-[13px] px-4 py-2 rounded-lg font-medium transition-colors">
            + Ajouter
          </Link>
        )}
      </div>

      {/* Table */}
      <div className="bg-white border border-gray-100 rounded-xl shadow-[0_1px_2px_rgba(0,0,0,.04)] overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50/60 border-b border-gray-100">
              {columns.map((col) => (
                <th key={col.key} className={`text-left px-4 py-3 text-[11px] font-semibold text-gray-500 uppercase tracking-wide ${col.className ?? ""}`}>
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {rows.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="text-center py-10 text-gray-500 text-[13px]">
                  Aucune entrée
                </td>
              </tr>
            )}
            {rows.map((row) => (
              <tr key={row.documentId} className="group transition-colors hover:bg-gray-50/60">
                {columns.map((col, colIdx) => (
                  <td key={col.key} className={`px-4 py-3 text-[13px] text-[#1d2327] ${col.className ?? ""}`}>
                    {colIdx === 0 ? (
                      <div>
                        <div className="font-medium">
                          {col.render ? col.render(row) : String((row as Record<string, unknown>)[col.key] ?? "")}
                        </div>
                        <div className="flex items-center gap-0 text-[11px] opacity-0 group-hover:opacity-100 transition-opacity mt-0.5">
                          <Link href={editHref(row)} className="text-gray-500 hover:text-[#1d2327] hover:underline">
                            Modifier
                          </Link>
                          {!hideDelete && (
                            <>
                              <span className="text-gray-300 mx-1">|</span>
                              <button onClick={() => del(row.documentId)} className="text-gray-500 hover:text-red-600 hover:underline">
                                Supprimer
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ) : (
                      col.render ? col.render(row) : String((row as Record<string, unknown>)[col.key] ?? "")
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {(pagination?.pageCount ?? 0) > 1 && (
        <div className="flex items-center justify-between text-[13px] text-gray-500">
          <p>{pagination?.total} entrées · page {pagination?.page} sur {pagination?.pageCount}</p>
          <div className="flex items-center gap-1">
            {currentPage > 1 && (
              <button onClick={() => start(() => router.push(pageHref ? pageHref(currentPage - 1) : `?page=${currentPage - 1}`))} className="px-3 py-1.5 border border-gray-200 rounded-lg bg-white hover:bg-gray-50 transition-colors">
                ‹ Précédent
              </button>
            )}
            <span className="px-3 py-1.5 border border-gray-200 rounded-lg bg-white font-medium text-[#1d2327]">{currentPage}</span>
            {currentPage < (pagination?.pageCount ?? 1) && (
              <button onClick={() => start(() => router.push(pageHref ? pageHref(currentPage + 1) : `?page=${currentPage + 1}`))} className="px-3 py-1.5 border border-gray-200 rounded-lg bg-white hover:bg-gray-50 transition-colors">
                Suivant ›
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function Badge({ children, color = "gray" }: { children: React.ReactNode; color?: "green" | "red" | "yellow" | "blue" | "gray" | "purple" }) {
  const map = {
    green: "bg-emerald-50 text-emerald-700 border-emerald-100",
    red: "bg-red-50 text-red-700 border-red-100",
    yellow: "bg-yellow-50 text-yellow-700 border-yellow-100",
    blue: "bg-blue-50 text-blue-700 border-blue-100",
    gray: "bg-gray-100 text-gray-600 border-gray-100",
    purple: "bg-purple-50 text-purple-700 border-purple-100",
  };
  return <span className={`inline-block text-[11px] px-2 py-0.5 rounded-full font-medium border ${map[color]}`}>{children}</span>;
}

export { formatDateTime };
