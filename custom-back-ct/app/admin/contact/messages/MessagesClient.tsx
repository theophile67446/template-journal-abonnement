"use client";

import { useState } from "react";
import { Mail, Trash2, Eye, Archive, MessageSquare, X } from "lucide-react";

const UID = "api::contact-message.contact-message";

const SUBJECT_LABELS: Record<string, string> = {
  information: "Information générale",
  abonnement:  "Abonnement",
  publicite:   "Publicité",
  technique:   "Support technique",
  redaction:   "Rédaction",
  autre:       "Autre",
};

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  new:      { label: "Nouveau",  className: "bg-red-100 text-red-700" },
  read:     { label: "Lu",       className: "bg-gray-100 text-gray-600" },
  replied:  { label: "Répondu", className: "bg-green-100 text-green-700" },
  archived: { label: "Archivé", className: "bg-amber-50 text-amber-700" },
};

interface Message {
  documentId: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  status: string;
  adminNote?: string;
  createdAt?: string;
  repliedAt?: string;
}

function formatDate(s?: string) {
  if (!s) return "—";
  return new Date(s).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export default function MessagesClient({ items: initial }: { items: Message[] }) {
  const [items, setItems] = useState<Message[]>(initial);
  const [filterStatus, setFilterStatus] = useState("");
  const [filterSubject, setFilterSubject] = useState("");
  const [selected, setSelected] = useState<Message | null>(null);
  const [adminNote, setAdminNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const filtered = items.filter((m) => {
    if (filterStatus  && m.status  !== filterStatus)  return false;
    if (filterSubject && m.subject !== filterSubject) return false;
    return true;
  });

  async function updateStatus(documentId: string, status: string) {
    await fetch(`/api/strapi/collection-types/${UID}/${documentId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setItems((prev) => prev.map((m) => m.documentId === documentId ? { ...m, status } : m));
    if (selected?.documentId === documentId) setSelected((s) => s ? { ...s, status } : s);
  }

  async function saveNote(documentId: string) {
    setSaving(true);
    await fetch(`/api/strapi/collection-types/${UID}/${documentId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ adminNote }),
    });
    setItems((prev) => prev.map((m) => m.documentId === documentId ? { ...m, adminNote } : m));
    setSaving(false);
  }

  async function deleteMessage(documentId: string) {
    await fetch(`/api/strapi/collection-types/${UID}/${documentId}`, { method: "DELETE" });
    setItems((prev) => prev.filter((m) => m.documentId !== documentId));
    setConfirmDelete(null);
    if (selected?.documentId === documentId) setSelected(null);
  }

  function openMessage(msg: Message) {
    setSelected(msg);
    setAdminNote(msg.adminNote ?? "");
    if (msg.status === "new") updateStatus(msg.documentId, "read");
  }

  return (
    <div className="max-w-5xl space-y-4">
      {/* Filtres */}
      <div className="flex flex-wrap gap-3 bg-white border border-gray-100 rounded-xl p-4">
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="text-[13px] border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:border-gray-400"
        >
          <option value="">Tous les statuts</option>
          {Object.entries(STATUS_CONFIG).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </select>
        <select
          value={filterSubject}
          onChange={(e) => setFilterSubject(e.target.value)}
          className="text-[13px] border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:border-gray-400"
        >
          <option value="">Tous les sujets</option>
          {Object.entries(SUBJECT_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
        <span className="text-[12px] text-gray-400 self-center ml-auto">{filtered.length} message(s)</span>
      </div>

      {/* Liste */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <MessageSquare size={32} className="mx-auto mb-3 opacity-30" />
          <p className="text-sm">Aucun message</p>
        </div>
      ) : (
        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
          <table className="w-full text-[13px]">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Expéditeur</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Sujet</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Date</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Statut</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map((msg) => {
                const sc = STATUS_CONFIG[msg.status] ?? STATUS_CONFIG.read;
                return (
                  <tr key={msg.documentId} className={`hover:bg-gray-50 transition-colors ${msg.status === "new" ? "font-semibold" : ""}`}>
                    <td className="px-4 py-3">
                      <p className="text-[#1d2327]">{msg.name}</p>
                      <p className="text-gray-400 font-normal">{msg.email}</p>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{SUBJECT_LABELS[msg.subject] ?? msg.subject}</td>
                    <td className="px-4 py-3 text-gray-400 font-normal whitespace-nowrap">{formatDate(msg.createdAt)}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-bold ${sc.className}`}>{sc.label}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 justify-end">
                        <button
                          type="button"
                          onClick={() => openMessage(msg)}
                          className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-500 hover:text-[#1d2327] transition-colors"
                          title="Voir"
                        >
                          <Eye size={14} />
                        </button>
                        <a
                          href={`mailto:${msg.email}?subject=Re: ${SUBJECT_LABELS[msg.subject] ?? msg.subject}`}
                          onClick={() => updateStatus(msg.documentId, "replied")}
                          className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-500 hover:text-[#0A8A43] transition-colors"
                          title="Répondre"
                        >
                          <Mail size={14} />
                        </a>
                        <button
                          type="button"
                          onClick={() => updateStatus(msg.documentId, "archived")}
                          className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-500 hover:text-amber-600 transition-colors"
                          title="Archiver"
                        >
                          <Archive size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(msg.documentId)}
                          className="p-1.5 hover:bg-red-50 rounded-lg text-gray-400 hover:text-red-500 transition-colors"
                          title="Supprimer"
                        >
                          <Trash2 size={14} />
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

      {/* Modale détail */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <div>
                <p className="font-bold text-[#1d2327]">{selected.name}</p>
                <p className="text-[12px] text-gray-400">{selected.email}{selected.phone ? ` · ${selected.phone}` : ""}</p>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="p-2 hover:bg-gray-100 rounded-lg">
                <X size={16} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-gray-400 uppercase">Sujet :</span>
                <span className="text-[13px]">{SUBJECT_LABELS[selected.subject] ?? selected.subject}</span>
                <span className={`ml-auto inline-block px-2 py-0.5 rounded-full text-[11px] font-bold ${(STATUS_CONFIG[selected.status] ?? STATUS_CONFIG.read).className}`}>
                  {(STATUS_CONFIG[selected.status] ?? STATUS_CONFIG.read).label}
                </span>
              </div>

              <div className="bg-gray-50 rounded-xl p-4 text-[13px] text-gray-700 leading-relaxed whitespace-pre-wrap">
                {selected.message}
              </div>

              <div className="flex gap-2">
                {Object.entries(STATUS_CONFIG).map(([k, v]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => updateStatus(selected.documentId, k)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${selected.status === k ? v.className + " ring-2 ring-offset-1 ring-current" : "bg-gray-100 text-gray-500 hover:bg-gray-200"}`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>

              <div>
                <label className="text-[11px] font-bold text-gray-400 uppercase block mb-1">Note interne</label>
                <textarea
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  rows={3}
                  className="w-full text-[13px] border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:border-gray-400 resize-none"
                  placeholder="Ajouter une note interne..."
                />
                <button
                  type="button"
                  onClick={() => saveNote(selected.documentId)}
                  disabled={saving}
                  className="mt-2 px-4 py-2 bg-[#1d2327] text-white text-[12px] font-bold rounded-lg hover:bg-black transition-colors disabled:opacity-50"
                >
                  {saving ? "Enregistrement…" : "Enregistrer la note"}
                </button>
              </div>

              <div className="pt-2 border-t border-gray-100 flex justify-between">
                <a
                  href={`mailto:${selected.email}?subject=Re: ${SUBJECT_LABELS[selected.subject] ?? selected.subject}`}
                  onClick={() => updateStatus(selected.documentId, "replied")}
                  className="flex items-center gap-2 px-4 py-2 bg-[#0A8A43] text-white text-[12px] font-bold rounded-lg hover:bg-[#066833] transition-colors"
                >
                  <Mail size={13} /> Répondre par email
                </a>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(selected.documentId)}
                  className="flex items-center gap-2 px-4 py-2 border border-red-200 text-red-500 text-[12px] font-bold rounded-lg hover:bg-red-50 transition-colors"
                >
                  <Trash2 size={13} /> Supprimer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation suppression */}
      {confirmDelete && (
        <div className="fixed inset-0 z-60 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-sm w-full">
            <p className="font-bold text-[#1d2327] mb-2">Supprimer ce message ?</p>
            <p className="text-[13px] text-gray-500 mb-5">Cette action est irréversible.</p>
            <div className="flex gap-3">
              <button type="button" onClick={() => setConfirmDelete(null)} className="flex-1 px-4 py-2 border border-gray-200 rounded-lg text-[13px] font-bold hover:bg-gray-50">
                Annuler
              </button>
              <button type="button" onClick={() => deleteMessage(confirmDelete)} className="flex-1 px-4 py-2 bg-red-500 text-white rounded-lg text-[13px] font-bold hover:bg-red-600">
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
