"use client";

import { useState } from "react";
import { Plus, Pencil, Trash2, ToggleLeft, ToggleRight, X, Save, Loader2 } from "lucide-react";

const UID_STR = "api::faq.faq";

const CATEGORIES: Record<string, string> = {
  general:    "Général",
  abonnement: "Abonnement",
  numerique:  "Numérique",
  publicite:  "Publicité",
  technique:  "Technique",
};

interface Faq {
  documentId: string;
  question: string;
  answer: string;
  category: string;
  sortOrder: number;
  isActive: boolean;
}

const EMPTY: Omit<Faq, "documentId"> = {
  question: "", answer: "", category: "general", sortOrder: 0, isActive: true,
};

export default function FaqClient({ items: initial }: { items: Faq[] }) {
  const [items, setItems] = useState<Faq[]>(initial);
  const [form, setForm] = useState<typeof EMPTY | Faq>(EMPTY);
  const [editId, setEditId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const grouped = Object.keys(CATEGORIES).reduce<Record<string, Faq[]>>((acc, cat) => {
    acc[cat] = items.filter((f) => f.category === cat);
    return acc;
  }, {});

  function openNew() { setForm(EMPTY); setEditId(null); setShowForm(true); }
  function openEdit(f: Faq) { setForm({ ...f }); setEditId(f.documentId); setShowForm(true); }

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
    const saved: Faq = data?.data ?? data;
    if (editId) {
      setItems((prev) => prev.map((f) => f.documentId === editId ? { ...f, ...saved } : f));
    } else {
      setItems((prev) => [...prev, saved]);
    }
    setSaving(false);
    setShowForm(false);
  }

  async function toggleActive(f: Faq) {
    await fetch(`/api/strapi/collection-types/${UID_STR}/${f.documentId}`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !f.isActive }),
    });
    setItems((prev) => prev.map((x) => x.documentId === f.documentId ? { ...x, isActive: !x.isActive } : x));
  }

  async function deleteFaq(documentId: string) {
    await fetch(`/api/strapi/collection-types/${UID_STR}/${documentId}`, { method: "DELETE" });
    setItems((prev) => prev.filter((f) => f.documentId !== documentId));
    setConfirmDelete(null);
  }

  const field = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const wpInput = "w-full text-[13px] px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-gray-400";

  return (
    <div className="max-w-3xl space-y-6">
      <button type="button" onClick={openNew}
        className="flex items-center gap-2 bg-[#1d2327] hover:bg-black text-white text-[13px] font-medium px-4 py-2 rounded-lg transition-colors">
        <Plus size={15} /> Nouvelle question
      </button>

      {Object.entries(CATEGORIES).map(([cat, catLabel]) => {
        const faqs = grouped[cat] ?? [];
        if (faqs.length === 0) return null;
        return (
          <div key={cat} className="bg-white border border-gray-100 rounded-xl overflow-hidden">
            <div className="px-4 py-3 bg-gray-50 border-b border-gray-100">
              <p className="text-[11px] font-black text-gray-400 uppercase tracking-wider">{catLabel}</p>
            </div>
            <div className="divide-y divide-gray-50">
              {faqs.map((f) => (
                <div key={f.documentId} className={`px-4 py-3 flex items-start gap-3 ${!f.isActive ? "opacity-50" : ""}`}>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-[13px] text-[#1d2327] truncate">{f.question}</p>
                    <p className="text-[12px] text-gray-400 mt-0.5 line-clamp-2">{f.answer}</p>
                  </div>
                  <div className="flex gap-1 flex-shrink-0 mt-0.5">
                    <button type="button" onClick={() => openEdit(f)} className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-[#1d2327]">
                      <Pencil size={13} />
                    </button>
                    <button type="button" onClick={() => toggleActive(f)} className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400">
                      {f.isActive ? <ToggleRight size={15} className="text-[#0A8A43]" /> : <ToggleLeft size={15} />}
                    </button>
                    <button type="button" onClick={() => setConfirmDelete(f.documentId)} className="p-1.5 hover:bg-red-50 rounded-lg text-gray-400 hover:text-red-500">
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}

      {items.length === 0 && (
        <div className="text-center py-16 text-gray-400">
          <p className="text-sm">Aucune question. Créez la première.</p>
        </div>
      )}

      {/* Formulaire */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <p className="font-bold text-[#1d2327]">{editId ? "Modifier la question" : "Nouvelle question"}</p>
              <button type="button" onClick={() => setShowForm(false)} className="p-2 hover:bg-gray-100 rounded-lg"><X size={16} /></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="text-[12px] font-bold text-gray-500 block mb-1">Question *</label>
                <input value={(form as any).question} onChange={field("question")} className={wpInput} placeholder="Comment s'abonner ?" />
              </div>
              <div>
                <label className="text-[12px] font-bold text-gray-500 block mb-1">Réponse *</label>
                <textarea value={(form as any).answer} onChange={field("answer")} rows={5} className={wpInput + " resize-none"} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[12px] font-bold text-gray-500 block mb-1">Catégorie</label>
                  <select value={(form as any).category} onChange={field("category")} className={wpInput}>
                    {Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[12px] font-bold text-gray-500 block mb-1">Ordre</label>
                  <input type="number" value={(form as any).sortOrder} onChange={field("sortOrder")} className={wpInput} />
                </div>
              </div>
            </div>
            <div className="px-5 pb-5">
              <button type="button" onClick={save} disabled={saving || !(form as any).question || !(form as any).answer}
                className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#1d2327] hover:bg-black text-white text-[13px] font-bold rounded-xl transition-colors disabled:opacity-50">
                {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                {saving ? "Enregistrement…" : "Enregistrer"}
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-60 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-sm w-full">
            <p className="font-bold text-[#1d2327] mb-2">Supprimer cette question ?</p>
            <p className="text-[13px] text-gray-500 mb-5">Cette action est irréversible.</p>
            <div className="flex gap-3">
              <button type="button" onClick={() => setConfirmDelete(null)} className="flex-1 px-4 py-2 border border-gray-200 rounded-lg text-[13px] font-bold">Annuler</button>
              <button type="button" onClick={() => deleteFaq(confirmDelete)} className="flex-1 px-4 py-2 bg-red-500 text-white rounded-lg text-[13px] font-bold">Supprimer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
