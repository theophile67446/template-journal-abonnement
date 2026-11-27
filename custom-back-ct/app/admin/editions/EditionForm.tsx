"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Save, Loader2, Upload } from "lucide-react";

const UID = "api::kiosque-edition.kiosque-edition";
const PUBLICATIONS = ["Cameroon Tribune", "Nyanga", "CT Weekend"];

interface Edition {
  documentId: string;
  editionNumber?: string;
  editionId?: string;
  publishDate?: string;
  publication?: string;
  pages?: number;
  price?: number;
  isPremium?: boolean;
  fileSize?: string;
}

export default function EditionForm({ edition }: { edition?: Edition }) {
  const router = useRouter();
  const [, start] = useTransition();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [editionNumber, setEditionNumber] = useState(edition?.editionNumber ?? "");
  const [editionId, setEditionId] = useState(edition?.editionId ?? "");
  const [publishDate, setPublishDate] = useState(edition?.publishDate?.slice(0, 10) ?? "");
  const [publication, setPublication] = useState(edition?.publication ?? "Cameroon Tribune");
  const [pages, setPages] = useState(String(edition?.pages ?? ""));
  const [price, setPrice] = useState(String(edition?.price ?? "400"));
  const [isPremium, setIsPremium] = useState(edition?.isPremium ?? true);
  const [fileSize, setFileSize] = useState(edition?.fileSize ?? "");
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);

  const isEdit = !!edition?.documentId;
  const input = "w-full px-3 py-2.5 border border-gray-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:border-gray-400 bg-white";
  const label = "block text-sm font-medium text-[#1d2327] mb-1.5";

  async function uploadFile(file: File): Promise<number | null> {
    const fd = new FormData();
    fd.append("files", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.[0]?.id ?? null;
  }

  async function save() {
    if (!editionNumber || !publishDate) { setError("N° édition et date sont obligatoires"); return; }
    setError(""); setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        editionNumber, editionId: editionId || undefined,
        publishDate, publication,
        pages: pages ? parseInt(pages) : undefined,
        price: price ? parseInt(price) : 400,
        isPremium, fileSize: fileSize || undefined,
      };

      if (pdfFile) {
        const pdfId = await uploadFile(pdfFile);
        if (pdfId) payload.pdf = pdfId;
      }
      if (coverFile) {
        const coverId = await uploadFile(coverFile);
        if (coverId) payload.cover = coverId;
      }

      const res = await fetch(
        isEdit ? `/api/strapi/collection-types/${UID}/${edition!.documentId}` : `/api/strapi/collection-types/${UID}`,
        { method: isEdit ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }
      );
      if (!res.ok) throw new Error((await res.json())?.error?.message ?? "Erreur");
      start(() => router.push("/admin/editions"));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally { setSaving(false); }
  }

  return (
    <div className="max-w-2xl space-y-6">
      {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">{error}</div>}
      <div className="bg-white border border-gray-100 rounded-xl p-6 space-y-4">
        <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Informations</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={label}>N° édition <span className="text-red-500">*</span></label>
            <input value={editionNumber} onChange={(e) => setEditionNumber(e.target.value)} className={input} placeholder="14523" />
          </div>
          <div>
            <label className={label}>ID édition</label>
            <input value={editionId} onChange={(e) => setEditionId(e.target.value)} className={input} />
          </div>
          <div>
            <label className={label}>Date de publication <span className="text-red-500">*</span></label>
            <input type="date" value={publishDate} onChange={(e) => setPublishDate(e.target.value)} className={input} />
          </div>
          <div>
            <label className={label}>Publication</label>
            <select value={publication} onChange={(e) => setPublication(e.target.value)} className={input}>
              {PUBLICATIONS.map((p) => <option key={p}>{p}</option>)}
            </select>
          </div>
          <div>
            <label className={label}>Nombre de pages</label>
            <input type="number" value={pages} onChange={(e) => setPages(e.target.value)} className={input} />
          </div>
          <div>
            <label className={label}>Prix (FCFA)</label>
            <input type="number" value={price} onChange={(e) => setPrice(e.target.value)} className={input} />
          </div>
          <div>
            <label className={label}>Taille fichier</label>
            <input value={fileSize} onChange={(e) => setFileSize(e.target.value)} placeholder="12.4 MB" className={input} />
          </div>
        </div>
        <label className="flex items-center gap-3 cursor-pointer">
          <div
            className={`w-11 h-6 rounded-full transition-colors ${isPremium ? "bg-[#1d2327]" : "bg-gray-200"} relative`}
            onClick={() => setIsPremium(!isPremium)}
          >
            <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${isPremium ? "translate-x-5" : "translate-x-0.5"}`} />
          </div>
          <span className="text-sm text-[#1d2327]">Accès abonnés uniquement (Premium)</span>
        </label>
      </div>

      <div className="bg-white border border-gray-100 rounded-xl p-6 space-y-4">
        <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Fichiers</h3>
        <div>
          <label className={label}>Fichier PDF</label>
          <label className="flex items-center gap-3 cursor-pointer border-2 border-dashed border-gray-100 rounded-lg px-4 py-6 hover:border-gray-300 transition-colors">
            <Upload size={20} className="text-gray-500" />
            <div>
              <p className="text-sm text-[#1d2327]">{pdfFile ? pdfFile.name : "Cliquer pour sélectionner un PDF"}</p>
              <p className="text-xs text-gray-500">PDF uniquement</p>
            </div>
            <input type="file" accept=".pdf" className="hidden" onChange={(e) => setPdfFile(e.target.files?.[0] ?? null)} />
          </label>
        </div>
        <div>
          <label className={label}>Image de couverture</label>
          <label className="flex items-center gap-3 cursor-pointer border-2 border-dashed border-gray-100 rounded-lg px-4 py-6 hover:border-gray-300 transition-colors">
            <Upload size={20} className="text-gray-500" />
            <div>
              <p className="text-sm text-[#1d2327]">{coverFile ? coverFile.name : "Cliquer pour sélectionner une image"}</p>
              <p className="text-xs text-gray-500">JPG, PNG, WebP</p>
            </div>
            <input type="file" accept="image/*" className="hidden" onChange={(e) => setCoverFile(e.target.files?.[0] ?? null)} />
          </label>
        </div>
      </div>

      <div className="flex justify-end gap-3">
        <button onClick={() => router.back()} className="px-4 py-2 border border-gray-100 rounded-lg text-sm hover:bg-gray-50 transition-colors">Annuler</button>
        <button onClick={save} disabled={saving} className="flex items-center gap-2 px-5 py-2 bg-[#1d2327] hover:bg-black text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-60">
          {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
          Enregistrer
        </button>
      </div>
    </div>
  );
}
