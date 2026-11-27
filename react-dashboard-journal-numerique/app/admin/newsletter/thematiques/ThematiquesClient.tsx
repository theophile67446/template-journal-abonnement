"use client";

import { useState } from "react";
import { Plus, Pencil, Trash2, ToggleLeft, ToggleRight, ChevronUp, ChevronDown, X, Save, Loader2 } from "lucide-react";

const UID_STR = "api::newsletter-topic.newsletter-topic";

interface Topic {
  documentId: string;
  topicId: string;
  label: string;
  description?: string;
  color?: string;
  sortOrder: number;
  isActive: boolean;
}

const EMPTY: Omit<Topic, "documentId"> = {
  topicId: "", label: "", description: "", color: "#1D2939", sortOrder: 0, isActive: true,
};

export default function ThematiquesClient({ items: initial }: { items: Topic[] }) {
  const [items, setItems] = useState<Topic[]>(initial);
  const [form, setForm] = useState<typeof EMPTY | Topic>(EMPTY);
  const [editId, setEditId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  function openNew()       { setForm(EMPTY); setEditId(null); setShowForm(true); }
  function openEdit(t: Topic) { setForm({ ...t }); setEditId(t.documentId); setShowForm(true); }

  async function save() {
    setSaving(true);
    const body = { ...form };
    let res: Response;
    if (editId) {
      res = await fetch(`/api/strapi/collection-types/${UID_STR}/${editId}`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
    } else {
      res = await fetch(`/api/strapi/collection-types/${UID_STR}`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
    }
    const data = await res.json();
    const saved: Topic = data?.data ?? data;
    if (editId) setItems((prev) => prev.map((t) => t.documentId === editId ? { ...t, ...saved } : t));
    else        setItems((prev) => [...prev, saved]);
    setSaving(false); setShowForm(false);
  }

  async function toggleActive(t: Topic) {
    await fetch(`/api/strapi/collection-types/${UID_STR}/${t.documentId}`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !t.isActive }),
    });
    setItems((prev) => prev.map((x) => x.documentId === t.documentId ? { ...x, isActive: !x.isActive } : x));
  }

  async function moveOrder(t: Topic, dir: -1 | 1) {
    const newOrder = t.sortOrder + dir;
    await fetch(`/api/strapi/collection-types/${UID_STR}/${t.documentId}`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sortOrder: newOrder }),
    });
    setItems((prev) => prev.map((x) => x.documentId === t.documentId ? { ...x, sortOrder: newOrder } : x)
      .sort((a, b) => a.sortOrder - b.sortOrder));
  }

  async function deleteTopic(documentId: string) {
    await fetch(`/api/strapi/collection-types/${UID_STR}/${documentId}`, { method: "DELETE" });
    setItems((prev) => prev.filter((t) => t.documentId !== documentId));
    setConfirmDelete(null);
  }

  const field = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const wpInput = "w-full text-[13px] px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-gray-400";

  return (
    <div className="max-w-2xl space-y-4">
      <button type="button" onClick={openNew}
        className="flex items-center gap-2 bg-[#1d2327] hover:bg-black text-white text-[13px] font-medium px-4 py-2 rounded-lg transition-colors">
        <Plus size={15} /> Nouvelle thématique
      </button>

      <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
        {items.length === 0 ? (
          <p className="text-center py-10 text-gray-400 text-sm">Aucune thématique</p>
        ) : (
          <table className="w-full text-[13px]">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="px-4 py-3 w-8" />
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Thématique</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">ID</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Statut</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {items.sort((a, b) => a.sortOrder - b.sortOrder).map((t) => (
                <tr key={t.documentId} className={`hover:bg-gray-50 ${!t.isActive ? "opacity-50" : ""}`}>
                  <td className="px-4 py-3">
                    <span className="w-4 h-4 rounded-full block" style={{ background: t.color ?? "#888" }} />
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#1d2327]">{t.label}</p>
                    {t.description && <p className="text-[11px] text-gray-400">{t.description}</p>}
                  </td>
                  <td className="px-4 py-3 text-gray-400 font-mono text-[11px]">{t.topicId}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-bold ${t.isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                      {t.isActive ? "Actif" : "Inactif"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1 justify-end">
                      <button type="button" onClick={() => moveOrder(t, -1)} className="p-1 hover:bg-gray-100 rounded text-gray-400"><ChevronUp size={13} /></button>
                      <button type="button" onClick={() => moveOrder(t,  1)} className="p-1 hover:bg-gray-100 rounded text-gray-400"><ChevronDown size={13} /></button>
                      <button type="button" onClick={() => openEdit(t)} className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-[#1d2327]"><Pencil size={13} /></button>
                      <button type="button" onClick={() => toggleActive(t)} className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400">
                        {t.isActive ? <ToggleRight size={15} className="text-[#0A8A43]" /> : <ToggleLeft size={15} />}
                      </button>
                      <button type="button" onClick={() => setConfirmDelete(t.documentId)} className="p-1.5 hover:bg-red-50 rounded-lg text-gray-400 hover:text-red-500"><Trash2 size={13} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <p className="font-bold text-[#1d2327]">{editId ? "Modifier" : "Nouvelle thématique"}</p>
              <button type="button" onClick={() => setShowForm(false)} className="p-2 hover:bg-gray-100 rounded-lg"><X size={16} /></button>
            </div>
            <div className="p-5 space-y-3">
              <div>
                <label className="text-[12px] font-bold text-gray-500 block mb-1">ID technique * (snake_case)</label>
                <input value={(form as any).topicId} onChange={field("topicId")} className={wpInput} placeholder="politique" disabled={!!editId} />
              </div>
              <div>
                <label className="text-[12px] font-bold text-gray-500 block mb-1">Libellé *</label>
                <input value={(form as any).label} onChange={field("label")} className={wpInput} placeholder="Politique" />
              </div>
              <div>
                <label className="text-[12px] font-bold text-gray-500 block mb-1">Description</label>
                <input value={(form as any).description} onChange={field("description")} className={wpInput} placeholder="Gouvernement, institutions..." />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[12px] font-bold text-gray-500 block mb-1">Couleur</label>
                  <div className="flex gap-2 items-center">
                    <input type="color" value={(form as any).color} onChange={field("color")} className="w-10 h-9 rounded border border-gray-200 cursor-pointer" />
                    <input value={(form as any).color} onChange={field("color")} className={wpInput} />
                  </div>
                </div>
                <div>
                  <label className="text-[12px] font-bold text-gray-500 block mb-1">Ordre</label>
                  <input type="number" value={(form as any).sortOrder} onChange={field("sortOrder")} className={wpInput} />
                </div>
              </div>
            </div>
            <div className="px-5 pb-5">
              <button type="button" onClick={save} disabled={saving || !(form as any).topicId || !(form as any).label}
                className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#1d2327] hover:bg-black text-white text-[13px] font-bold rounded-xl transition-colors disabled:opacity-50">
                {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                Enregistrer
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-60 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-sm w-full">
            <p className="font-bold text-[#1d2327] mb-2">Supprimer cette thématique ?</p>
            <div className="flex gap-3 mt-5">
              <button type="button" onClick={() => setConfirmDelete(null)} className="flex-1 px-4 py-2 border border-gray-200 rounded-lg text-[13px] font-bold">Annuler</button>
              <button type="button" onClick={() => deleteTopic(confirmDelete)} className="flex-1 px-4 py-2 bg-red-500 text-white rounded-lg text-[13px] font-bold">Supprimer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
