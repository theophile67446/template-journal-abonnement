"use client";

import { useState, useTransition, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { formatDate } from "@/lib/utils";
import { ArrowRight } from "lucide-react";

const UID = "api::article.article";

interface Article {
  documentId: string;
  title: string;
  publishedAt: string | null;
  updatedAt: string;
  isPremium?: boolean;
  isBreaking?: boolean;
  isFeatured?: boolean;
  isHighlight?: boolean;
  isSponsored?: boolean;
  author?: { name: string };
  rubric?: { title: string };
  cover?: { url: string };
  status?: string;
}

interface Pagination {
  page?: number;
  pageSize?: number;
  pageCount?: number;
  total?: number;
}

interface Rubric   { documentId: string; title: string }

interface Props {
  articles: Article[];
  pagination: Pagination;
  rubrics: Rubric[];
  currentPage: number;
  filters: { search?: string; status?: string; rubric?: string };
  counts: { total: number; published: number; draft: number; premium: number; featured: number; sponsored: number };
}

export default function ArticlesTable({
  articles, pagination, rubrics, currentPage, filters, counts,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();

  const [search, setSearch] = useState(filters.search ?? "");
  const [selected, setSelected] = useState<string[]>([]);
  const [bulkAction, setBulkAction] = useState("");
  const [filterRubric, setFilterRubric] = useState(filters.rubric ?? "");

  // Synchroniser l'état local avec les props lors des navigations douces (Next.js soft-nav)
  useEffect(() => {
    setSearch(filters.search ?? "");
  }, [filters.search]);

  useEffect(() => {
    setFilterRubric(filters.rubric ?? "");
  }, [filters.rubric]);

  function updateParams(updates: Record<string, string>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (v) params.set(k, v);
      else params.delete(k);
    }
    params.delete("page");
    startTransition(() => router.push(`/admin/articles?${params.toString()}`));
  }

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    updateParams({ search });
  }

  function applyFilter(e: React.FormEvent) {
    e.preventDefault();
    updateParams({ rubric: filterRubric });
  }

  async function applyBulkAction(e: React.FormEvent) {
    e.preventDefault();
    if (!bulkAction || selected.length === 0) return;
    for (const docId of selected) {
      if (bulkAction === "publish") {
        await fetch(`/api/strapi/collection-types/${UID}/${docId}/actions/publish`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      } else if (bulkAction === "unpublish") {
        await fetch(`/api/strapi/collection-types/${UID}/${docId}/actions/unpublish`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      } else if (bulkAction === "delete") {
        if (confirm(`Supprimer ${selected.length} article(s) définitivement ?`)) {
          await fetch(`/api/strapi/collection-types/${UID}/${docId}`, { method: "DELETE" });
        }
      }
    }
    setSelected([]);
    setBulkAction("");
    startTransition(() => router.refresh());
  }

  async function togglePublish(documentId: string, isPublished: boolean) {
    const endpoint = isPublished ? "unpublish" : "publish";
    await fetch(`/api/strapi/collection-types/${UID}/${documentId}/actions/${endpoint}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    startTransition(() => router.refresh());
  }

  async function deleteArticle(documentId: string) {
    if (!confirm("Supprimer cet article définitivement ?")) return;
    await fetch(`/api/strapi/collection-types/${UID}/${documentId}`, { method: "DELETE" });
    startTransition(() => router.refresh());
  }

  function toggleSelectAll() {
    if (selected.length === articles.length) setSelected([]);
    else setSelected(articles.map((a) => a.documentId));
  }

  function toggleSelect(docId: string) {
    setSelected((prev) => prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId]);
  }

  const activeStatus = filters.status ?? "";

  const tabs = [
    { label: "Tous", value: "", count: counts.total },
    { label: "Publiés", value: "published", count: counts.published },
    { label: "Brouillons", value: "draft", count: counts.draft },
    { label: "Premium", value: "premium", count: counts.premium },
    { label: "À la une", value: "featured", count: counts.featured },
    { label: "Sponsorisés", value: "sponsored", count: counts.sponsored },
  ];

  const pageCount = pagination.pageCount ?? 1;
  const total = pagination.total ?? 0;

  return (
    <div className="space-y-0">
      {/* Top bar */}
      <div className="flex items-center justify-between mb-3">
        <h1 className="text-xl font-semibold text-[#1d2327] leading-tight">Articles</h1>
        <Link href="/admin/articles/nouveau" className="text-[13px] text-gray-500 hover:text-[#1d2327] font-medium transition-colors">
          + Ajouter
        </Link>
      </div>

      {/* Tabs */}
      <ul className="flex items-center gap-0 mb-3 text-[13px]">
        {tabs.map((tab, i) => {
          const isActive = activeStatus === tab.value;
          return (
            <li key={tab.value} className="flex items-center">
              {i > 0 && <span className="text-gray-200 mx-1.5 select-none">|</span>}
              <button
                onClick={() => updateParams({ status: tab.value })}
                className={isActive ? "font-semibold text-[#1d2327] cursor-default" : "text-gray-500 hover:text-[#1d2327] cursor-pointer transition-colors"}
              >
                {tab.label} <span className="text-gray-400">({tab.count})</span>
              </button>
            </li>
          );
        })}
      </ul>

      {/* Action bar */}
      <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
        <form onSubmit={applyBulkAction} className="flex items-center gap-1">
          <select value={bulkAction} onChange={(e) => setBulkAction(e.target.value)}
            className="text-[13px] px-2 py-1.5 border border-gray-200 rounded-lg bg-white text-[#1d2327] focus:outline-none focus:border-gray-400">
            <option value="">Actions groupées</option>
            <option value="publish">Publier</option>
            <option value="unpublish">Dépublier</option>
            <option value="delete">Supprimer</option>
          </select>
          <button type="submit" className="px-3 py-1.5 text-[13px] bg-white border border-gray-200 rounded-lg hover:bg-gray-50 text-[#1d2327] transition-colors">
            Appliquer
          </button>
          {selected.length > 0 && <span className="text-[12px] text-gray-500 ml-1">{selected.length} sélectionné{selected.length > 1 ? "s" : ""}</span>}
        </form>

        <form onSubmit={applyFilter} className="flex items-center gap-1">
          <select value={filterRubric} onChange={(e) => setFilterRubric(e.target.value)}
            className="text-[13px] px-2 py-1.5 border border-gray-200 rounded-lg bg-white text-[#1d2327] focus:outline-none focus:border-gray-400">
            <option value="">Toutes les rubriques</option>
            {rubrics.map((r) => <option key={r.documentId} value={r.documentId}>{r.title}</option>)}
          </select>
          <button type="submit" className="px-3 py-1.5 text-[13px] bg-white border border-gray-200 rounded-lg hover:bg-gray-50 text-[#1d2327] transition-colors">
            Filtrer
          </button>
        </form>

        <form onSubmit={submitSearch} className="flex items-center gap-1">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher des articles"
            className="text-[13px] px-3 py-1.5 border border-gray-200 rounded-lg bg-white text-[#1d2327] focus:outline-none focus:border-gray-400 w-48" />
          <button type="submit" className="px-3 py-1.5 text-[13px] bg-white border border-gray-200 rounded-lg hover:bg-gray-50 text-[#1d2327] transition-colors">
            Chercher
          </button>
        </form>
      </div>

      {/* Table */}
      <div className="bg-white border border-gray-100 rounded-xl shadow-[0_1px_2px_rgba(0,0,0,.04)] overflow-hidden">
        {articles.length === 0 ? (
          <div className="px-6 py-8 text-center">
            <p className="text-sm text-gray-500 mb-3">Aucun article trouvé.</p>
            <Link href="/admin/articles/nouveau" className="inline-block px-4 py-2 text-[13px] bg-white border border-gray-200 rounded-lg hover:bg-gray-50 text-[#1d2327] transition-colors">
              Ajouter le premier
            </Link>
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50/60 border-b border-gray-100">
              <tr>
                <th style={{ width: 30 }} className="px-3 py-3 text-left"><input type="checkbox" checked={selected.length === articles.length && articles.length > 0} onChange={toggleSelectAll} className="w-4 h-4" /></th>
                <th className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide px-3 py-3 text-left">Titre</th>
                <th className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide px-3 py-3 text-left hidden md:table-cell">Auteur</th>
                <th className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide px-3 py-3 text-left hidden lg:table-cell">Rubrique</th>
                <th className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide px-3 py-3 text-left hidden xl:table-cell">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {articles.map((article) => {
                // Utiliser le champ status du CM (fiable), avec fallback sur publishedAt
                const isPublished = article.status === "published" || article.status === "modified" || !!article.publishedAt;
                const editHref = `/admin/articles/${article.documentId}/modifier`;
                return (
                  <tr key={article.documentId} className="group hover:bg-gray-50/60 transition-colors">
                    <td style={{ width: 30 }} className="px-3 py-2.5 align-top pt-3">
                      <input type="checkbox" checked={selected.includes(article.documentId)} onChange={() => toggleSelect(article.documentId)} className="w-4 h-4" />
                    </td>
                    <td className="px-3 py-2.5 align-top">
                      <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                        <Link href={editHref} className="text-[#1d2327] hover:text-gray-700 text-[13px] font-medium leading-snug">
                          {article.title}
                        </Link>
                        {article.isHighlight && !isPublished && <span className="text-[10px] bg-red-50 text-red-600 px-1.5 py-0.5 rounded font-medium border border-red-200" title="Hero en brouillon — non visible sur le site">⭐ Hero (brouillon)</span>}
                        {article.isHighlight &&  isPublished && <span className="text-[10px] bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded font-medium border border-amber-200">⭐ Hero</span>}
                        {article.isPremium   && <span className="text-[10px] bg-yellow-50 text-yellow-700 px-1.5 py-0.5 rounded font-medium border border-yellow-100">Premium</span>}
                        {article.isBreaking  && <span className="text-[10px] bg-red-50 text-red-700 px-1.5 py-0.5 rounded font-medium border border-red-100">Breaking</span>}
                        {article.isFeatured  && <span className="text-[10px] bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded font-medium border border-blue-100">À la une</span>}
                        {article.isSponsored && <span className="text-[10px] bg-purple-50 text-purple-700 px-1.5 py-0.5 rounded font-medium border border-purple-100">Sponsorisé</span>}
                      </div>
                      <div className="flex items-center gap-0 text-[11px] opacity-0 group-hover:opacity-100 transition-opacity mt-0.5">
                        <Link href={editHref} className="text-gray-500 hover:text-[#1d2327] hover:underline">Modifier</Link>
                        <span className="text-gray-300 mx-1">|</span>
                        <button onClick={() => togglePublish(article.documentId, isPublished)} className="text-gray-500 hover:text-[#1d2327] hover:underline">{isPublished ? "Dépublier" : "Publier"}</button>
                        <span className="text-gray-300 mx-1">|</span>
                        <button onClick={() => deleteArticle(article.documentId)} className="text-gray-500 hover:text-red-600 hover:underline">Corbeille</button>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 align-top text-[13px] hidden md:table-cell text-gray-600">
                      {article.author?.name ?? "—"}
                    </td>
                    <td className="px-3 py-2.5 align-top text-[13px] hidden lg:table-cell text-gray-600">
                      {article.rubric?.title ?? "—"}
                    </td>
                    <td className="px-3 py-2.5 align-top hidden xl:table-cell">
                      <span className="text-[13px] text-gray-600">{isPublished ? "Publié" : "Brouillon"}</span>
                      <p className="text-[11px] text-gray-400">{formatDate(article.updatedAt)}</p>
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
        <div className="flex items-center justify-between mt-3 flex-wrap gap-2">
          <span className="text-[13px] text-gray-500">{total} article{total > 1 ? "s" : ""}</span>
          <div className="flex items-center gap-1 text-[13px] text-gray-500">
            <button onClick={() => startTransition(() => router.push(`/admin/articles?${new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(searchParams.toString())), page: "1" }).toString()}`))} disabled={currentPage <= 1}
              className="px-2 py-1 text-gray-500 hover:text-[#1d2327] disabled:text-gray-300 disabled:cursor-default">«</button>
            <button onClick={() => startTransition(() => router.push(`/admin/articles?${new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(searchParams.toString())), page: String(currentPage - 1) }).toString()}`))} disabled={currentPage <= 1}
              className="px-2 py-1 text-gray-500 hover:text-[#1d2327] disabled:text-gray-300 disabled:cursor-default">‹</button>
            <span className="flex items-center gap-1">
              <input type="number" min={1} max={pageCount} defaultValue={currentPage}
                onKeyDown={(e) => { if (e.key === "Enter") { const val = parseInt((e.target as HTMLInputElement).value); if (val >= 1 && val <= pageCount) startTransition(() => router.push(`/admin/articles?${new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(searchParams.toString())), page: String(val) }).toString()}`)); } }}
                className="w-10 text-center text-[13px] border border-gray-200 rounded-lg px-1 py-1 focus:outline-none focus:border-gray-400" />
              <span>de {pageCount}</span>
            </span>
            <button onClick={() => startTransition(() => router.push(`/admin/articles?${new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(searchParams.toString())), page: String(currentPage + 1) }).toString()}`))} disabled={currentPage >= pageCount}
              className="px-2 py-1 text-gray-500 hover:text-[#1d2327] disabled:text-gray-300 disabled:cursor-default">›</button>
            <button onClick={() => startTransition(() => router.push(`/admin/articles?${new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(searchParams.toString())), page: String(pageCount) }).toString()}`))} disabled={currentPage >= pageCount}
              className="px-2 py-1 text-gray-500 hover:text-[#1d2327] disabled:text-gray-300 disabled:cursor-default">»</button>
          </div>
        </div>
      )}
    </div>
  );
}
