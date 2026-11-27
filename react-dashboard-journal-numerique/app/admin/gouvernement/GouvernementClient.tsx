"use client";

import { useState } from "react";
import Link from "next/link";
import { Edit2, Trash2, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/CrudPage";
import { formatDate } from "@/lib/utils";

interface GovPersonality { documentId: string; name: string; function?: string; institution?: string; isActive?: boolean }
interface GovFunction    { documentId: string; title: string; institution?: string; branch?: string }
interface GovEvent       { documentId: string; title?: string; type?: string; date?: string }
interface GovMandate     {
  documentId: string;
  startDate?: string;
  endDate?: string;
  isCurrent?: boolean;
  personality?: { documentId: string; name?: string };
  governmentFunction?: { documentId: string; title?: string };
}

type Tab = "personnalites" | "fonctions" | "evenements" | "mandats";

interface Props {
  personalities: GovPersonality[];
  functions:     GovFunction[];
  events:        GovEvent[];
  mandates:      GovMandate[];
}

const EVENT_TYPE_COLOR: Record<string, "green" | "blue" | "yellow" | "gray"> = {
  Nomination: "green", Remaniement: "blue", Réaffectation: "yellow", Sortie: "gray",
};

export default function GouvernementClient({ personalities, functions, events, mandates }: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("personnalites");

  async function del(uid: string, documentId: string) {
    if (!confirm("Supprimer définitivement ?")) return;
    await fetch(`/api/strapi/collection-types/${uid}/${documentId}`, { method: "DELETE" });
    router.refresh();
  }

  const tabClass = (t: Tab) =>
    `px-4 py-2 text-sm font-medium rounded-lg transition-colors ${tab === t ? "bg-[#1d2327] text-white" : "text-gray-500 hover:bg-gray-50"}`;

  const th = "text-left px-5 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wide";
  const td = "px-5 py-3 text-sm";

  return (
    <div className="space-y-4">
      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <button className={tabClass("personnalites")} onClick={() => setTab("personnalites")}>
          Personnalités ({personalities.length})
        </button>
        <button className={tabClass("fonctions")} onClick={() => setTab("fonctions")}>
          Fonctions ({functions.length})
        </button>
        <button className={tabClass("mandats")} onClick={() => setTab("mandats")}>
          Mandats ({mandates.length})
        </button>
        <button className={tabClass("evenements")} onClick={() => setTab("evenements")}>
          Événements ({events.length})
        </button>
      </div>

      {/* ── Personnalités ─────────────────────────────────────────────────────── */}
      {tab === "personnalites" && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <Link href="/admin/gouvernement/personnalite/nouveau"
              className="flex items-center gap-2 bg-[#1d2327] hover:bg-black text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
              <Plus size={15} /> Nouvelle personnalité
            </Link>
          </div>
          <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
            <table className="w-full">
              <thead><tr className="border-b border-gray-100 bg-gray-50/50">
                <th className={th}>Nom</th>
                <th className={th}>Fonction / Titre</th>
                <th className={th}>Institution</th>
                <th className={th}>Statut</th>
                <th className={`${th} text-right`}>Actions</th>
              </tr></thead>
              <tbody className="divide-y divide-border">
                {personalities.map((p) => (
                  <tr key={p.documentId} className="hover:bg-gray-50/30">
                    <td className={`${td} font-medium text-[#1d2327]`}>{p.name}</td>
                    <td className={`${td} text-gray-500`}>{p.function ?? ""}</td>
                    <td className={`${td} text-gray-500`}>{p.institution ?? ""}</td>
                    <td className={td}><Badge color={p.isActive ? "green" : "gray"}>{p.isActive ? "En poste" : "Sorti(e)"}</Badge></td>
                    <td className={`${td} text-right`}>
                      <div className="flex justify-end gap-1">
                        <Link href={`/admin/gouvernement/personnalite/${p.documentId}/modifier`}
                          className="p-1.5 rounded hover:bg-gray-50 text-gray-500 hover:text-[#1d2327]"><Edit2 size={14} /></Link>
                        <button onClick={() => del("api::government-personality.government-personality", p.documentId)}
                          className="p-1.5 rounded hover:bg-red-50 text-gray-500 hover:text-red-600"><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
                {personalities.length === 0 && <tr><td colSpan={5} className="text-center py-10 text-gray-500">Aucune personnalité</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Fonctions ─────────────────────────────────────────────────────────── */}
      {tab === "fonctions" && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <Link href="/admin/gouvernement/fonction/nouveau"
              className="flex items-center gap-2 bg-[#1d2327] hover:bg-black text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
              <Plus size={15} /> Nouvelle fonction
            </Link>
          </div>
          <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
            <table className="w-full">
              <thead><tr className="border-b border-gray-100 bg-gray-50/50">
                <th className={th}>Intitulé</th>
                <th className={th}>Institution</th>
                <th className={th}>Branche</th>
                <th className={`${th} text-right`}>Actions</th>
              </tr></thead>
              <tbody className="divide-y divide-border">
                {functions.map((f) => (
                  <tr key={f.documentId} className="hover:bg-gray-50/30">
                    <td className={`${td} font-medium text-[#1d2327]`}>{f.title}</td>
                    <td className={`${td} text-gray-500`}>{f.institution ?? ""}</td>
                    <td className={`${td} text-gray-500 capitalize`}>{f.branch ?? ""}</td>
                    <td className={`${td} text-right`}>
                      <div className="flex justify-end gap-1">
                        <Link href={`/admin/gouvernement/fonction/${f.documentId}/modifier`}
                          className="p-1.5 rounded hover:bg-gray-50 text-gray-500 hover:text-[#1d2327]"><Edit2 size={14} /></Link>
                        <button onClick={() => del("api::government-function.government-function", f.documentId)}
                          className="p-1.5 rounded hover:bg-red-50 text-gray-500 hover:text-red-600"><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
                {functions.length === 0 && <tr><td colSpan={4} className="text-center py-10 text-gray-500">Aucune fonction</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Mandats ───────────────────────────────────────────────────────────── */}
      {tab === "mandats" && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <Link href="/admin/gouvernement/mandat/nouveau"
              className="flex items-center gap-2 bg-[#1d2327] hover:bg-black text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
              <Plus size={15} /> Nouveau mandat
            </Link>
          </div>
          <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
            <table className="w-full">
              <thead><tr className="border-b border-gray-100 bg-gray-50/50">
                <th className={th}>Personnalité</th>
                <th className={th}>Fonction</th>
                <th className={th}>Début</th>
                <th className={th}>Fin</th>
                <th className={th}>Statut</th>
                <th className={`${th} text-right`}>Actions</th>
              </tr></thead>
              <tbody className="divide-y divide-border">
                {mandates.map((m) => (
                  <tr key={m.documentId} className="hover:bg-gray-50/30">
                    <td className={`${td} font-medium text-[#1d2327]`}>{m.personality?.name ?? ""}</td>
                    <td className={`${td} text-gray-500`}>{m.governmentFunction?.title ?? ""}</td>
                    <td className={`${td} text-gray-500`}>{formatDate(m.startDate)}</td>
                    <td className={`${td} text-gray-500`}>{m.endDate ? formatDate(m.endDate) : ""}</td>
                    <td className={td}><Badge color={m.isCurrent ? "green" : "gray"}>{m.isCurrent ? "En cours" : "Terminé"}</Badge></td>
                    <td className={`${td} text-right`}>
                      <div className="flex justify-end gap-1">
                        <Link href={`/admin/gouvernement/mandat/${m.documentId}/modifier`}
                          className="p-1.5 rounded hover:bg-gray-50 text-gray-500 hover:text-[#1d2327]"><Edit2 size={14} /></Link>
                        <button onClick={() => del("api::government-mandate.government-mandate", m.documentId)}
                          className="p-1.5 rounded hover:bg-red-50 text-gray-500 hover:text-red-600"><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
                {mandates.length === 0 && <tr><td colSpan={6} className="text-center py-10 text-gray-500">Aucun mandat</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Événements ────────────────────────────────────────────────────────── */}
      {tab === "evenements" && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <Link href="/admin/gouvernement/evenement/nouveau"
              className="flex items-center gap-2 bg-[#1d2327] hover:bg-black text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
              <Plus size={15} /> Nouvel événement
            </Link>
          </div>
          <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
            <table className="w-full">
              <thead><tr className="border-b border-gray-100 bg-gray-50/50">
                <th className={th}>Titre</th>
                <th className={th}>Type</th>
                <th className={th}>Date</th>
                <th className={`${th} text-right`}>Actions</th>
              </tr></thead>
              <tbody className="divide-y divide-border">
                {events.map((e) => (
                  <tr key={e.documentId} className="hover:bg-gray-50/30">
                    <td className={`${td} font-medium text-[#1d2327]`}>{e.title ?? ""}</td>
                    <td className={td}>{e.type ? <Badge color={EVENT_TYPE_COLOR[e.type] ?? "gray"}>{e.type}</Badge> : ""}</td>
                    <td className={`${td} text-gray-500`}>{formatDate(e.date)}</td>
                    <td className={`${td} text-right`}>
                      <div className="flex justify-end gap-1">
                        <Link href={`/admin/gouvernement/evenement/${e.documentId}/modifier`}
                          className="p-1.5 rounded hover:bg-gray-50 text-gray-500 hover:text-[#1d2327]"><Edit2 size={14} /></Link>
                        <button onClick={() => del("api::government-event.government-event", e.documentId)}
                          className="p-1.5 rounded hover:bg-red-50 text-gray-500 hover:text-red-600"><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
                {events.length === 0 && <tr><td colSpan={4} className="text-center py-10 text-gray-500">Aucun événement</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
