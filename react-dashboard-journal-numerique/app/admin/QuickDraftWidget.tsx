"use client";

import { useState, useTransition, useRef } from "react";
import { PenLine, Loader2, CheckCircle, ExternalLink } from "lucide-react";

const UID = "api::article.article";

export default function QuickDraftWidget() {
  const [, start]  = useTransition();
  const [title,    setTitle]   = useState("");
  const [content,  setContent] = useState("");
  const [saving,   setSaving]  = useState(false);
  const [saved,    setSaved]   = useState<{ documentId: string; title: string } | null>(null);
  const [error,    setError]   = useState("");
  const titleRef = useRef<HTMLInputElement>(null);

  async function save() {
    if (!title.trim()) { titleRef.current?.focus(); return; }
    setError(""); setSaving(true);
    try {
      const res = await fetch(`/api/strapi/collection-types/${UID}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim(), content: content.trim() || undefined }),
      });
      if (!res.ok) throw new Error((await res.json())?.error?.message ?? "Erreur");
      const data = await res.json();
      const docId = data?.data?.documentId ?? data?.documentId;
      setSaved({ documentId: docId, title: title.trim() });
      setTitle(""); setContent("");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur lors de la création");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-[0_1px_2px_rgba(0,0,0,.04)] overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-100">
        <PenLine size={13} className="text-gray-500" />
        <h2 className="text-sm font-semibold text-[#1d2327]">Brouillon rapide</h2>
      </div>
      <div className="px-4 py-4 space-y-3">
        {saved && (
          <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs px-3 py-2 rounded">
            <CheckCircle size={13} />
            <span className="flex-1">Brouillon enregistré</span>
            <a href={`/admin/articles/${saved.documentId}/modifier`}
              className="inline-flex items-center gap-1 font-medium hover:underline">
              Modifier <ExternalLink size={10} />
            </a>
          </div>
        )}
        {error && (
          <p className="text-xs text-red-600 bg-red-50 border border-red-200 px-3 py-2 rounded">{error}</p>
        )}
        <div>
          <label className="block text-xs font-medium text-[#1d2327] mb-1">Titre</label>
          <input
            ref={titleRef}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && save()}
            placeholder="Titre de l'article…"
            className="w-full px-3 py-2 border border-gray-100 rounded text-sm text-[#1d2327] focus:outline-none focus:border-gray-400 "
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#1d2327] mb-1">Contenu <span className="text-[#646970] font-normal">(optionnel)</span></label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Commencez à rédiger…"
            rows={4}
            className="w-full px-3 py-2 border border-gray-100 rounded text-sm text-[#1d2327] focus:outline-none focus:border-gray-400  resize-none"
          />
        </div>
        <div className="flex items-center justify-between">
          <button
            onClick={save}
            disabled={saving || !title.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#1d2327] hover:bg-black text-white text-xs font-medium rounded transition-colors disabled:opacity-50"
          >
            {saving ? <Loader2 size={11} className="animate-spin" /> : <PenLine size={11} />}
            Enregistrer le brouillon
          </button>
          <a href="/admin/articles/nouveau" className="text-xs text-[#646970] hover:text-gray-500 hover:underline">
            Éditeur complet →
          </a>
        </div>
      </div>
    </div>
  );
}
