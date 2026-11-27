"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Save, Loader2 } from "lucide-react";
import MediaPicker from "@/components/MediaPicker";

const UID     = "api::ad-banner.ad-banner";
const UID_ADV = "api::advertiser.advertiser";

interface Banner {
  documentId: string;
  title?: string;
  description?: string;
  image?: { url: string };
  image_url?: string;
  link_url?: string;
  alt_text?: string;
  status?: string;
  advertiser?: { documentId: string; company_name: string };
}

interface Advertiser { documentId: string; company_name: string }

export default function BannerForm({ item, advertisers }: { item?: Banner; advertisers: Advertiser[] }) {
  const router = useRouter();
  const [, start] = useTransition();
  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState("");

  const [title,       setTitle]       = useState(item?.title        ?? "");
  const [description, setDescription] = useState(item?.description  ?? "");
  const [imageUrl,    setImageUrl]     = useState(item?.image?.url ?? item?.image_url ?? "");
  const [linkUrl,     setLinkUrl]      = useState(item?.link_url    ?? "");
  const [altText,     setAltText]      = useState(item?.alt_text    ?? "");
  const getDocId = (o: any) => (o?.documentId ?? o?.id ?? "");
  const [status,      setStatus]       = useState(item?.status ?? "draft");
  const [advertiserId, setAdvertiserId] = useState(getDocId(item?.advertiser) || "");

  const isEdit = !!item?.documentId;
  const input = "w-full px-3 py-2.5 border border-gray-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:border-gray-400 bg-white";
  const lbl   = "block text-sm font-medium text-[#1d2327] mb-1.5";

  const STATUS_LABELS: Record<string, string> = {
    draft: "Brouillon", approved: "Approuvée", active: "Active", archived: "Archivée",
  };
  const STATUS_COLORS: Record<string, string> = {
    draft: "bg-gray-100 text-gray-600", approved: "bg-blue-100 text-blue-700",
    active: "bg-green-100 text-green-700", archived: "bg-yellow-100 text-yellow-700",
  };

  async function save() {
    if (!title)    { setError("Le titre est obligatoire"); return; }
    if (!linkUrl)  { setError("L'URL de destination est obligatoire"); return; }
    setError(""); setSaving(true);
    try {
      const body: Record<string, unknown> = {
        title, description: description || undefined, image_url: imageUrl || undefined,
        link_url: linkUrl, alt_text: altText || undefined, status,
        advertiser: advertiserId ? { connect: [{ documentId: advertiserId }] } : undefined,
      };
      const res = await fetch(
        isEdit ? `/api/strapi/collection-types/${UID}/${item!.documentId}` : `/api/strapi/collection-types/${UID}`,
        { method: isEdit ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }
      );
      if (!res.ok) throw new Error((await res.json())?.error?.message ?? "Erreur");
      start(() => router.push("/admin/publicites/bannieres"));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">{error}</div>}

      <div className="bg-white border border-gray-100 rounded-xl p-6 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className={lbl}>Titre de la bannière <span className="text-red-500">*</span></label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} className={input} placeholder="Ex. Campagne promotionnelle janvier" />
          </div>

          <div>
            <label className={lbl}>Annonceur</label>
            <select value={advertiserId} onChange={(e) => setAdvertiserId(e.target.value)} className={input}>
              <option value="">- Sélectionner -</option>
              {advertisers.map((a: any) => {
                const val = a.documentId ?? a.id ?? "";
                return <option key={val} value={val}>{a.company_name}</option>;
              })}
            </select>
          </div>

          <div>
            <label className={lbl}>Statut</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className={input}>
              {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>

          <div className="col-span-2">
            <MediaPicker
              label="Visuel de la bannière"
              accept="image"
              value={imageUrl ? { id: 0, url: imageUrl, name: 'banner' } : undefined}
              onChange={(file) => setImageUrl(file?.url ?? '')}
            />
          </div>

          <div className="col-span-2">
            <label className={lbl}>URL de destination <span className="text-red-500">*</span></label>
            <input value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} className={input} placeholder="https://exemple.com/offre" />
          </div>

          <div className="col-span-2">
            <label className={lbl}>Texte alternatif (accessibilité)</label>
            <input value={altText} onChange={(e) => setAltText(e.target.value)} className={input} placeholder="Description de l'image pour les lecteurs d'écran" />
          </div>

          <div className="col-span-2">
            <label className={lbl}>Description interne</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className={input} placeholder="Notes sur cette bannière, version, campagne…" />
          </div>
        </div>
      </div>

      {status && (
        <div className={`text-xs font-medium px-3 py-2 rounded-lg inline-flex ${STATUS_COLORS[status]}`}>
          Statut actuel : {STATUS_LABELS[status]}
        </div>
      )}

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
