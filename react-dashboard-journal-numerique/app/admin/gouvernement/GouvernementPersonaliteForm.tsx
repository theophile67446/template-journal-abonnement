"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Save, Loader2, ChevronDown } from "lucide-react";
import MediaPicker from "@/components/MediaPicker";

const UID = "api::government-personality.government-personality";

function Metabox({ title, children, defaultOpen = true }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-[0_1px_2px_rgba(0,0,0,.04)]">
      <button type="button" onClick={() => setOpen(!open)} className="flex items-center justify-between w-full px-4 py-3 border-b border-gray-100/80 text-[13px] font-semibold text-[#1d2327] hover:bg-gray-50/50 text-left transition-colors">
        {title}
        <ChevronDown size={14} className={`text-gray-400 transition-transform ${open ? "" : "-rotate-90"}`} />
      </button>
      {open && <div className="p-4">{children}</div>}
    </div>
  );
}

const wpInput = "w-full text-[13px] px-3 py-2 border border-gray-200 rounded-lg bg-white focus:border-gray-400 focus:outline-none transition-colors";
const wpLabel = "text-[13px] text-[#1d2327] font-medium mb-1.5 block";

const BRANCHES = [
  { value: "presidence",  label: "Présidence" },
  { value: "primature",   label: "Primature" },
  { value: "ministeres",  label: "Ministères" },
  { value: "assemblee",   label: "Assemblée nationale" },
  { value: "senat",       label: "Sénat" },
  { value: "judiciaire",  label: "Pouvoir judiciaire" },
  { value: "regional",    label: "Administration régionale" },
];

const INSTITUTIONS = [
  // Exécutif — abréviations cohérentes avec governmentData.ts et les filtres next-journal-numerique
  { value: "Présidence de la République", label: "Présidence de la République" },
  { value: "Primature",                  label: "Primature" },
  { value: "Exécutif",                  label: "Exécutif" },
  { value: "SGPR",                      label: "Secrétariat Général de la Présidence" },
  // Ministères (abréviations officielles camerounaises)
  { value: "MINAT",         label: "MINAT — Administration Territoriale" },
  { value: "MINADER",       label: "MINADER — Agriculture et Développement Rural" },
  { value: "MINAC",         label: "MINAC — Arts et Culture" },
  { value: "MINCOMMERCE",   label: "MINCOMMERCE — Commerce" },
  { value: "MINCOM",        label: "MINCOM — Communication" },
  { value: "MINDEF",        label: "MINDEF — Défense" },
  { value: "MINDCAF",       label: "MINDCAF — Domaines, Cadastre et Affaires Foncières" },
  { value: "MINEE",         label: "MINEE — Eau et Énergie" },
  { value: "MINEPAT",       label: "MINEPAT — Économie, Planification et Aménagement du Territoire" },
  { value: "MINEDUB",       label: "MINEDUB — Éducation de Base" },
  { value: "MINEPIA",       label: "MINEPIA — Élevage, Pêches et Industries Animales" },
  { value: "MINEFOP",       label: "MINEFOP — Emploi et Formation Professionnelle" },
  { value: "MINESEC",       label: "MINESEC — Enseignements Secondaires" },
  { value: "MINESUP",       label: "MINESUP — Enseignement Supérieur" },
  { value: "MINEPDED",      label: "MINEPDED — Environnement et Développement Durable" },
  { value: "MINFI",         label: "MINFI — Finances" },
  { value: "MINFOPRA",      label: "MINFOPRA — Fonction Publique et Réforme Administrative" },
  { value: "MINFOF",        label: "MINFOF — Forêts et Faune" },
  { value: "MINHDU",        label: "MINHDU — Habitat et Développement Urbain" },
  { value: "MINMIDT",       label: "MINMIDT — Industrie, Mines et Développement Technologique" },
  { value: "MINJEC",        label: "MINJEC — Jeunesse et Éducation Civique" },
  { value: "MINJUSTICE",    label: "MINJUSTICE — Justice" },
  { value: "MINMAP",        label: "MINMAP — Marchés Publics" },
  { value: "MINPMEESA",     label: "MINPMEESA — PME, Économie Sociale et Artisanat" },
  { value: "MINPOSTEL",     label: "MINPOSTEL — Postes et Télécommunications" },
  { value: "MINPROFF",      label: "MINPROFF — Promotion de la Femme et de la Famille" },
  { value: "MINREX",        label: "MINREX — Relations Extérieures" },
  { value: "MINRESI",       label: "MINRESI — Recherche Scientifique et Innovation" },
  { value: "MINSANTE",      label: "MINSANTE — Santé Publique" },
  { value: "MINSEP",        label: "MINSEP — Sports et Éducation Physique" },
  { value: "MINTOUL",       label: "MINTOUL — Tourisme et Loisirs" },
  { value: "MINT",          label: "MINT — Transports" },
  { value: "MINTSS",        label: "MINTSS — Travail et Sécurité Sociale" },
  { value: "MINTP",         label: "MINTP — Travaux Publics" },
  // Institutions constitutionnelles
  { value: "Assemblée Nationale",                          label: "Assemblée Nationale" },
  { value: "Sénat",                                        label: "Sénat" },
  { value: "Conseil Constitutionnel",                      label: "Conseil Constitutionnel" },
  { value: "CESEC",                                        label: "CESEC — Conseil Économique, Social, Environnemental et Culturel" },
  { value: "Cour Suprême",                                 label: "Cour Suprême" },
  // Autres
  { value: "DGSN",                                         label: "DGSN — Délégation Générale à la Sûreté Nationale" },
];

