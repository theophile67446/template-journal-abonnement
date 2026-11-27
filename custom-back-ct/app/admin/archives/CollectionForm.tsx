"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, Loader2, ImageIcon, X } from "lucide-react";
import GalleryButton from "@/components/GalleryButton";

const UID_STR = "api::archive-collection.archive-collection";
const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL ?? "";

const CATEGORIES = [
  { value: "histoire",      label: "Histoire" },
  { value: "sports",        label: "Sports" },
  { value: "politique",     label: "Politique" },
  { value: "culture",       label: "Culture" },
  { value: "societe",       label: "Société" },
  { value: "international", label: "International" },
];

interface CollectionData {
  documentId?: string;
  title?: string;
  period?: string;
  description?: string;
  category?: string;
  documentCount?: string;
  isPublished?: boolean;
  isFeatured?: boolean;
  sortOrder?: number;
  coverImage?: { id: number; url: string } | null;
}

export default function CollectionForm({ initial }: { initial?: CollectionData }) {
  const router = useRouter();
  const [title,         setTitle]         = useState(initial?.title ?? "");
  const [period,        setPeriod]        = useState(initial?.period ?? "");
  const [description,   setDescription]   = useState(initial?.description ?? "");
  const [category,      setCategory]      = useState(initial?.category ?? "histoire");
  const [documentCount, setDocumentCount] = useState(initial?.documentCount ?? "");
  const [isPublished,   setIsPublished]   = useState(initial?.isPublished ?? false);
  const [isFeatured,    setIsFeatured]    = useState(initial?.isFeatured ?? false);
  const [sortOrder,     setSortOrder]     = useState(initial?.sortOrder ?? 0);
  const [coverId,       setCoverId]       = useState<number | null>(initial?.coverImage?.id ?? null);
  const [coverPreview,  setCoverPreview]  = useState<string>(
    initial?.coverImage?.url
      ? (initial.coverImage.url.startsWith("http") ? initial.coverImage.url : `${STRAPI_URL}${initial.coverImage.url}`)
      : ""
  );
  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState("");

  function handleCover(media: { id: number; url: string }) {
    setCoverId(media.id);
    setCoverPreview(media.url.startsWith("http") ? media.url : `${STRAPI_URL}${media.url}`);
  }

  async function handleSave() {
    if (!title.trim() || !description.trim()) { setError("Titre et description obligatoires."); return; }
    setSaving(true); setError("");
    const payload = {
      title: title.trim(), period: period.trim() || undefined,
      description: description.trim(), category, documentCount: documentCount.trim() || undefined,
      isPublished, isFeatured, sortOrder: Number(sortOrder),
      coverImage: coverId ?? null,
    };
    const url = initial?.documentId
      ? `/api/strapi/collection-types/${UID_STR}/${initial.documentId}`
      : `/api/strapi/collection-types/${UID_STR}`;
    const res = await fetch(url, {
      method: initial?.documentId ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) { setError("Erreur lors de l'enregistrement."); setSaving(false); return; }
    router.push("/admin/archives/collections");
    router.refresh();
  }

  const wpInput = "w-full text-[13px] px-3 py-2 border border-gray-200 rounded-lg bg-white focus:border-gray-400 focus:outline-none transition-colors";
  const wpLabel = "text-[13px] font-medium text-[#1d2327] mb-1.5 block";

  return (
    <div className="flex gap-6 items-start">
      {/* Colonne principale */}
      <div className="flex-1 space-y-4">
        {error && (
          <div className="px-4 py-3 bg-red-50 border border-red-200 text-red-700 text-[13px] rounded-xl">{error}</div>
        )}

        <div className="bg-white border border-gray-100 rounded-xl p-5 space-y-4">
          <div>
            <label className={wpLabel}>Titre *</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} className={wpInput} placeholder="L'Aube de la Nation" />
          </div>
          <div>
            <label className={wpLabel}>Description *</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} className={wpInput + " resize-none"} placeholder="Décrivez cette collection..." />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={wpLabel}>Catégorie *</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className={wpInput}>
                {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
            <div>
              <label className={wpLabel}>Période couverte</label>
              <input value={period} onChange={(e) => setPeriod(e.target.value)} className={wpInput} placeholder="1960 - 1970" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={wpLabel}>Nombre de documents (label)</label>
              <input value={documentCount} onChange={(e) => setDocumentCount(e.target.value)} className={wpInput} placeholder="124 documents" />
            </div>
            <div>
              <label className={wpLabel}>Ordre d'affichage</label>
              <input type="number" value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} className={wpInput} />
            </div>
          </div>
        </div>
      </div>

      {/* Sidebar */}
      <div className="w-[260px] space-y-3 shrink-0">
        {/* Publier */}
        <div className="bg-white border border-gray-100 rounded-xl p-4 space-y-3">
          <p className="text-[12px] font-bold text-gray-400 uppercase tracking-wider">Publier</p>
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-[13px] text-[#1d2327]">Publié</span>
            <button type="button" role="switch" aria-checked={isPublished} onClick={() => setIsPublished(!isPublished)}
              className={`relative inline-flex h-5 w-9 rounded-full transition-colors ${isPublished ? "bg-[#0A8A43]" : "bg-gray-200"}`}>
              <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${isPublished ? "translate-x-4" : "translate-x-0.5"}`} />
            </button>
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-[13px] text-[#1d2327]">Mise en avant</span>
            <button type="button" role="switch" aria-checked={isFeatured} onClick={() => setIsFeatured(!isFeatured)}
              className={`relative inline-flex h-5 w-9 rounded-full transition-colors ${isFeatured ? "bg-[#E8C21A]" : "bg-gray-200"}`}>
              <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${isFeatured ? "translate-x-4" : "translate-x-0.5"}`} />
            </button>
          </label>
          <button type="button" onClick={handleSave} disabled={saving || !title.trim()}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-[#1d2327] hover:bg-black text-white rounded-lg text-[13px] font-medium transition-colors disabled:opacity-50">
            {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
            {initial?.documentId ? "Mettre à jour" : "Enregistrer"}
          </button>
        </div>

        {/* Image de couverture */}
        <div className="bg-white border border-gray-100 rounded-xl p-4 space-y-3">
          <p className="text-[12px] font-bold text-gray-400 uppercase tracking-wider">Image de couverture</p>
          {coverPreview ? (
            <div className="space-y-2">
              <div className="aspect-video rounded-lg overflow-hidden border border-gray-100 bg-gray-50">
                <img src={coverPreview} alt="Couverture" className="w-full h-full object-cover" />
              </div>
              <button type="button" onClick={() => { setCoverId(null); setCoverPreview(""); }}
                className="flex items-center gap-1 text-[12px] text-gray-400 hover:text-red-500 transition-colors">
                <X size={11} /> Supprimer
              </button>
            </div>
          ) : (
            <div className="aspect-video rounded-lg border border-dashed border-gray-200 bg-gray-50 flex flex-col items-center justify-center gap-2 text-gray-300">
              <ImageIcon size={20} />
              <span className="text-[11px]">Aucune image</span>
            </div>
          )}
          <GalleryButton onSelect={handleCover} />
        </div>
      </div>
    </div>
  );
}
