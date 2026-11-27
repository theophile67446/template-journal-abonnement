"use client";

import { useState } from "react";
import { Badge, formatDateTime } from "@/components/CrudPage";
import { Download, Search, Trash2, Info, Mail } from "lucide-react";

const UID = "api::newsletter-subscriber.newsletter-subscriber";

interface Sub {
  documentId: string;
  email: string;
  isConfirmed?: boolean;
  thematique?: string;
  createdAt?: string;
}

export default function NewsletterClient({
  items: initial,
  pagination,
}: {
  items: Sub[];
  pagination: { total?: number; page?: number; pageCount?: number };
}) {
  const [items, setItems] = useState(initial);
  const [search, setSearch] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const filtered = items.filter((s) =>
    s.email.toLowerCase().includes(search.toLowerCase())
  );

  function exportCsv() {
    const csv = ["Email,Thématique,Confirmé,Date"]
      .concat(
        filtered.map(
          (s) =>
            `${s.email},${s.thematique ?? ""},${s.isConfirmed ? "Oui" : "Non"},${s.createdAt ?? ""}`
        )
      )
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "newsletter-subscribers.csv";
    a.click();
  }

  async function handleDelete(documentId: string) {
    setDeleting(documentId);
    try {
      const res = await fetch(
        `/api/strapi/collection-types/${UID}/${documentId}`,
        { method: "DELETE" }
      );
      if (!res.ok) throw new Error();
      setItems((prev) => prev.filter((s) => s.documentId !== documentId));
    } catch {
      alert("Erreur lors de la suppression.");
    } finally {
      setDeleting(null);
      setConfirmId(null);
    }
  }

  return (
    <div className="space-y-5 max-w-4xl">

      {/* RGPD info */}
      <div className="flex items-start gap-3 bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 text-sm text-blue-800">
        <Info size={15} className="mt-0.5 shrink-0" />
        <div>
          <span className="font-medium">Double opt-in activé.</span>{" "}
          Chaque inscription déclenche un email de confirmation. Seuls les abonnés
          avec <strong>Confirmé = Oui</strong> reçoivent les envois.
          Les demandes de suppression RGPD sont traitées immédiatement via le bouton{" "}
          <span className="inline-flex items-center gap-1 font-medium">
            <Trash2 size={12} />Supprimer
          </span>.
        </div>
      </div>

      {/* Campaign management info */}
      <div className="flex items-start gap-3 bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm text-gray-500">
        <Mail size={15} className="mt-0.5 shrink-0" />
        <div>
          <span className="font-medium text-[#1d2327]">Campagnes email</span>{" "}
          La création et l'envoi de campagnes (newsletters, bulletins, alertes) sont gérés
          depuis votre service d'envoi externe (Mailchimp, Brevo, Sendinblue…).
          Utilisez le bouton <strong>Exporter CSV</strong> pour importer les abonnés confirmés.
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un email…"
            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-100 rounded-lg focus:outline-none  bg-white"
          />
        </div>
        <button
          onClick={exportCsv}
          className="flex items-center gap-2 px-4 py-2 border border-gray-100 rounded-lg text-sm hover:bg-gray-50 transition-colors"
        >
          <Download size={14} />Exporter CSV
        </button>
        <span className="text-sm text-gray-500 whitespace-nowrap">
          {pagination.total ?? items.length} abonnés
        </span>
      </div>

      {/* Table */}
      <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50/50">
              <th className="text-left px-5 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wide">Email</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wide">Thématique</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wide">Statut</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wide">Inscrit le</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="text-center py-10 text-gray-500">
                  Aucun abonné
                </td>
              </tr>
            )}
            {filtered.map((s) => (
              <tr key={s.documentId} className="hover:bg-gray-50/30">
                <td className="px-5 py-3 font-medium text-[#1d2327]">{s.email}</td>
                <td className="px-4 py-3 text-gray-500 text-xs">{s.thematique ?? ""}</td>
                <td className="px-4 py-3">
                  <Badge color={s.isConfirmed ? "green" : "gray"}>
                    {s.isConfirmed ? "Confirmé" : "En attente"}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-gray-500 text-xs">{formatDateTime(s.createdAt)}</td>
                <td className="px-4 py-3 text-right">
                  {confirmId === s.documentId ? (
                    <span className="flex items-center justify-end gap-2 text-xs">
                      <span className="text-red-700 font-medium">Confirmer ?</span>
                      <button
                        onClick={() => handleDelete(s.documentId)}
                        disabled={deleting === s.documentId}
                        className="px-2 py-1 bg-red-600 text-white rounded text-xs hover:bg-[#d63638] disabled:opacity-60"
                      >
                        Oui
                      </button>
                      <button
                        onClick={() => setConfirmId(null)}
                        className="px-2 py-1 border border-gray-100 rounded text-xs hover:bg-gray-50"
                      >
                        Non
                      </button>
                    </span>
                  ) : (
                    <button
                      onClick={() => setConfirmId(s.documentId)}
                      className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                      title="Supprimer (RGPD)"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination info */}
      {(pagination.pageCount ?? 1) > 1 && (
        <p className="text-xs text-gray-500 text-center">
          Page {pagination.page ?? 1} / {pagination.pageCount} · {pagination.total} abonnés au total
        </p>
      )}
    </div>
  );
}
