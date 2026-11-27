"use client";

import { useState } from "react";
import { Plus, Pencil, Trash2, ToggleLeft, ToggleRight, X, Save, Loader2 } from "lucide-react";

const UID_STR = "api::contact-service.contact-service";

const ICONS = ["Newspaper","Megaphone","CreditCard","Users","Globe","Headphones","Briefcase","MessageSquare","FileText","Phone"] as const;

interface Service {
  documentId: string;
  name: string;
  description: string;
  email: string;
  phone?: string;
  hours?: string;
  icon?: string;
  color?: string;
  sortOrder: number;
  isActive: boolean;
}

const EMPTY: Omit<Service, "documentId"> = {
  name: "", description: "", email: "", phone: "", hours: "",
  icon: "Phone", color: "#0A8A43", sortOrder: 0, isActive: true,
};

export default function ServicesClient({ items: initial }: { items: Service[] }) {
  const [items, setItems] = useState<Service[]>(initial);
  const [form, setForm] = useState<typeof EMPTY | (Service & {})>(EMPTY);
  const [editId, setEditId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  function openNew() { setForm(EMPTY); setEditId(null); setShowForm(true); }
  function openEdit(s: Service) { setForm({ ...s }); setEditId(s.documentId); setShowForm(true); }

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
    const saved = data?.data ?? data;
    if (editId) {
      setItems((prev) => prev.map((s) => s.documentId === editId ? { ...s, ...saved } : s));
    } else {
      setItems((prev) => [...prev, saved]);
    }
    setSaving(false);
    setShowForm(false);
  }

  async function toggleActive(s: Service) {
    await fetch(`/api/strapi/collection-types/${UID_STR}/${s.documentId}`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !s.isActive }),
    });
    setItems((prev) => prev.map((x) => x.documentId === s.documentId ? { ...x, isActive: !x.isActive } : x));
  }

  async function deleteService(documentId: string) {
    await fetch(`/api/strapi/collection-types/${UID_STR}/${documentId}`, { method: "DELETE" });
    setItems((prev) => prev.filter((s) => s.documentId !== documentId));
    setConfirmDelete(null);
  }

  const field = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const wpInput = "w-full text-[13px] px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-gray-400";

  return (
    <div className="max-w-3xl space-y-4">
      <button type="button" onClick={openNew}
        className="flex items-center gap-2 bg-[#1d2327] hover:bg-black text-white text-[13px] font-medium px-4 py-2 rounded-lg transition-colors">
        <Plus size={15} /> Nouveau service
      </button>

      <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
        {items.length === 0 ? (
          <p className="text-center py-10 text-gray-400 text-sm">Aucun service</p>
        ) : (
          <table className="w-full text-[13px]">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Service</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Email</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Téléphone</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Statut</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {items.map((s) => (
                <tr key={s.documentId} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      {s.color && <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: s.color }} />}
                      <div>
                        <p className="font-semibold text-[#1d2327]">{s.name}</p>
                        <p className="text-gray-400 text-[11px]">{s.hours}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{s.email}</td>
                  <td className="px-4 py-3 text-gray-400">{s.phone ?? "—"}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-bold ${s.isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                      {s.isActive ? "Actif" : "Inactif"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1 justify-end">
                      <button type="button" onClick={() => openEdit(s)} className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-[#1d2327]">
                        <Pencil size={13} />
                      </button>
                      <button type="button" onClick={() => toggleActive(s)} className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-[#0A8A43]">
                        {s.isActive ? <ToggleRight size={15} className="text-[#0A8A43]" /> : <ToggleLeft size={15} />}
                      </button>
                      <button type="button" onClick={() => setConfirmDelete(s.documentId)} className="p-1.5 hover:bg-red-50 rounded-lg text-gray-400 hover:text-red-500">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Formulaire */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <p className="font-bold text-[#1d2327]">{editId ? "Modifier le service" : "Nouveau service"}</p>
              <button type="button" onClick={() => setShowForm(false)} className="p-2 hover:bg-gray-100 rounded-lg"><X size={16} /></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="text-[12px] font-bold text-gray-500 block mb-1">Nom *</label>
                <input value={(form as any).name} onChange={field("name")} className={wpInput} placeholder="Rédaction" />
              </div>
              <div>
                <label className="text-[12px] font-bold text-gray-500 block mb-1">Description *</label>
                <textarea value={(form as any).description} onChange={field("description")} rows={2} className={wpInput + " resize-none"} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[12px] font-bold text-gray-500 block mb-1">Email *</label>
                  <input type="email" value={(form as any).email} onChange={field("email")} className={wpInput} />
                </div>
                <div>
                  <label className="text-[12px] font-bold text-gray-500 block mb-1">Téléphone</label>
                  <input value={(form as any).phone} onChange={field("phone")} className={wpInput} />
                </div>
              </div>
              <div>
                <label className="text-[12px] font-bold text-gray-500 block mb-1">Horaires</label>
                <input value={(form as any).hours} onChange={field("hours")} className={wpInput} placeholder="Lun-Ven : 8h00 - 17h00" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[12px] font-bold text-gray-500 block mb-1">Icône</label>
                  <select value={(form as any).icon} onChange={field("icon")} className={wpInput}>
                    {ICONS.map((i) => <option key={i} value={i}>{i}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[12px] font-bold text-gray-500 block mb-1">Couleur</label>
                  <div className="flex items-center gap-2">
                    <input type="color" value={(form as any).color} onChange={field("color")} className="w-10 h-9 rounded border border-gray-200 cursor-pointer" />
                    <input value={(form as any).color} onChange={field("color")} className={wpInput} placeholder="#0A8A43" />
                  </div>
                </div>
              </div>
              <div>
                <label className="text-[12px] font-bold text-gray-500 block mb-1">Ordre d'affichage</label>
                <input type="number" value={(form as any).sortOrder} onChange={field("sortOrder")} className={wpInput + " w-24"} />
              </div>
            </div>
            <div className="px-5 pb-5">
              <button type="button" onClick={save} disabled={saving || !(form as any).name || !(form as any).email}
                className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#1d2327] hover:bg-black text-white text-[13px] font-bold rounded-xl transition-colors disabled:opacity-50">
                {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                {saving ? "Enregistrement…" : "Enregistrer"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation suppression */}
      {confirmDelete && (
        <div className="fixed inset-0 z-60 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-sm w-full">
            <p className="font-bold text-[#1d2327] mb-2">Supprimer ce service ?</p>
            <p className="text-[13px] text-gray-500 mb-5">Cette action est irréversible.</p>
            <div className="flex gap-3">
              <button type="button" onClick={() => setConfirmDelete(null)} className="flex-1 px-4 py-2 border border-gray-200 rounded-lg text-[13px] font-bold">Annuler</button>
              <button type="button" onClick={() => deleteService(confirmDelete)} className="flex-1 px-4 py-2 bg-red-500 text-white rounded-lg text-[13px] font-bold">Supprimer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