interface P {
  documentId: string;
  name?: string;
  function?: string;
  institution?: string;
  branch?: string;
  badge?: string;
  isActive?: boolean;
  photo?: string;
  avatar?: { id: number; url: string } | null;
}

export default function GouvernementPersonaliteForm({ item }: { item?: P }) {
  const router = useRouter();
  const [, start] = useTransition();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [name, setName]             = useState(item?.name ?? "");
  const [func, setFunc]             = useState(item?.function ?? "");
  const [institution, setInstitution] = useState(item?.institution ?? "");
  const [branch, setBranch]         = useState(item?.branch ?? "ministeres");
  const [badge, setBadge]           = useState(item?.badge ?? "");
  const [photo, setPhoto]           = useState(item?.photo ?? "");
  const [isActive, setIsActive]     = useState(item?.isActive ?? true);

  const [avatarId, setAvatarId]         = useState<number | null>(item?.avatar?.id ?? null);
  const [avatarPreview, setAvatarPreview] = useState<string>(item?.avatar?.url ?? "");

  const isEdit = !!item?.documentId;

  async function save() {
    if (!name) { setError("Le nom est obligatoire"); return; }
    setError(""); setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        name,
        function: func || undefined,
        institution: institution || undefined,
        branch: branch || undefined,
        badge: badge || undefined,
        photo: photo || undefined,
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
      start(() => router.push("/admin/gouvernement"));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="w-full">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm rounded-lg mb-4">{error}</div>
      )}

      {/* Big title */}
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Nom complet de la personnalité"
        className="w-full text-[22px] font-normal text-[#1d2327] border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:border-gray-400 mb-1 bg-white transition-colors"
      />

      <div className="flex items-center gap-2 text-[13px] text-gray-500 mb-5 px-1 flex-wrap">
        <span className="font-medium">Fonction :</span>
        <code className="bg-gray-50 border border-gray-100 px-1.5 py-0.5 rounded text-[12px] text-[#1d2327]">{func || "—"}</code>
      </div>

      <div className="flex gap-5 items-start">
        {/* Main */}
        <div className="flex-1 min-w-0 space-y-4">
          <div>
            <label className={wpLabel}>Fonction / Titre actuel</label>
            <input value={func} onChange={(e) => setFunc(e.target.value)} className={wpInput} placeholder="Ministre de l'Économie" />
          </div>
          <div>
            <label className={wpLabel}>Institution / Ministère</label>
            <select value={institution} onChange={(e) => setInstitution(e.target.value)} className={wpInput}>
              <option value="">— Sélectionner —</option>
              {INSTITUTIONS.map((inst) => <option key={inst.value} value={inst.value}>{inst.label}</option>)}
            </select>
          </div>
          <div>
            <label className={wpLabel}>Badge (étiquette courte)</label>
            <input value={badge} onChange={(e) => setBadge(e.target.value)} className={wpInput} placeholder="Ministre, SGPR…" />
          </div>
          {/* Photo (avatar) */}
          <div>
            <label className={wpLabel}>Photo (avatar)</label>
            <MediaPicker
              value={avatarId ? { id: avatarId, url: avatarPreview, name: "" } : null}
              onChange={(m) => { setAvatarId(m?.id ?? null); setAvatarPreview(m?.url ?? ""); }}
              accept="image"
              label="Choisir depuis la médiathèque"
            />
          </div>
          <div>
            <label className={wpLabel}>Photo URL externe <span className="text-[11px] font-normal text-gray-400">(optionnel - fallback)</span></label>
            <input value={photo} onChange={(e) => setPhoto(e.target.value)} className={wpInput} placeholder="https://exemple.com/photo.jpg" />
          </div>
        </div>

        {/* Sidebar */}
        <div className="w-[272px] shrink-0 space-y-3">
          <Metabox title="Branche & Statut">
            <div>
              <label className={wpLabel}>Branche</label>
              <select value={branch} onChange={(e) => setBranch(e.target.value)} className={wpInput}>
                {BRANCHES.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
              </select>
            </div>
            <div className="mt-3">
              <label className="flex items-center gap-2 text-[13px] cursor-pointer">
                <input type="checkbox" className="w-4 h-4 accent-[#1d2327]" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
                En poste / active
              </label>
            </div>
            <div className="border-t border-gray-100 pt-3 mt-3 space-y-2">
              <button type="button" onClick={() => router.back()} className="w-full px-4 py-2 border border-gray-200 rounded-lg text-sm hover:bg-gray-50 text-[#1d2327]">
                Annuler
              </button>
              <button type="button" onClick={save} disabled={saving} className="w-full flex items-center justify-center gap-2 px-5 py-2 bg-[#1d2327] hover:bg-black text-white rounded-lg text-sm font-medium disabled:opacity-60">
                {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                Enregistrer
              </button>
            </div>
          </Metabox>
        </div>
      </div>
    </div>
  );
}
