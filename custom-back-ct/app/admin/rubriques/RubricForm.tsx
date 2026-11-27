"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Save, Loader2 } from "lucide-react";
import { slugify } from "@/lib/utils";

const HERO_STYLES = ["institutional", "immersive", "dynamic", "data-driven", "visual", "timeline"];
const UID = "api::rubric.rubric";

interface Rubric {
  documentId: string;
  title?: string;
  slug?: string;
  shortDescription?: string;
  longDescription?: string;
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
  backgroundColor?: string;
  textColor?: string;
  heroStyle?: string;
  isVisible?: boolean;
  order?: number;
  newsletterTitle?: string;
  newsletterDescription?: string;
}

export default function RubricForm({ rubric }: { rubric?: Rubric }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [title, setTitle] = useState(rubric?.title ?? "");
  const [slug, setSlug] = useState(rubric?.slug ?? "");
  const [shortDesc, setShortDesc] = useState(rubric?.shortDescription ?? "");
  const [longDesc, setLongDesc] = useState(rubric?.longDescription ?? "");
  const [primaryColor, setPrimaryColor] = useState(rubric?.primaryColor ?? "#0A8A43");
  const [secondaryColor, setSecondaryColor] = useState(rubric?.secondaryColor ?? "");
  const [accentColor, setAccentColor] = useState(rubric?.accentColor ?? "");
  const [backgroundColor, setBackgroundColor] = useState(rubric?.backgroundColor ?? "");
  const [textColor, setTextColor] = useState(rubric?.textColor ?? "");
  const [heroStyle, setHeroStyle] = useState(rubric?.heroStyle ?? "institutional");
  const [isVisible, setIsVisible] = useState(rubric?.isVisible ?? true);
  const [order, setOrder] = useState(String(rubric?.order ?? ""));
  const [nlTitle, setNlTitle] = useState(rubric?.newsletterTitle ?? "");
  const [nlDesc, setNlDesc] = useState(rubric?.newsletterDescription ?? "");

  const isEdit = !!rubric?.documentId;
  const input = "w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-gray-400 bg-white transition-colors";
  const label = "block text-sm font-medium text-[#1d2327] mb-1.5";

  async function save() {
    if (!title) { setError("Le titre est obligatoire"); return; }
    setError(""); setSaving(true);
    const payload = {
      title, slug: slug || slugify(title), shortDescription: shortDesc || undefined,
      longDescription: longDesc || undefined, primaryColor, secondaryColor: secondaryColor || undefined,
      accentColor: accentColor || undefined, backgroundColor: backgroundColor || undefined,
      textColor: textColor || undefined, heroStyle, isVisible,
      order: order ? parseInt(order) : undefined,
      newsletterTitle: nlTitle || undefined, newsletterDescription: nlDesc || undefined,
    };
    try {
      const res = await fetch(
        isEdit
          ? `/api/strapi/collection-types/${UID}/${rubric!.documentId}`
          : `/api/strapi/collection-types/${UID}`,
        { method: isEdit ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }
      );
      if (!res.ok) throw new Error((await res.json())?.error?.message ?? "Erreur");
      start(() => router.push("/admin/rubriques"));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally { setSaving(false); }
  }

  return (
    <div className="max-w-3xl space-y-6">
      {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">{error}</div>}

      <div className="bg-white border border-gray-100 rounded-xl p-6 space-y-5">
        <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Informations</h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className={label}>Titre <span className="text-red-500">*</span></label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} onBlur={() => !slug && setSlug(slugify(title))} className={input} />
          </div>
          <div>
            <label className={label}>Slug</label>
            <input value={slug} onChange={(e) => setSlug(e.target.value)} className={input} />
          </div>
          <div>
            <label className={label}>Ordre d'affichage</label>
            <input type="number" value={order} onChange={(e) => setOrder(e.target.value)} className={input} placeholder="1" />
          </div>
          <div className="col-span-2">
            <label className={label}>Description courte</label>
            <input value={shortDesc} onChange={(e) => setShortDesc(e.target.value)} className={input} />
          </div>
          <div className="col-span-2">
            <label className={label}>Description longue</label>
            <textarea value={longDesc} onChange={(e) => setLongDesc(e.target.value)} rows={4} className={input} />
          </div>
        </div>
      </div>

      <div className="bg-white border border-gray-100 rounded-xl p-6 space-y-5">
        <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Identité visuelle</h3>
        <div className="grid grid-cols-2 gap-4">
          {[
            { label: "Couleur primaire", val: primaryColor, set: setPrimaryColor },
            { label: "Couleur secondaire", val: secondaryColor, set: setSecondaryColor },
            { label: "Couleur accent", val: accentColor, set: setAccentColor },
            { label: "Couleur fond", val: backgroundColor, set: setBackgroundColor },
            { label: "Couleur texte", val: textColor, set: setTextColor },
          ].map((c) => (
            <div key={c.label}>
              <label className={label}>{c.label}</label>
              <div className="flex gap-2">
                <input type="color" value={c.val || "#000000"} onChange={(e) => c.set(e.target.value)}
                  className="h-10 w-12 rounded border border-gray-100 cursor-pointer p-1" />
                <input value={c.val} onChange={(e) => c.set(e.target.value)} placeholder="#000000" className={`${input} flex-1`} />
              </div>
            </div>
          ))}
          <div>
            <label className={label}>Style héro</label>
            <select value={heroStyle} onChange={(e) => setHeroStyle(e.target.value)} className={input}>
              {HERO_STYLES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="bg-white border border-gray-100 rounded-xl p-6 space-y-5">
        <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Newsletter</h3>
        <div>
          <label className={label}>Titre newsletter</label>
          <input value={nlTitle} onChange={(e) => setNlTitle(e.target.value)} className={input} />
        </div>
        <div>
          <label className={label}>Description newsletter</label>
          <textarea value={nlDesc} onChange={(e) => setNlDesc(e.target.value)} rows={3} className={input} />
        </div>
        <label className="flex items-center gap-3 cursor-pointer">
          <div
            className={`w-11 h-6 rounded-full transition-colors ${isVisible ? "bg-[#1d2327]" : "bg-gray-200"} relative`}
            onClick={() => setIsVisible(!isVisible)}
          >
            <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${isVisible ? "translate-x-5" : "translate-x-0.5"}`} />
          </div>
          <span className="text-sm text-[#1d2327]">Rubrique visible dans la navigation</span>
        </label>
      </div>

      <div className="flex justify-end gap-3">
        <button onClick={() => router.back()} className="px-4 py-2 border border-gray-200 rounded-lg text-sm hover:bg-gray-50 transition-colors">Annuler</button>
        <button onClick={save} disabled={saving} className="flex items-center gap-2 px-5 py-2 bg-[#1d2327] hover:bg-black text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-60">
          {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
          Enregistrer
        </button>
      </div>
    </div>
  );
}
