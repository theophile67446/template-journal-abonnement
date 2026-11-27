"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Save, Loader2 } from "lucide-react";
import { slugify } from "@/lib/utils";
import MediaPicker from "@/components/MediaPicker";

const UID = "api::personality.personality";
const CATEGORIES = ["politique", "economie", "sports", "societe", "culture", "sciences", "international"];

interface P {
  documentId: string;
  name?: string;
  slug?: string;
  role?: string;
  category?: string;
  bio?: string;
  photo?: string;
  avatar?: { id: number; url: string } | null;
  tags?: string[] | null;
  isActive?: boolean;
}

export default function PersonnaliteForm({ item }: { item?: P }) {
  const router = useRouter();
  const [, start] = useTransition();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [name, setName] = useState(item?.name ?? "");
  const [slug, setSlug] = useState(item?.slug ?? "");
  const [role, setRole] = useState(item?.role ?? "");
  const [category, setCategory] = useState(item?.category ?? "politique");
  const [bio, setBio] = useState(item?.bio ?? "");
  const [photo, setPhoto] = useState(item?.photo ?? "");
  const [tags, setTags] = useState((item?.tags ?? []).join(", "));
  const [isActive, setIsActive] = useState(item?.isActive ?? true);

  const [avatarId, setAvatarId] = useState<number | null>(item?.avatar?.id ?? null);
  const [avatarPreview, setAvatarPreview] = useState<string>(item?.avatar?.url ?? "");

  const isEdit = !!item?.documentId;
  const inp = "w-full px-3 py-2.5 border border-gray-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:border-gray-400 bg-white";
  const lbl = "block text-sm font-medium text-[#1d2327] mb-1.5";

  function parseTags(raw: string): string[] {
    return raw.split(",").map(t => t.trim()).filter(Boolean);
  }

  async function save() {
    if (!name) { setError("Le nom est obligatoire"); return; }
    setError(""); setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        name,
        slug: slug || slugify(name),
        role: role || undefined,
        category,
        bio: bio || undefined,
        photo: photo || undefined,
        tags: parseTags(tags).length > 0 ? parseTags(tags) : undefined,
        isActive,
      };
      if (avatarId) payload.avatar = avatarId;

      const res = await fetch(
        isEdit
          ? `/api/strapi/collection-types/${UID}/${item!.documentId}`
          : `/api/strapi/collection-types/${UID}`,
        {
          method: isEdit ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      if (!res.ok) throw new Error((await res.json())?.error?.message ?? "Erreur");
      start(() => router.push("/admin/personnalites"));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">{error}</div>
      )}

      <div className="bg-white border border-gray-100 rounded-xl p-6 space-y-5">
        {/* Avatar */}
        <div>
          <label className={lbl}>Photo (avatar)</label>
          <MediaPicker
            value={avatarId ? { id: avatarId, url: avatarPreview, name: "" } : null}
            onChange={(m) => { setAvatarId(m?.id ?? null); setAvatarPreview(m?.url ?? ""); }}
            accept="image"
            label="Choisir depuis la médiathèque"
          />
        </div>

        {/* Name + Slug */}
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className={lbl}>Nom <span className="text-red-500">*</span></label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => !slug && setSlug(slugify(name))}
              className={inp}
              placeholder="Jean Dupont"
            />
          </div>
          <div>
            <label className={lbl}>Slug</label>
            <input value={slug} onChange={(e) => setSlug(e.target.value)} className={inp} placeholder="jean-dupont" />
          </div>
          <div>
            <label className={lbl}>Domaine</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className={inp}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Role */}
        <div>
          <label className={lbl}>Rôle / Fonction</label>
          <input value={role} onChange={(e) => setRole(e.target.value)} className={inp} placeholder="Ministre de l'Éducation" />
        </div>

        {/* Bio */}
        <div>
          <label className={lbl}>Biographie</label>
          <textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={5} className={inp} placeholder="Présentation détaillée de la personnalité…" />
        </div>

        {/* Photo URL (legacy fallback) */}
        <div>
          <label className={lbl}>Photo URL externe <span className="text-xs font-normal text-gray-500">(optionnel - fallback si pas d'avatar)</span></label>
          <input
            value={photo}
            onChange={(e) => setPhoto(e.target.value)}
            className={inp}
            placeholder="https://exemple.com/photo.jpg"
          />
        </div>

        {/* Tags */}
        <div>
          <label className={lbl}>Tags <span className="text-xs font-normal text-gray-500">(séparés par des virgules)</span></label>
          <input
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            className={inp}
            placeholder="politique, gouvernement, cameroun"
          />
        </div>

        {/* isActive toggle */}
        <label className="flex items-center gap-3 cursor-pointer">
          <div
            className={`w-11 h-6 rounded-full transition-colors ${isActive ? "bg-[#1d2327]" : "bg-gray-200"} relative`}
            onClick={() => setIsActive(!isActive)}
          >
            <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${isActive ? "translate-x-5" : "translate-x-0.5"}`} />
          </div>
          <span className="text-sm text-[#1d2327]">Personnalité active</span>
        </label>
      </div>

      <div className="flex justify-end gap-3">
        <button
          onClick={() => router.back()}
          className="px-4 py-2 border border-gray-100 rounded-lg text-sm hover:bg-gray-50 transition-colors"
        >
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
