"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Save, Loader2 } from "lucide-react";

const UID = "api::ad-package.ad-package";

const PLACEMENTS = [
  { value: "header-leaderboard",  label: "Leaderboard Header (Masthead)",      format: "970×90 / 728×90 / 320×50", visibility: "En-tête global — toutes les pages", placementKey: "header-leaderboard" },
  { value: "home-leaderboard",    label: "Leaderboard Contenu Accueil",         format: "970×90",                   visibility: "Accueil — juste après « En continu »", placementKey: "home-leaderboard" },
  { value: "home-mrec",           label: "MREC / Bandeau Milieu Accueil",       format: "970×250",                  visibility: "Accueil — section centrale", placementKey: "home-mrec" },
  { value: "rubrique-mrec",       label: "MREC Rubrique (Sidebar)",             format: "300×250",                  visibility: "Sidebar des pages rubrique", placementKey: "rubrique-mrec" },
  { value: "article-incontent",   label: "In-Article (Corps d'article)",        format: "640×120 / 640×250",        visibility: "Encarts entre paragraphes dans les articles", placementKey: "article-incontent" },
  { value: "article-sidebar",     label: "Sidebar Article (MREC)",              format: "300×250",                  visibility: "Colonne droite des pages Article", placementKey: "article-sidebar" },
  { value: "sidebar-skyscraper",  label: "Skyscraper Latéral",                  format: "300×600",                  visibility: "Formats verticaux sidebar", placementKey: "sidebar-skyscraper" },
  { value: "newsletter",          label: "Newsletter Sponsoring",               format: "Bannière + lien",          visibility: "Newsletter quotidienne (45k abonnés)", placementKey: "newsletter" },
] as const;

const inp = "w-full text-[13px] px-3 py-2 border border-gray-200 rounded-lg bg-white focus:border-gray-400 focus:outline-none transition-colors";
const lbl = "text-[13px] text-[#1d2327] font-medium mb-1.5 block";

interface AdP {
  documentId: string;
  placement?: string;
  placementKey?: string;
  format?: string;
  pricingMonthly?: number;
  description?: string;
  isActive?: boolean;
}

export default function AdPackageForm({ item }: { item?: AdP }) {
  const router = useRouter();
  const [, start] = useTransition();
  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState("");

  const initialPlacement = (() => {
    const p = (item?.placementKey || item?.placement || "").toLowerCase().replace(/[_ ]/g, "-");
    const match = PLACEMENTS.find((pp) => pp.value === p || pp.placementKey === p);
    return match ? match.value : "header-leaderboard";
  })();

  const [placement, setPlacement]     = useState<string>(initialPlacement);
  const [price, setPrice]             = useState(String(item?.pricingMonthly ?? ""));
  const [description, setDescription] = useState(item?.description ?? "");
  const [isActive, setIsActive]       = useState(item?.isActive ?? true);

  const isEdit          = !!item?.documentId;
  const activePlacement = PLACEMENTS.find((p) => p.value === placement)!;

  async function save() {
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
            name:           activePlacement.label,
            placement:      activePlacement.value,
            placementKey:   activePlacement.placementKey,
            format:         activePlacement.format,
            pricingMonthly: price ? parseInt(price) : undefined,
            description:    description || undefined,
            isActive,
          }),
        }
      );
      if (!res.ok) throw new Error((await res.json())?.error?.message ?? "Erreur");
      start(() => router.push("/admin/publicites"));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="p-6 max-w-2xl">
      {error && (
        <div className="mb-4 border-l-4 border-l-red-500 bg-red-50 px-4 py-3 text-red-700 text-[13px] rounded">{error}</div>
      )}

      <div className="space-y-5">
        {/* Emplacement */}
        <div>
          <label className={lbl}>Emplacement</label>
          {isEdit ? (
            <div className="px-3 py-2 border border-gray-200 rounded-lg bg-gray-50 text-[13px] font-medium text-[#1d2327]">
              {activePlacement.label}
            </div>
          ) : (
            <select
              value={placement}
              onChange={(e) => setPlacement(e.target.value)}
              className={inp}
            >
              {PLACEMENTS.map((p) => (
                <option key={p.value} value={p.value}>{p.label}</option>
              ))}
            </select>
          )}
          <div className="mt-2 bg-gray-50 border border-gray-100 rounded-lg p-3 text-xs space-y-1">
            <div><span className="font-medium text-[#1d2327]">Format :</span> <span className="text-gray-600">{activePlacement.format}</span></div>
            <div><span className="font-medium text-[#1d2327]">Visibilité :</span> <span className="text-gray-600">{activePlacement.visibility}</span></div>
            <div><span className="font-medium text-[#1d2327]">Clé technique :</span> <code className="font-mono text-emerald-700">{activePlacement.placementKey}</code></div>
          </div>
        </div>

        {/* Tarif */}
        <div>
          <label className={lbl}>Tarif journalier (FCFA / jour)</label>
          <input
            type="number"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className={inp}
            placeholder="28000"
          />
          <p className="text-[11px] text-gray-500 mt-1">Le prix total d'une réservation = tarif journalier × nombre de jours.</p>
        </div>

        {/* Notes internes */}
        <div>
          <label className={lbl}>Notes internes</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Audience cible, conditions particulières…"
            rows={3}
            className={inp}
          />
        </div>

        {/* Disponibilité */}
        <div>
          <label className={lbl}>Disponibilité</label>
          <label className="flex items-center gap-3 cursor-pointer">
            <div
              className={`w-11 h-6 rounded-full transition-colors ${isActive ? "bg-[#1d2327]" : "bg-gray-200"} relative`}
              onClick={() => setIsActive(!isActive)}
            >
              <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${isActive ? "translate-x-5" : "translate-x-0.5"}`} />
            </div>
            <span className="text-[13px] text-[#1d2327]">Emplacement disponible à la réservation</span>
          </label>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between pt-2 border-t border-gray-100">
          <button onClick={() => router.back()} className="px-4 py-2 border border-gray-200 rounded-lg text-[13px] hover:bg-gray-50 transition-colors text-[#1d2327]">
            Annuler
          </button>
          <button
            onClick={save}
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2 bg-[#1d2327] hover:bg-black text-white rounded-lg text-[13px] font-medium transition-colors disabled:opacity-60"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            Enregistrer
          </button>
        </div>
      </div>
    </div>
  );
}
