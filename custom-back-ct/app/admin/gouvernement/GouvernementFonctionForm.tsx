"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Save, Loader2 } from "lucide-react";

const UID = "api::government-function.government-function";

const BRANCHES = [
  { value: "presidence",  label: "Présidence" },
  { value: "primature",   label: "Primature" },
  { value: "ministeres",  label: "Ministères" },
  { value: "assemblee",   label: "Assemblée nationale" },
  { value: "senat",       label: "Sénat" },
  { value: "judiciaire",  label: "Pouvoir judiciaire" },
  { value: "regional",    label: "Administration régionale" },
];

interface F {
  documentId: string;
  title?: string;
  institution?: string;
  branch?: string;
  groupName?: string;
  order?: number;
  shortLabel?: string;
}

export default function GouvernementFonctionForm({ item }: { item?: F }) {
  const router = useRouter();
  const [, start] = useTransition();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [title, setTitle]           = useState(item?.title ?? "");
  const [institution, setInstitution] = useState(item?.institution ?? "");
  const [branch, setBranch]         = useState(item?.branch ?? "ministeres");
  const [groupName, setGroupName]   = useState(item?.groupName ?? "");
  const [order, setOrder]           = useState(String(item?.order ?? ""));
  const [shortLabel, setShortLabel] = useState(item?.shortLabel ?? "");

  const isEdit = !!item?.documentId;
  const input = "w-full px-3 py-2.5 border border-gray-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:border-gray-400 bg-white";
  const lbl   = "block text-sm font-medium text-[#1d2327] mb-1.5";

  async function save() {
    if (!title) { setError("L'intitulé de la fonction est obligatoire"); return; }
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
            institution: institution || undefined,
            branch: branch || undefined,
            groupName: groupName || undefined,
            order: order ? parseInt(order) : undefined,
            shortLabel: shortLabel || undefined,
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

  return (
    <div className="max-w-2xl space-y-6">
      {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">{error}</div>}

      <div className="bg-white border border-gray-100 rounded-xl p-6 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className={lbl}>Intitulé de la fonction <span className="text-red-500">*</span></label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} className={input} placeholder="Ministre de l'Éducation nationale" />
          </div>

          <div>
            <label className={lbl}>Institution</label>
            <input value={institution} onChange={(e) => setInstitution(e.target.value)} className={input} placeholder="Ministère de l'Éducation" />
          </div>

          <div>
            <label className={lbl}>Branche</label>
            <select value={branch} onChange={(e) => setBranch(e.target.value)} className={input}>
              {BRANCHES.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
            </select>
          </div>

          <div>
            <label className={lbl}>Groupe (ex. Cabinet présidentiel)</label>
            <input value={groupName} onChange={(e) => setGroupName(e.target.value)} className={input} />
          </div>

          <div>
            <label className={lbl}>Ordre d'affichage</label>
            <input type="number" value={order} onChange={(e) => setOrder(e.target.value)} className={input} placeholder="0" />
          </div>

          <div className="col-span-2">
            <label className={lbl}>Libellé court</label>
            <input value={shortLabel} onChange={(e) => setShortLabel(e.target.value)} className={input} placeholder="Min. Éducation" />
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
