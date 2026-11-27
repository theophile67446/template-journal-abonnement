"use client";

import { useState } from "react";
import Link from "next/link";
import { Pencil, Trash2, ToggleLeft, ToggleRight, ImageIcon } from "lucide-react";

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL ?? "";
const UID_STR = "api::archive-collection.archive-collection";

const CATEGORIES: Record<string, string> = {
  histoire: "Histoire", sports: "Sports", politique: "Politique",
  culture: "Culture", societe: "Société", international: "International",
};

const CAT_COLORS: Record<string, string> = {
  histoire: "bg-amber-100 text-amber-700", sports: "bg-red-100 text-red-700",
  politique: "bg-green-100 text-green-700", culture: "bg-purple-100 text-purple-700",
  societe: "bg-blue-100 text-blue-700", international: "bg-orange-100 text-orange-700",
};

interface Collection {
  documentId: string;
  title: string;
  slug?: string;
  period?: string;
  description: string;
  category: string;
  documentCount?: string;
  isPublished: boolean;
  isFeatured: boolean;
  sortOrder: number;
  coverImage?: { url: string } | null;
}

export default function CollectionsClient({ items: initial }: { items: Collection[] }) {
  const [items, setItems] = useState<Collection[]>(initial);
  const [filterCat, setFilterCat] = useState("");
  const [filterPub, setFilterPub] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const filtered = items.filter((c) => {
    if (filterCat && c.category !== filterCat) return false;
    if (filterPub === "pub"   && !c.isPublished) return false;
    if (filterPub === "draft" &&  c.isPublished) return false;
    return true;
  });

  async function togglePublished(c: Collection) {
    await fetch(`/api/strapi/collection-types/${UID_STR}/${c.documentId}`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPublished: !c.isPublished }),
    });
    setItems((prev) => prev.map((x) => x.documentId === c.documentId ? { ...x, isPublished: !x.isPublished } : x));
  }

  async function deleteCollection(documentId: string) {
    await fetch(`/api/strapi/collection-types/${UID_STR}/${documentId}`, { method: "DELETE" });
    setItems((prev) => prev.filter((c) => c.documentId !== documentId));
    setConfirmDelete(null);
  }

  function imgUrl(cover?: { url: string } | null) {
    if (!cover?.url) return null;
    return cover.url.startsWith("http") ? cover.url : `${STRAPI_URL}${cover.url}`;
  }

  return (
    <div className="max-w-4xl space-y-4">
      {/* Filtres */}
      <div className="flex flex-wrap gap-3 bg-white border border-gray-100 rounded-xl p-4">
        <select value={filterCat} onChange={(e) => setFilterCat(e.target.value)}
          className="text-[13px] border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:border-gray-400">
          <option value="">Toutes catégories</option>
          {Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select value={filterPub} onChange={(e) => setFilterPub(e.target.value)}
          className="text-[13px] border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:border-gray-400">
          <option value="">Tous statuts</option>
          <option value="pub">Publiées</option>
          <option value="draft">Brouillons</option>
        </select>
        <span className="text-[12px] text-gray-400 self-center ml-auto">{filtered.length} résultat(s)</span>
      </div>

      {/* Liste */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-sm">Aucune collection. <Link href="/admin/archives/collections/nouveau" className="text-[#0A8A43] underline">Créer la première.</Link></p>
        </div>
      ) : (
        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
          <table className="w-full text-[13px]">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left px-4 py-3 font-semibold text-gray-600 w-14" />
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Titre</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Catégorie</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Période</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Statut</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map((c) => {
                const url = imgUrl(c.coverImage);
                return (
                  <tr key={c.documentId} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="w-12 h-9 rounded-lg overflow-hidden bg-gray-100 flex items-center justify-center flex-shrink-0">
                        {url ? (
                          <img src={url} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <ImageIcon size={14} className="text-gray-300" />
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#1d2327]">{c.title}</p>
                      {c.documentCount && <p className="text-[11px] text-gray-400">{c.documentCount}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-bold ${CAT_COLORS[c.category] ?? "bg-gray-100 text-gray-600"}`}>
                        {CATEGORIES[c.category] ?? c.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-500">{c.period ?? "—"}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-bold ${c.isPublished ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                        {c.isPublished ? "Publié" : "Brouillon"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1 justify-end">
                        <Link href={`/admin/archives/collections/${c.documentId}/modifier`}
                          className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-[#1d2327]">
                          <Pencil size={13} />
                        </Link>
                        <button type="button" onClick={() => togglePublished(c)} className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400">
                          {c.isPublished ? <ToggleRight size={15} className="text-[#0A8A43]" /> : <ToggleLeft size={15} />}
                        </button>
                        <button type="button" onClick={() => setConfirmDelete(c.documentId)} className="p-1.5 hover:bg-red-50 rounded-lg text-gray-400 hover:text-red-500">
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

      {confirmDelete && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-sm w-full">
            <p className="font-bold text-[#1d2327] mb-2">Supprimer cette collection ?</p>
            <p className="text-[13px] text-gray-500 mb-5">Les items associés seront aussi supprimés.</p>
            <div className="flex gap-3">
              <button type="button" onClick={() => setConfirmDelete(null)} className="flex-1 px-4 py-2 border border-gray-200 rounded-lg text-[13px] font-bold">Annuler</button>
              <button type="button" onClick={() => deleteCollection(confirmDelete)} className="flex-1 px-4 py-2 bg-red-500 text-white rounded-lg text-[13px] font-bold">Supprimer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
