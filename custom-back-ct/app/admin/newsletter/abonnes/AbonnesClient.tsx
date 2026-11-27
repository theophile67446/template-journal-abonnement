"use client";

import { useState } from "react";
import { Trash2, Download, CheckCircle, XCircle, Search } from "lucide-react";

const UID_STR = "api::newsletter-subscriber.newsletter-subscriber";

interface Sub {
  documentId: string;
  email: string;
  topics?: string[] | null;
  isActive: boolean;
  isConfirmed: boolean;
  confirmedAt?: string;
  source?: string;
  createdAt?: string;
}

function formatDate(s?: string) {
  if (!s) return "—";
  return new Date(s).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
}

export default function AbonnesClient({ items: initial, topics }: { items: Sub[]; topics: { topicId: string; label: string; color?: string }[] }) {
  const [items, setItems] = useState<Sub[]>(initial);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterTopic, setFilterTopic] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  const filtered = items.filter((s) => {
    if (search && !s.email.toLowerCase().includes(search.toLowerCase())) return false;
    if (filterStatus === "active"    && !(s.isActive && s.isConfirmed))  return false;
    if (filterStatus === "pending"   && s.isConfirmed)                   return false;
    if (filterStatus === "inactive"  && s.isActive)                      return false;
    if (filterTopic && !(s.topics ?? []).includes(filterTopic))          return false;
    return true;
  });

  function toggleSelect(id: string) {
    setSelected((prev) => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }
  function toggleAll() {
    if (selected.size === filtered.length) setSelected(new Set());
    else setSelected(new Set(filtered.map((s) => s.documentId)));
  }

  async function confirmSub(documentId: string) {
    await fetch(`/api/strapi/collection-types/${UID_STR}/${documentId}`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isConfirmed: true, isActive: true, confirmedAt: new Date().toISOString() }),
    });
    setItems((prev) => prev.map((s) => s.documentId === documentId ? { ...s, isConfirmed: true, isActive: true } : s));
  }

  async function activateSub(documentId: string) {
    await fetch(`/api/strapi/collection-types/${UID_STR}/${documentId}`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: true, isConfirmed: true }),
    });
    setItems((prev) => prev.map((s) => s.documentId === documentId ? { ...s, isActive: true, isConfirmed: true } : s));
  }

  async function deactivateSub(documentId: string) {
    await fetch(`/api/strapi/collection-types/${UID_STR}/${documentId}`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: false }),
    });
    setItems((prev) => prev.map((s) => s.documentId === documentId ? { ...s, isActive: false } : s));
  }

  async function deleteSub(documentId: string) {
    await fetch(`/api/strapi/collection-types/${UID_STR}/${documentId}`, { method: "DELETE" });
    setItems((prev) => prev.filter((s) => s.documentId !== documentId));
    setSelected((prev) => { const n = new Set(prev); n.delete(documentId); return n; });
  }

  async function bulkActivate() {
    await Promise.all([...selected].map((id) => activateSub(id)));
    setSelected(new Set());
  }

  async function bulkDeactivate() {
    await Promise.all([...selected].map((id) => deactivateSub(id)));
    setSelected(new Set());
  }

  async function bulkDelete() {
    await Promise.all([...selected].map((id) => deleteSub(id)));
    setSelected(new Set());
    setConfirmBulkDelete(false);
  }

  function exportCsv() {
    const rows = [["Email", "Thématiques", "Confirmé", "Actif", "Source", "Date inscription"]]
      .concat(filtered.map((s) => [
        s.email,
        (s.topics ?? []).join(";"),
        s.isConfirmed ? "Oui" : "Non",
        s.isActive ? "Oui" : "Non",
        s.source ?? "",
        formatDate(s.createdAt),
      ]));
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "abonnes-newsletter.csv"; a.click();
  }

  return (
    <div className="max-w-5xl space-y-4">
      {/* Filtres */}
      <div className="bg-white border border-gray-100 rounded-xl p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher par email…"
            className="w-full pl-8 pr-3 py-2 text-[13px] border border-gray-200 rounded-lg focus:outline-none focus:border-gray-400" />
        </div>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}
          className="text-[13px] border border-gray-200 rounded-lg px-3 py-2 focus:outline-none">
          <option value="">Tous statuts</option>
          <option value="active">Actifs confirmés</option>
          <option value="pending">En attente</option>
          <option value="inactive">Inactifs</option>
        </select>
        <select value={filterTopic} onChange={(e) => setFilterTopic(e.target.value)}
          className="text-[13px] border border-gray-200 rounded-lg px-3 py-2 focus:outline-none">
          <option value="">Toutes thématiques</option>
          {topics.map((t) => <option key={t.topicId} value={t.topicId}>{t.label}</option>)}
        </select>
        <button type="button" onClick={exportCsv}
          className="flex items-center gap-1.5 px-3 py-2 border border-gray-200 rounded-lg text-[13px] font-medium hover:bg-gray-50 transition-colors">
          <Download size={13} /> Exporter CSV
        </button>
      </div>

      {/* Actions en masse */}
      {selected.size > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-center gap-3">
          <span className="text-[13px] font-bold text-amber-700">{selected.size} sélectionné(s)</span>
          <button type="button" onClick={bulkActivate}
            className="px-3 py-1.5 bg-green-100 border border-green-300 text-green-700 rounded-lg text-[12px] font-bold hover:bg-green-200">
            Activer
          </button>
          <button type="button" onClick={bulkDeactivate}
            className="px-3 py-1.5 bg-amber-100 border border-amber-300 text-amber-700 rounded-lg text-[12px] font-bold hover:bg-amber-200">
            Désactiver
          </button>
          <button type="button" onClick={() => setConfirmBulkDelete(true)}
            className="px-3 py-1.5 bg-red-100 border border-red-300 text-red-700 rounded-lg text-[12px] font-bold hover:bg-red-200">
            Supprimer
          </button>
          <button type="button" onClick={() => setSelected(new Set())} className="ml-auto text-[12px] text-gray-400 hover:text-gray-600">Annuler</button>
        </div>
      )}

      {/* Tableau */}
      <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
        <table className="w-full text-[13px]">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="px-4 py-3 w-10">
                <input type="checkbox" checked={selected.size === filtered.length && filtered.length > 0}
                  onChange={toggleAll} className="rounded" />
              </th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Email</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Thématiques</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Statut</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Inscription</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {filtered.length === 0 && (
              <tr><td colSpan={6} className="text-center py-10 text-gray-400">Aucun abonné</td></tr>
            )}
            {filtered.map((s) => (
              <tr key={s.documentId} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <input type="checkbox" checked={selected.has(s.documentId)} onChange={() => toggleSelect(s.documentId)} className="rounded" />
                </td>
                <td className="px-4 py-3 font-medium text-[#1d2327]">{s.email}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {(s.topics ?? []).slice(0, 3).map((t) => (
                      <span key={t} className="px-1.5 py-0.5 bg-gray-100 text-gray-500 rounded text-[10px] font-bold uppercase">{t}</span>
                    ))}
                    {(s.topics ?? []).length > 3 && <span className="text-[10px] text-gray-400">+{(s.topics ?? []).length - 3}</span>}
                  </div>
                </td>
                <td className="px-4 py-3">
                  {s.isActive && s.isConfirmed ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-green-100 text-green-700 rounded-full text-[11px] font-bold">
                      <CheckCircle size={10} /> Actif
                    </span>
                  ) : !s.isConfirmed ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full text-[11px] font-bold">
                      En attente
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-gray-100 text-gray-500 rounded-full text-[11px] font-bold">
                      <XCircle size={10} /> Inactif
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-gray-400">{formatDate(s.createdAt)}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-1 justify-end">
                    {!s.isConfirmed && (
                      <button type="button" onClick={() => confirmSub(s.documentId)} title="Confirmer manuellement"
                        className="px-2 py-1 hover:bg-green-50 rounded-lg text-gray-400 hover:text-green-600 text-[11px] font-bold">
                        Confirmer
                      </button>
                    )}
                    {s.isActive ? (
                      <button type="button" onClick={() => deactivateSub(s.documentId)} title="Désactiver"
                        className="px-2 py-1 hover:bg-amber-50 rounded-lg text-gray-400 hover:text-amber-600 text-[11px] font-bold">
                        Désactiver
                      </button>
                    ) : (
                      <button type="button" onClick={() => activateSub(s.documentId)} title="Activer"
                        className="px-2 py-1 hover:bg-green-50 rounded-lg text-gray-400 hover:text-green-600 text-[11px] font-bold">
                        Activer
                      </button>
                    )}
                    <button type="button" onClick={() => deleteSub(s.documentId)}
                      className="p-1.5 hover:bg-red-50 rounded-lg text-gray-400 hover:text-red-500">
                      <Trash2 size={13} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {confirmBulkDelete && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-sm w-full">
            <p className="font-bold text-[#1d2327] mb-2">Supprimer {selected.size} abonné(s) ?</p>
            <p className="text-[13px] text-gray-500 mb-5">Action irréversible — conformité RGPD.</p>
            <div className="flex gap-3">
              <button type="button" onClick={() => setConfirmBulkDelete(false)} className="flex-1 px-4 py-2 border border-gray-200 rounded-lg text-[13px] font-bold">Annuler</button>
              <button type="button" onClick={bulkDelete} className="flex-1 px-4 py-2 bg-red-500 text-white rounded-lg text-[13px] font-bold">Supprimer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
