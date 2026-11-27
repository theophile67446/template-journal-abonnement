"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Save, Loader2 } from "lucide-react";

const UID = "api::legal-notice-type.legal-notice-type";

interface NoticeType {
  documentId: string;
  code?: string;
  label?: string;
  description?: string;
  priceFcf?: number;
  order?: number;
}

export default function TypesClient({ items }: { items: NoticeType[] }) {
  const router = useRouter();
  const [, start] = useTransition();
  const [saving, setSaving] = useState(false);
  const [code, setCode] = useState("");
  const [label, setLabel] = useState("");
  const [price, setPrice] = useState("");
  const [desc, setDesc] = useState("");
  const [error, setError] = useState("");

  async function create() {
    if (!code || !label || !price) { setError("Code, libellé et prix sont obligatoires"); return; }
    setError(""); setSaving(true);
    await fetch(`/api/strapi/collection-types/${UID}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, label, description: desc || undefined, priceFcf: Number(price), order: items.length }),
    });
    setCode(""); setLabel(""); setPrice(""); setDesc("");
    setSaving(false);
    start(() => router.refresh());
  }

  async function del(documentId: string) {
    if (!confirm("Supprimer ce type d'annonce ?")) return;
    await fetch(`/api/strapi/collection-types/${UID}/${documentId}`, { method: "DELETE" });
    start(() => router.refresh());
  }

  const inp = "px-3 py-2.5 border border-gray-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:border-gray-400 bg-white";

  return (
    <div className="max-w-3xl space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">{error}</div>
      )}

      {/* Quick create */}
      <div className="bg-white border border-gray-100 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-[#1d2327] mb-4">Ajouter un type d'annonce</h3>
        <div className="grid grid-cols-4 gap-3 mb-3">
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Code (ex: crea-sarl)" className={inp} />
          <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Libellé (ex: Création SARL)" className={`${inp} col-span-2`} />
          <input type="number" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Prix FCFA" className={inp} />
        </div>
        <div className="flex gap-3">
          <input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Description (optionnel)" className={`${inp} flex-1`} />
          <button
            onClick={create}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#1d2327] hover:bg-black text-white text-sm font-medium rounded-lg disabled:opacity-60 transition-colors"
          >
            {saving ? <Loader2 size={13} className="animate-spin" /> : <Plus size={13} />}
            Ajouter
          </button>
        </div>
      </div>

      {/* List */}
      <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50/50">
              <th className="text-left px-5 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wide">Code</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wide">Libellé</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wide">Description</th>
              <th className="text-right px-4 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wide">Prix FCFA</th>
              <th className="text-right px-5 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wide">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {items.length === 0 && (
              <tr>
                <td colSpan={5} className="text-center py-8 text-gray-500">Aucun type d'annonce configuré</td>
              </tr>
            )}
            {items.map((item) => (
              <tr key={item.documentId} className="hover:bg-gray-50/30">
                <td className="px-5 py-3 font-mono text-xs text-gray-500">{item.code}</td>
                <td className="px-4 py-3 font-medium text-[#1d2327]">{item.label}</td>
                <td className="px-4 py-3 text-gray-500 text-xs">{item.description ?? ""}</td>
                <td className="px-4 py-3 text-right font-medium text-[#1d2327]">
                  {item.priceFcf?.toLocaleString("fr-FR") ?? ""}
                </td>
                <td className="px-5 py-3 text-right">
                  <button
                    onClick={() => del(item.documentId)}
                    className="p-1.5 rounded hover:bg-red-50 text-gray-500 hover:text-red-600 transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
