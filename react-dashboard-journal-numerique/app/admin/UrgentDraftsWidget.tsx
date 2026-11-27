"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Globe, Loader2 } from "lucide-react";

const UID_ARTICLE = "api::article.article";

interface Draft {
  documentId: string;
  title: string;
  updatedAt: string;
  rubric?: { title: string };
}

function daysAgo(dateStr: string): number {
  return Math.floor((Date.now() - new Date(dateStr).getTime()) / 86400000);
}

export default function UrgentDraftsWidget({ drafts }: { drafts: Draft[] }) {
  const router = useRouter();
  const [, start] = useTransition();
  const [publishing, setPublishing] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (drafts.length === 0) return null;

  async function publish(documentId: string) {
    setPublishing(documentId);
    setErrors((e) => ({ ...e, [documentId]: "" }));
    try {
      const res = await fetch(
        `/api/strapi/collection-types/${UID_ARTICLE}/${documentId}/actions/publish`,
        { method: "POST" }
      );
      if (!res.ok) throw new Error((await res.json())?.error?.message ?? "Erreur");
      start(() => router.refresh());
    } catch (e: unknown) {
      setErrors((prev) => ({ ...prev, [documentId]: e instanceof Error ? e.message : "Erreur" }));
    } finally {
      setPublishing(null);
    }
  }

  return (
    /* WP-style notice - left accent bar, white background */
    <div className="relative bg-white border border-gray-100 rounded-xl shadow-[0_1px_2px_rgba(0,0,0,.04)] overflow-hidden">
      {/* Amber left accent */}
      <div className="absolute left-0 top-0 bottom-0 w-1 bg-amber-500" />

      {/* Header */}
      <div className="flex items-center gap-2 pl-5 pr-4 py-3 border-b border-gray-100">
        <AlertTriangle size={14} className="text-amber-500 shrink-0" />
        <h2 className="text-sm font-semibold text-[#1d2327] flex-1">
          En attente de publication
        </h2>
        <span className="text-[11px] font-semibold bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
          {drafts.length} brouillon{drafts.length > 1 ? "s" : ""}
        </span>
      </div>

      {/* Rows - WP striped table style */}
      <table className="w-full text-sm">
        <tbody className="divide-y divide-gray-100">
          {drafts.map((draft, i) => {
            const isPub = publishing === draft.documentId;
            const err = errors[draft.documentId];
            const days = daysAgo(draft.updatedAt);
            const titleTruncated = draft.title.length > 70 ? draft.title.slice(0, 70) + "…" : draft.title;

            return (
              <tr key={draft.documentId} className={i % 2 === 1 ? "bg-gray-50/50" : "bg-white"}>
                <td className="pl-5 pr-3 py-2.5">
                  <a
                    href={`/admin/articles/${draft.documentId}/modifier`}
                    className="font-medium text-[#1d2327] hover:text-gray-500 hover:underline"
                    title={draft.title}
                  >
                    {titleTruncated}
                  </a>
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    {draft.rubric?.title && <span>{draft.rubric.title} · </span>}
                    <span className="text-amber-600 font-medium">
                      Brouillon depuis {days} jour{days > 1 ? "s" : ""}
                    </span>
                    {err && <span className="text-red-600 ml-2">{err}</span>}
                  </p>
                </td>
                <td className="pr-4 py-2.5 text-right whitespace-nowrap">
                  <button
                    onClick={() => publish(draft.documentId)}
                    disabled={isPub}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1d2327] hover:bg-black text-white text-xs font-medium rounded transition-colors disabled:opacity-60"
                  >
                    {isPub ? <Loader2 size={11} className="animate-spin" /> : <Globe size={11} />}
                    Publier maintenant
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
