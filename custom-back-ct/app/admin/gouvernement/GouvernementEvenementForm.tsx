"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Save, Loader2 } from "lucide-react";

const UID = "api::government-event.government-event";

const EVENT_TYPES = ["Nomination", "Remaniement", "Réaffectation", "Sortie"];

interface E {
  documentId: string;
  title?: string;
  type?: string;
  date?: string;
  summary?: string;
  highlight?: string;
  relatedArticleSlug?: string;
}

export default function GouvernementEvenementForm({ item }: { item?: E }) {
  const router = useRouter();
  const [, start] = useTransition();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [title, setTitle]                 = useState(item?.title ?? "");
  const [type, setType]                   = useState(item?.type ?? "Nomination");
  const [date, setDate]                   = useState(item?.date?.slice(0, 10) ?? "");
  const [summary, setSummary]             = useState(item?.summary ?? "");
  const [highlight, setHighlight]         = useState(item?.highlight ?? "");
  const [relatedSlug, setRelatedSlug]     = useState(item?.relatedArticleSlug ?? "");

  const isEdit = !!item?.documentId;
  const input = "w-full px-3 py-2.5 border border-gray-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:border-gray-400 bg-white";
  const lbl   = "block text-sm font-medium text-[#1d2327] mb-1.5";

  async function save() {
    if (!title) { setError("Le titre de l'événement est obligatoire"); return; }
    if (!date)  { setError("La date est obligatoire"); return; }
    setError(""); setSaving(true);
    try {
      const res = await fetch(
        isEdit
          ? `/api/strapi/collection-types/${UID}/${item!.documentId}`
          : `/api/strapi/collection-types/${UID}`,
        {
          method: isEdit ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title,
            type,
            date,
            summary: summary || undefined,
            highlight: highlight || undefined,
            relatedArticleSlug: relatedSlug || undefined,
          }),
        }
      );
      if (!res.ok) throw new Error((await res.json())?.error?.message ?? "Erreur");
      start(() => router.push("/admin/gouvernement"));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setSaving(false);
    }
  }

  const TYPE_DESC: Record<string, string> = {
    Nomination:    "Première prise de poste d'une personnalité",
    Remaniement:   "Modification de plusieurs portefeuilles simultanément",
    Réaffectation: "Changement de poste au sein du même gouvernement",
    Sortie:        "Fin de fonctions (départ, retraite, décès)",
  };

  return (
    <div className="max-w-2xl space-y-6">
      {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">{error}</div>}

      <div className="bg-white border border-gray-100 rounded-xl p-6 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className={lbl}>Titre de l'événement <span className="text-red-500">*</span></label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} className={input}
              placeholder="Remaniement ministériel du 02 mars 2025" />
          </div>

          <div>
            <label className={lbl}>Type <span className="text-red-500">*</span></label>
            <select value={type} onChange={(e) => setType(e.target.value)} className={input}>
              {EVENT_TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
            {type && <p className="text-xs text-gray-500 mt-1">{TYPE_DESC[type]}</p>}
          </div>

          <div>
            <label className={lbl}>Date <span className="text-red-500">*</span></label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={input} />
          </div>

          <div className="col-span-2">
            <label className={lbl}>Résumé</label>
            <textarea value={summary} onChange={(e) => setSummary(e.target.value)} rows={3} className={input}
              placeholder="Description de l'événement et de son contexte politique…" />
          </div>

          <div className="col-span-2">
            <label className={lbl}>Citation / Point saillant</label>
            <textarea value={highlight} onChange={(e) => setHighlight(e.target.value)} rows={2} className={input}
              placeholder="Phrase marquante ou décision principale…" />
          </div>

          <div className="col-span-2">
            <label className={lbl}>Slug article lié (optionnel)</label>
            <input value={relatedSlug} onChange={(e) => setRelatedSlug(e.target.value)} className={input}
              placeholder="remaniement-ministeriel-mars-2025" />
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-3">
        <button onClick={() => router.back()} className="px-4 py-2 border border-gray-100 rounded-lg text-sm hover:bg-gray-50 transition-colors">
          Annuler
        </button>
        <button
          onClick={save}
          disabled={saving}
          className="flex items-center gap-2 px-5 py-2 bg-[#1d2327] hover:bg-black text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-60"
        >
          {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
          Enregistrer
        </button>
      </div>
    </div>
  );
}
