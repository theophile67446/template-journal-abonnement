"use client";

import { useState } from "react";
import Link from "next/link";
import { Trash2, Eye, Plus, RotateCcw, Loader2, AlertTriangle } from "lucide-react";

const UID_STR = "api::newsletter-campaign.newsletter-campaign";

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  draft:     { label: "Brouillon",  className: "bg-gray-100 text-gray-600" },
  scheduled: { label: "Planifiée", className: "bg-blue-100 text-blue-700" },
  sending:   { label: "En cours",  className: "bg-yellow-100 text-yellow-700" },
  sent:      { label: "Envoyée",   className: "bg-green-100 text-green-700" },
  cancelled: { label: "Annulée",   className: "bg-red-100 text-red-700" },
};

interface Campaign {
  documentId: string;
  title: string;
  subject: string;
  status: string;
  sentAt?: string;
  scheduledAt?: string;
  recipientCount?: number;
  createdAt?: string;
}

function formatDate(s?: string) {
  if (!s) return "—";
  return new Date(s).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
}

export default function CampagnesClient({ items: initial }: { items: Campaign[] }) {
  const [items, setItems] = useState<Campaign[]>(initial);
  const [filterStatus, setFilterStatus] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [confirmRelaunch, setConfirmRelaunch] = useState<Campaign | null>(null);
  const [relaunching, setRelaunching] = useState(false);
  const [relaunchMsg, setRelaunchMsg] = useState<{ id: string; ok: boolean; text: string } | null>(null);

  const filtered = items.filter((c) => !filterStatus || c.status === filterStatus);

  async function deleteCampaign(documentId: string) {
    await fetch(`/api/strapi/collection-types/${UID_STR}/${documentId}`, { method: "DELETE" });
    setItems((prev) => prev.filter((c) => c.documentId !== documentId));
    setConfirmDelete(null);
  }

  async function relaunchCampaign(campaign: Campaign) {
    setConfirmRelaunch(null);
    setRelaunching(true);
    setRelaunchMsg(null);
    const res = await fetch(`/api/newsletter/campaigns/${campaign.documentId}/dispatch`, { method: "POST" });
    const json = await res.json().catch(() => ({}));
    if (res.ok) {
      setItems((prev) => prev.map((c) =>
        c.documentId === campaign.documentId
          ? { ...c, status: "sent", sentAt: new Date().toISOString(), recipientCount: json.sent ?? c.recipientCount }
          : c
      ));
      setRelaunchMsg({ id: campaign.documentId, ok: true, text: `Relancée — ${json.sent ?? 0} email(s) envoyé(s).` });
    } else {
      const err = json?.error?.message ?? json?.message ?? "Erreur lors de la relance.";
      setRelaunchMsg({ id: campaign.documentId, ok: false, text: String(err) });
    }
    setRelaunching(false);
  }

  return (
    <div className="max-w-4xl space-y-4">
      <div className="bg-white border border-gray-100 rounded-xl p-4 flex gap-3 items-center">
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}
          className="text-[13px] border border-gray-200 rounded-lg px-3 py-2 focus:outline-none">
          <option value="">Tous les statuts</option>
          {Object.entries(STATUS_CONFIG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <span className="text-[12px] text-gray-400 ml-auto">{filtered.length} résultat(s)</span>
        <Link href="/admin/newsletter/campagnes/nouveau"
          className="flex items-center gap-1.5 bg-[#1d2327] hover:bg-black text-white text-[13px] font-semibold px-3 py-2 rounded-lg transition-colors">
          <Plus size={14} /> Nouvelle campagne
        </Link>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-sm">Aucune campagne. <Link href="/admin/newsletter/campagnes/nouveau" className="text-[#0A8A43] underline">Créer la première.</Link></p>
        </div>
      ) : (
        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
          <table className="w-full text-[13px]">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Titre</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Objet</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Statut</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Date</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Destinataires</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map((c) => {
                const sc = STATUS_CONFIG[c.status] ?? STATUS_CONFIG.draft;
                return (
                  <tr key={c.documentId} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-semibold text-[#1d2327]">{c.title}</td>
                    <td className="px-4 py-3 text-gray-500 max-w-[200px] truncate">{c.subject}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-bold ${sc.className}`}>{sc.label}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-500">{formatDate(c.sentAt ?? c.scheduledAt)}</td>
                    <td className="px-4 py-3 text-gray-500">{c.recipientCount ?? "—"}</td>
                    <td className="px-4 py-3">
                      {relaunchMsg?.id === c.documentId && (
                        <p className={`text-[11px] mb-1 ${relaunchMsg.ok ? "text-green-600" : "text-red-500"}`}>
                          {relaunchMsg.text}
                        </p>
                      )}
                      <div className="flex gap-1 justify-end">
                        <Link href={`/admin/newsletter/campagnes/${c.documentId}`}
                          className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-[#1d2327]">
                          <Eye size={13} />
                        </Link>
                        {(c.status === "sent" || c.status === "cancelled") && (
                          <button type="button"
                            onClick={() => setConfirmRelaunch(c)}
                            disabled={relaunching}
                            title="Relancer la campagne"
                            className="p-1.5 hover:bg-blue-50 rounded-lg text-gray-400 hover:text-blue-600 disabled:opacity-40">
                            {relaunching && relaunchMsg?.id === c.documentId
                              ? <Loader2 size={13} className="animate-spin" />
                              : <RotateCcw size={13} />}
                          </button>
                        )}
                        <button type="button" onClick={() => setConfirmDelete(c.documentId)}
                          className="p-1.5 hover:bg-red-50 rounded-lg text-gray-400 hover:text-red-500">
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
            <p className="font-bold text-[#1d2327] mb-2">Supprimer cette campagne ?</p>
            <div className="flex gap-3 mt-5">
              <button type="button" onClick={() => setConfirmDelete(null)} className="flex-1 px-4 py-2 border border-gray-200 rounded-lg text-[13px] font-bold">Annuler</button>
              <button type="button" onClick={() => deleteCampaign(confirmDelete)} className="flex-1 px-4 py-2 bg-red-500 text-white rounded-lg text-[13px] font-bold">Supprimer</button>
            </div>
          </div>
        </div>
      )}

      {confirmRelaunch && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-sm w-full">
            <div className="flex items-center gap-3 mb-3">
              <AlertTriangle size={18} className="text-amber-500 shrink-0" />
              <p className="font-bold text-[#1d2327]">Relancer cette campagne ?</p>
            </div>
            <p className="text-[13px] text-gray-600 mb-5">
              La campagne <strong>"{confirmRelaunch.title}"</strong> sera renvoyée à tous les abonnés actifs correspondants.
            </p>
            <div className="flex gap-3">
              <button type="button" onClick={() => setConfirmRelaunch(null)}
                className="flex-1 px-4 py-2 border border-gray-200 rounded-lg text-[13px] font-bold">
                Annuler
              </button>
              <button type="button" onClick={() => relaunchCampaign(confirmRelaunch)}
                className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[13px] font-bold transition-colors">
                Relancer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
