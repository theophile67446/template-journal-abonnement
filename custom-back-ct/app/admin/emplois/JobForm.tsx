"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Save, Loader2, Plus, X, ChevronDown } from "lucide-react";
import { slugify } from "@/lib/utils";
import MediaPicker from "@/components/MediaPicker";

const UID = "api::job.job";
const TYPES = ["CDI", "CDD", "Stage", "Consultant", "Freelance"];
const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL ?? "http://localhost:1337";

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

interface MediaItem { id: number; url: string }

interface Job {
  documentId: string;
  jobCode?: string;
  title?: string;
  slug?: string;
  company?: string;
  companyLogo?: MediaItem | null;
  companyDescription?: string;
  companyWebsite?: string;
  location?: string;
  type?: string;
  sector?: string;
  publishDate?: string;
  deadline?: string;
  experience?: string;
  salary?: string;
  description?: string;
  tasks?: string[];
  requirements?: string[];
  benefits?: string[];
  email?: string;
  featured?: boolean;
  isPremium?: boolean;
  isActive?: boolean;
  isRemote?: boolean;
}

function mediaUrl(url: string) {
  return url.startsWith("http") ? url : `${STRAPI_URL}${url}`;
}

function JsonListEditor({
  label, items, onChange,
}: { label: string; items: string[]; onChange: (v: string[]) => void }) {
  const [input, setInput] = useState("");

  function add() {
    const val = input.trim();
    if (!val) return;
    onChange([...items, val]);
    setInput("");
  }

  return (
    <div>
      <label className={wpLabel}>{label}</label>
      <div className="space-y-1 mb-2">
        {items.map((item, i) => (
          <div key={i} className="flex items-start gap-2">
            <span className="flex-1 text-sm px-3 py-1.5 bg-gray-50 rounded-lg text-[#1d2327] leading-snug">{item}</span>
            <button
              type="button"
              onClick={() => onChange(items.filter((_, idx) => idx !== i))}
              className="mt-1 p-1 rounded hover:bg-red-50 text-gray-500 hover:text-red-600 transition-colors shrink-0"
            >
              <X size={12} />
            </button>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
          placeholder="Ajouter un élément (Entrée pour valider)…"
          className={wpInput}
        />
        <button
          type="button"
          onClick={add}
          className="px-3 py-2 bg-[#1d2327] hover:bg-black text-white rounded-lg text-sm transition-colors"
        >
          <Plus size={14} />
        </button>
      </div>
    </div>
  );
}

export default function JobForm({ item }: { item?: Job }) {
  const router = useRouter();
  const [, start] = useTransition();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [jobCode, setJobCode]       = useState(item?.jobCode ?? "");
  const [title, setTitle]           = useState(item?.title ?? "");
  const [slug, setSlug]             = useState(item?.slug ?? "");
  const [company, setCompany]       = useState(item?.company ?? "");
  const [logoId, setLogoId]         = useState<number | null>(item?.companyLogo?.id ?? null);
  const [logoUrl, setLogoUrl]       = useState(item?.companyLogo?.url ? mediaUrl(item.companyLogo.url) : "");
  const [companyDesc, setCompanyDesc]     = useState(item?.companyDescription ?? "");
  const [website, setWebsite]       = useState(item?.companyWebsite ?? "");
  const [location, setLocation]     = useState(item?.location ?? "");
  const [type, setType]             = useState(item?.type ?? "CDI");
  const [sector, setSector]         = useState(item?.sector ?? "");
  const [publishDate, setPublishDate] = useState(item?.publishDate?.slice(0, 10) ?? "");
  const [deadline, setDeadline]     = useState(item?.deadline?.slice(0, 10) ?? "");
  const [experience, setExperience] = useState(item?.experience ?? "");
  const [salary, setSalary]         = useState(item?.salary ?? "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [tasks, setTasks]           = useState<string[]>(item?.tasks ?? []);
  const [requirements, setRequirements] = useState<string[]>(item?.requirements ?? []);
  const [benefits, setBenefits]     = useState<string[]>(item?.benefits ?? []);
  const [email, setEmail]           = useState(item?.email ?? "");
  const [featured, setFeatured]     = useState(item?.featured ?? false);
  const [isPremium, setIsPremium]   = useState(item?.isPremium ?? false);
  const [isActive, setIsActive]     = useState(item?.isActive ?? true);
  const [isRemote, setIsRemote]     = useState(item?.isRemote ?? false);

  const isEdit = !!item?.documentId;

  async function save() {
    if (!title || !company) { setError("Titre et entreprise sont obligatoires"); return; }
    setError(""); setSaving(true);
    try {
      const body: Record<string, unknown> = {
        title,
        slug: slug || slugify(title),
        company,
        location: location || undefined,
        type,
        sector: sector || undefined,
        publishDate: publishDate || undefined,
        deadline: deadline || undefined,
        experience: experience || undefined,
        salary: salary || undefined,
        description: description || undefined,
        tasks: tasks.length ? tasks : undefined,
        requirements: requirements.length ? requirements : undefined,
        benefits: benefits.length ? benefits : undefined,
        companyDescription: companyDesc || undefined,
        companyWebsite: website || undefined,
        email: email || undefined,
        featured,
        isPremium,
        isActive,
        isRemote,
      };
      if (jobCode) body.jobCode = jobCode;
      if (logoId)  body.companyLogo = logoId;

      const res = await fetch(
        isEdit
          ? `/api/strapi/collection-types/${UID}/${item!.documentId}`
          : `/api/strapi/collection-types/${UID}`,
        { method: isEdit ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }
      );
      if (!res.ok) throw new Error((await res.json())?.error?.message ?? "Erreur");
      start(() => router.push("/admin/emplois"));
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

      {/* Big title like ArticleForm */}
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={() => !slug && setSlug(slugify(title))}
        placeholder="Intitulé du poste"
        className="w-full text-[22px] font-normal text-[#1d2327] border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:border-gray-400 mb-1 bg-white transition-colors"
      />

      {/* Permalink / ref */}
      <div className="flex items-center gap-2 text-[13px] text-gray-500 mb-5 px-1 flex-wrap">
        <span className="font-medium">Référence / Slug :</span>
        <code className="bg-gray-50 border border-gray-100 px-1.5 py-0.5 rounded text-[12px] text-[#1d2327] font-mono">{slug || "job-offre-exemple"}</code>
        {jobCode && <span className="text-[11px] text-gray-400">· {jobCode}</span>}
      </div>

      {/* Main + Sidebar layout */}
      <div className="flex gap-5 items-start">
        {/* Main column */}
        <div className="flex-1 min-w-0 space-y-4">
          <div>
            <label className={wpLabel}>Nom de l'entreprise <span className="text-red-500">*</span></label>
            <input value={company} onChange={(e) => setCompany(e.target.value)} className={wpInput} placeholder="Nom de la société" />
          </div>

          <div>
            <label className={wpLabel}>Description du poste</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} className={wpInput} placeholder="Résumé du poste, missions principales..." />
          </div>

          <JsonListEditor label="Missions / Tâches principales" items={tasks} onChange={setTasks} />
          <JsonListEditor label="Profil / Exigences" items={requirements} onChange={setRequirements} />
          <JsonListEditor label="Avantages offerts" items={benefits} onChange={setBenefits} />
        </div>

        {/* Sidebar 272px with Metaboxes */}
        <div className="w-[272px] shrink-0 space-y-3">
          <Metabox title="Publier / Options">
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-[13px] cursor-pointer">
                <input type="checkbox" className="w-4 h-4 accent-[#1d2327]" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
                Offre active (visible)
              </label>
              <label className="flex items-center gap-2 text-[13px] cursor-pointer">
                <input type="checkbox" className="w-4 h-4 accent-[#1d2327]" checked={isRemote} onChange={(e) => setIsRemote(e.target.checked)} />
                Télétravail possible
              </label>
              <label className="flex items-center gap-2 text-[13px] cursor-pointer">
                <input type="checkbox" className="w-4 h-4 accent-[#1d2327]" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />
                En vedette (priorité)
              </label>
              <label className="flex items-center gap-2 text-[13px] cursor-pointer">
                <input type="checkbox" className="w-4 h-4 accent-[#1d2327]" checked={isPremium} onChange={(e) => setIsPremium(e.target.checked)} />
                Premium (abonnés)
              </label>
            </div>
            <div className="border-t border-gray-100 pt-3 mt-3 space-y-2">
              <button type="button" onClick={() => router.back()} className="w-full px-4 py-2 border border-gray-200 rounded-lg text-sm hover:bg-gray-50 transition-colors text-[#1d2327]">
                Annuler
              </button>
              <button
                type="button"
                onClick={save}
                disabled={saving}
                className="w-full flex items-center justify-center gap-2 px-5 py-2 bg-[#1d2327] hover:bg-black text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-60"
              >
                {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                Enregistrer
              </button>
            </div>
          </Metabox>

          <Metabox title="Détails du poste">
            <div className="space-y-3">
              <div>
                <label className={wpLabel}>Référence (jobCode)</label>
                <input value={jobCode} onChange={(e) => setJobCode(e.target.value)} className={wpInput} placeholder="JOB-2026-001" />
              </div>
              <div>
                <label className={wpLabel}>Type de contrat</label>
                <select value={type} onChange={(e) => setType(e.target.value)} className={wpInput}>
                  {TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className={wpLabel}>Secteur d'activité</label>
                <input value={sector} onChange={(e) => setSector(e.target.value)} className={wpInput} placeholder="Banque / IT" />
              </div>
              <div>
                <label className={wpLabel}>Lieu</label>
                <input value={location} onChange={(e) => setLocation(e.target.value)} className={wpInput} placeholder="Yaoundé" />
              </div>
              <div>
                <label className={wpLabel}>Expérience</label>
                <input value={experience} onChange={(e) => setExperience(e.target.value)} className={wpInput} placeholder="3-5 ans" />
              </div>
              <div>
                <label className={wpLabel}>Salaire</label>
                <input value={salary} onChange={(e) => setSalary(e.target.value)} className={wpInput} placeholder="Négociable" />
              </div>
              <div>
                <label className={wpLabel}>Date publication</label>
                <input type="date" value={publishDate} onChange={(e) => setPublishDate(e.target.value)} className={wpInput} />
              </div>
              <div>
                <label className={wpLabel}>Date limite</label>
                <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className={wpInput} />
              </div>
              <div>
                <label className={wpLabel}>Email candidatures</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={wpInput} placeholder="rh@..." />
              </div>
            </div>
          </Metabox>

          <Metabox title="Entreprise">
            <div className="space-y-3">
              <div>
                <label className={wpLabel}>Site web</label>
                <input value={website} onChange={(e) => setWebsite(e.target.value)} className={wpInput} placeholder="https://..." />
              </div>
              <div>
                <label className={wpLabel}>Logo entreprise</label>
                <MediaPicker
                  value={logoId ? { id: logoId, url: logoUrl, name: "" } : null}
                  onChange={(m) => { setLogoId(m?.id ?? null); setLogoUrl(m?.url ?? ""); }}
                  accept="image"
                  label="Médiathèque"
                />
              </div>
              <div>
                <label className={wpLabel}>Description entreprise</label>
                <textarea value={companyDesc} onChange={(e) => setCompanyDesc(e.target.value)} rows={3} className={wpInput} />
              </div>
            </div>
          </Metabox>
        </div>
      </div>
    </div>
  );
}
