"use client";

import { useState } from "react";
import Link from "next/link";
import { Pencil, Trash2, ToggleLeft, ToggleRight, ImageIcon } from "lucide-react";

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL ?? "";
const UID_STR = "api::archive-item.archive-item";

const TYPES: Record<string, string> = {
  DOCUMENT: "Document", PHOTO: "Photo", DOSSIER: "Dossier", VIDEO: "Vidéo", UNE: "Une",
};
const TYPE_COLORS: Record<string, string> = {
  DOCUMENT: "bg-blue-100 text-blue-700", PHOTO: "bg-green-100 text-green-700",
  DOSSIER: "bg-amber-100 text-amber-700", VIDEO: "bg-red-100 text-red-700", UNE: "bg-purple-100 text-purple-700",
};

interface Item {
  documentId: string;
  title: string;
  date: string;
  type: string;
  description?: string;
  isPublished: boolean;
  sortOrder: number;
  image?: { url: string } | null;
  collection?: { title: string } | null;
}

export default function ItemsClient({ items: initial, collections }: { items: Item[]; collections: any[] }) {
  const [items, setItems] = useState<Item[]>(initial);
  const [filterType, setFilterType] = useState("");
  const [filterCol, setFilterCol] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const filtered = items.filter((i) => {
    if (filterType && i.type !== filterType) return false;
    if (filterCol  && i.collection?.title !== filterCol) return false;
    return true;
  });

  async function togglePublished(item: Item) {
    await fetch(`/api/strapi/collection-types/${UID_STR}/${item.documentId}`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPublished: !item.isPublished }),
    });
    setItems((prev) => prev.map((x) => x.documentId === item.documentId ? { ...x, isPublished: !x.isPublished } : x));
  }

  async function deleteItem(documentId: string) {
    await fetch(`/api/strapi/collection-types/${UID_STR}/${documentId}`, { method: "DELETE" });
    setItems((prev) => prev.filter((i) => i.documentId !== documentId));
    setConfirmDelete(null);
  }

  const colTitles = Array.from(new Set(items.map((i) => i.collection?.title).filter(Boolean)));

  return (
    <div className="max-w-4xl space-y-4">
      <div className="flex flex-wrap gap-3 bg-white border border-gray-100 rounded-xl p-4">
        <select value={filterType} onChange={(e) => setFilterType(e.target.value)}
          className="text-[13px] border border-gray-200 rounded-lg px-3 py-2 focus:outline-none">
          <option value="">Tous les types</option>
          {Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select value={filterCol} onChange={(e) => setFilterCol(e.target.value)}
          className="text-[13px] border border-gray-200 rounded-lg px-3 py-2 focus:outline-none">
          <option value="">Toutes collections</option>
          {colTitles.map((t) => <option key={t} value={t!}>{t}</option>)}
        </select>
        <span className="text-[12px] text-gray-400 self-center ml-auto">{filtered.length} résultat(s)</span>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-sm">Aucun item. <Link href="/admin/archives/items/nouveau" className="text-[#0A8A43] underline">Créer le premier.</Link></p>
        </div>
      ) : (
        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
          <table className="w-full text-[13px]">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left px-4 py-3 font-semibold text-gray-600 w-14" />
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Titre</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Type</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Date</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Collection</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map((item) => {
                const imgUrl = item.image?.url
                  ? (item.image.url.startsWith("http") ? item.image.url : `${STRAPI_URL}${item.image.url}`)
                  : null;
                return (
                  <tr key={item.documentId} className={`hover:bg-gray-50 ${!item.isPublished ? "opacity-60" : ""}`}>
                    <td className="px-4 py-3">
                      <div className="w-12 h-9 rounded-lg overflow-hidden bg-gray-100 flex items-center justify-center">
                        {imgUrl ? <img src={imgUrl} alt="" className="w-full h-full object-cover" /> : <ImageIcon size={14} className="text-gray-300" />}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#1d2327]">{item.title}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-bold ${TYPE_COLORS[item.type] ?? "bg-gray-100 text-gray-600"}`}>
                        {TYPES[item.type] ?? item.type}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-500">{item.date}</td>
                    <td className="px-4 py-3 text-gray-400">{item.collection?.title ?? "—"}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1 justify-end">
                        <Link href={`/admin/archives/items/${item.documentId}/modifier`}
                          className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-[#1d2327]">
                          <Pencil size={13} />
                        </Link>
                        <button type="button" onClick={() => togglePublished(item)} className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400">
                          {item.isPublished ? <ToggleRight size={15} className="text-[#0A8A43]" /> : <ToggleLeft size={15} />}
                        </button>
                        <button type="button" onClick={() => setConfirmDelete(item.documentId)} className="p-1.5 hover:bg-red-50 rounded-lg text-gray-400 hover:text-red-500">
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
            <p className="font-bold text-[#1d2327] mb-2">Supprimer cet item ?</p>
            <div className="flex gap-3 mt-5">
              <button type="button" onClick={() => setConfirmDelete(null)} className="flex-1 px-4 py-2 border border-gray-200 rounded-lg text-[13px] font-bold">Annuler</button>
              <button type="button" onClick={() => deleteItem(confirmDelete)} className="flex-1 px-4 py-2 bg-red-500 text-white rounded-lg text-[13px] font-bold">Supprimer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
