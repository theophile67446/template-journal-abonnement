"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, Loader2, ImageIcon, X } from "lucide-react";
import GalleryButton from "@/components/GalleryButton";

const UID_STR = "api::archive-item.archive-item";
const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL ?? "";

const TYPES = [
  { value: "PHOTO",    label: "Photo" },
  { value: "DOCUMENT", label: "Document" },
  { value: "DOSSIER",  label: "Dossier" },
  { value: "VIDEO",    label: "Vidéo" },
  { value: "UNE",      label: "Une (couverture)" },
];

interface ItemData {
  documentId?: string;
  title?: string;
  date?: string;
  type?: string;
  description?: string;
  isPublished?: boolean;
  sortOrder?: number;
  image?: { id: number; url: string } | null;
  collection?: { documentId: string; title: string } | null;
}

export default function ItemForm({ initial, collections }: { initial?: ItemData; collections: { documentId: string; title: string }[] }) {
  const router = useRouter();
  const [title,       setTitle]       = useState(initial?.title ?? "");
  const [date,        setDate]        = useState(initial?.date ?? "");
  const [type,        setType]        = useState(initial?.type ?? "PHOTO");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [isPublished, setIsPublished] = useState(initial?.isPublished ?? false);
  const [sortOrder,   setSortOrder]   = useState(initial?.sortOrder ?? 0);
  const [imageId,     setImageId]     = useState<number | null>(initial?.image?.id ?? null);
  const [imagePreview, setImagePreview] = useState<string>(
    initial?.image?.url
      ? (initial.image.url.startsWith("http") ? initial.image.url : `${STRAPI_URL}${initial.image.url}`)
      : ""
  );
  const [collectionId, setCollectionId] = useState<string>(initial?.collection?.documentId ?? "");
  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState("");

  function handleImage(media: { id: number; url: string }) {
    setImageId(media.id);
    setImagePreview(media.url.startsWith("http") ? media.url : `${STRAPI_URL}${media.url}`);
  }

  async function handleSave() {
    if (!title.trim() || !date.trim()) { setError("Titre et date obligatoires."); return; }
    setSaving(true); setError("");
    const payload = {
      title: title.trim(), date: date.trim(), type,
      description: description.trim() || undefined,
      isPublished, sortOrder: Number(sortOrder),
      image: imageId ?? null,
      collection: collectionId || null,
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
    router.push("/admin/archives/items");
    router.refresh();
  }

  const wpInput = "w-full text-[13px] px-3 py-2 border border-gray-200 rounded-lg bg-white focus:border-gray-400 focus:outline-none";
  const wpLabel = "text-[13px] font-medium text-[#1d2327] mb-1.5 block";

  return (
    <div className="flex gap-6 items-start">
      <div className="flex-1 space-y-4">
        {error && <div className="px-4 py-3 bg-red-50 border border-red-200 text-red-700 text-[13px] rounded-xl">{error}</div>}

        <div className="bg-white border border-gray-100 rounded-xl p-5 space-y-4">
          <div>
            <label className={wpLabel}>Titre *</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} className={wpInput} placeholder="Première édition du CT" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={wpLabel}>Date / Période *</label>
              <input value={date} onChange={(e) => setDate(e.target.value)} className={wpInput} placeholder="1 Juillet 1974" />
            </div>
            <div>
              <label className={wpLabel}>Type *</label>
              <select value={type} onChange={(e) => setType(e.target.value)} className={wpInput}>
                {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className={wpLabel}>Description</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className={wpInput + " resize-none"} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={wpLabel}>Collection associée</label>
              <select value={collectionId} onChange={(e) => setCollectionId(e.target.value)} className={wpInput}>
                <option value="">Aucune</option>
                {collections.map((c) => <option key={c.documentId} value={c.documentId}>{c.title}</option>)}
              </select>
            </div>
            <div>
              <label className={wpLabel}>Ordre</label>
              <input type="number" value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} className={wpInput} />
            </div>
          </div>
        </div>
      </div>

      <div className="w-[260px] space-y-3 shrink-0">
        <div className="bg-white border border-gray-100 rounded-xl p-4 space-y-3">
          <p className="text-[12px] font-bold text-gray-400 uppercase tracking-wider">Publier</p>
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-[13px] text-[#1d2327]">Publié</span>
            <button type="button" onClick={() => setIsPublished(!isPublished)}
              className={`relative inline-flex h-5 w-9 rounded-full transition-colors ${isPublished ? "bg-[#0A8A43]" : "bg-gray-200"}`}>
              <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${isPublished ? "translate-x-4" : "translate-x-0.5"}`} />
            </button>
          </label>
          <button type="button" onClick={handleSave} disabled={saving || !title.trim() || !date.trim()}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-[#1d2327] hover:bg-black text-white rounded-lg text-[13px] font-medium transition-colors disabled:opacity-50">
            {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
            {initial?.documentId ? "Mettre à jour" : "Enregistrer"}
          </button>
        </div>

        <div className="bg-white border border-gray-100 rounded-xl p-4 space-y-3">
          <p className="text-[12px] font-bold text-gray-400 uppercase tracking-wider">Image</p>
          {imagePreview ? (
            <div className="space-y-2">
              <div className="aspect-video rounded-lg overflow-hidden border border-gray-100 bg-gray-50">
                <img src={imagePreview} alt="" className="w-full h-full object-cover" />
              </div>
              <button type="button" onClick={() => { setImageId(null); setImagePreview(""); }}
                className="flex items-center gap-1 text-[12px] text-gray-400 hover:text-red-500">
                <X size={11} /> Supprimer
              </button>
            </div>
          ) : (
            <div className="aspect-video rounded-lg border border-dashed border-gray-200 bg-gray-50 flex flex-col items-center justify-center gap-2 text-gray-300">
              <ImageIcon size={20} />
              <span className="text-[11px]">Aucune image</span>
            </div>
          )}
          <GalleryButton onSelect={handleImage} />
        </div>
      </div>
    </div>
  );
}
