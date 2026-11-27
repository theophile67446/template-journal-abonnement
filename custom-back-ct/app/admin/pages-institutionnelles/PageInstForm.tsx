"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Save, Loader2, Info } from "lucide-react";

const UID = "api::institutional-page.institutional-page";

const SLUGS = [
  "/legal", "/privacy", "/cookies", "/cgu", "/conditions-abonnement",
  "/mobile", "/partenariats", "/publications", "/sitemap", "/newsletter",
  "/a-propos", "/contact",
];

const SECTIONS_PLACEHOLDER = JSON.stringify([
  {
    type: "overview",
    title: "Titre de la section",
    paragraphs: ["Premier paragraphe.", "Deuxième paragraphe."],
    highlights: [{ label: "Valeur", value: "1960", description: "Description courte" }],
  },
], null, 2);

interface P {
  documentId: string;
  slug?: string;
  eyebrow?: string;
  title?: string;
  intro?: string;
  stats?: unknown;
  sections?: unknown;
  cta?: unknown;
}

export default function PageInstForm({ item }: { item?: P }) {
  const router = useRouter();
  const [, start] = useTransition();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [slug, setSlug] = useState(item?.slug ?? "");
  const [eyebrow, setEyebrow] = useState(item?.eyebrow ?? "");
  const [title, setTitle] = useState(item?.title ?? "");
  const [intro, setIntro] = useState(item?.intro ?? "");
  const [sectionsRaw, setSectionsRaw] = useState(
    item?.sections ? JSON.stringify(item.sections, null, 2) : ""
  );
  const [statsRaw, setStatsRaw] = useState(
    item?.stats ? JSON.stringify(item.stats, null, 2) : ""
  );
  const [ctaRaw, setCtaRaw] = useState(
    item?.cta ? JSON.stringify(item.cta, null, 2) : ""
  );

  const isEdit = !!item?.documentId;
  const inp = "w-full px-3 py-2.5 border border-gray-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:border-gray-400 bg-white";
  const lbl = "block text-sm font-medium text-[#1d2327] mb-1.5";

  function parseJson(raw: string): unknown | null {
    if (!raw.trim()) return null;
    try { return JSON.parse(raw); } catch { return "INVALID"; }
  }

  async function save() {
    if (!slug) { setError("Le slug est obligatoire"); return; }
    if (!title) { setError("Le titre est obligatoire"); return; }

    const sections = parseJson(sectionsRaw);
    const stats = parseJson(statsRaw);
    const cta = parseJson(ctaRaw);

    if (sections === "INVALID") { setError("JSON invalide dans le champ Sections"); return; }
    if (stats === "INVALID") { setError("JSON invalide dans le champ Stats"); return; }
    if (cta === "INVALID") { setError("JSON invalide dans le champ CTA"); return; }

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
            slug,
            eyebrow: eyebrow || undefined,
            title,
            intro: intro || undefined,
            sections: sections ?? undefined,
            stats: stats ?? undefined,
            cta: cta ?? undefined,
          }),
        }
      );
      if (!res.ok) throw new Error((await res.json())?.error?.message ?? "Erreur");
      start(() => router.push("/admin/pages-institutionnelles"));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">{error}</div>
      )}

      {/* Identity */}
      <div className="bg-white border border-gray-100 rounded-xl p-6 space-y-4">
        <h3 className="text-sm font-semibold text-[#1d2327] border-b border-gray-100 pb-3">Identité de la page</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={lbl}>Slug <span className="text-red-500">*</span></label>
            {isEdit ? (
              <input value={slug} onChange={(e) => setSlug(e.target.value)} className={`${inp} font-mono`} />
            ) : (
              <select value={slug} onChange={(e) => setSlug(e.target.value)} className={inp}>
                <option value="">Choisir une page</option>
                {SLUGS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            )}
          </div>
          <div>
            <label className={lbl}>Sur-titre (eyebrow)</label>
            <input value={eyebrow} onChange={(e) => setEyebrow(e.target.value)} className={inp} placeholder="Groupe SOPECAM, Légal…" />
          </div>
        </div>
        <div>
          <label className={lbl}>Titre <span className="text-red-500">*</span></label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} className={inp} placeholder="Mentions légales" />
        </div>
        <div>
          <label className={lbl}>Introduction</label>
          <textarea value={intro} onChange={(e) => setIntro(e.target.value)} rows={3} className={inp} placeholder="Texte introductif affiché sous le titre…" />
        </div>
      </div>

      {/* Sections JSON */}
      <div className="bg-white border border-gray-100 rounded-xl p-6 space-y-3">
        <div className="flex items-start justify-between border-b border-gray-100 pb-3">
          <div>
            <h3 className="text-sm font-semibold text-[#1d2327]">Sections de contenu</h3>
            <p className="text-xs text-gray-500 mt-0.5">JSON - tableau de sections (overview, cards, list, table, accordion…)</p>
          </div>
        </div>
        <div className="bg-gray-50/60 border border-gray-100 rounded-lg p-3 flex gap-2 text-xs text-gray-500">
          <Info size={13} className="shrink-0 mt-0.5" />
          <span>Types disponibles : <code>overview</code> (titre + paragraphes), <code>cards</code> (grille de cartes), <code>list</code> (liste avec icônes), <code>table</code> (tableau 2 colonnes), <code>accordion</code> (accordéon FAQ), <code>text</code> (texte libre).</span>
        </div>
        <textarea
          value={sectionsRaw}
          onChange={(e) => setSectionsRaw(e.target.value)}
          rows={16}
          className={`${inp} font-mono text-xs`}
          placeholder={SECTIONS_PLACEHOLDER}
        />
      </div>

      {/* Stats JSON */}
      <div className="bg-white border border-gray-100 rounded-xl p-6 space-y-3">
        <h3 className="text-sm font-semibold text-[#1d2327] border-b border-gray-100 pb-3">Stats <span className="text-xs font-normal text-gray-500">(chiffres clés affichés dans le héro)</span></h3>
        <textarea
          value={statsRaw}
          onChange={(e) => setStatsRaw(e.target.value)}
          rows={5}
          className={`${inp} font-mono text-xs`}
          placeholder={JSON.stringify([{ value: "1974", label: "Année de création" }], null, 2)}
        />
      </div>

      {/* CTA JSON */}
      <div className="bg-white border border-gray-100 rounded-xl p-6 space-y-3">
        <h3 className="text-sm font-semibold text-[#1d2327] border-b border-gray-100 pb-3">Appel à l'action (CTA) <span className="text-xs font-normal text-gray-500">(bouton en bas de page)</span></h3>
        <textarea
          value={ctaRaw}
          onChange={(e) => setCtaRaw(e.target.value)}
          rows={5}
          className={`${inp} font-mono text-xs`}
          placeholder={JSON.stringify({ label: "S'abonner maintenant", href: "/subscription", variant: "primary" }, null, 2)}
        />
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
