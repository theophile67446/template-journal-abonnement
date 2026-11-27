"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Save, Loader2, ChevronDown } from "lucide-react";

const UID = "api::legal-notice.legal-notice";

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

interface A {
  documentId: string;
  reference?: string;
  title?: string;
  noticeType?: string;
  companyName?: string;
  publishDate?: string;
  summary?: string;
  body?: string;
  isPublished?: boolean;
}

export default function AnnonceLegaleForm({ item, noticeTypes }: { item?: A; noticeTypes: { code: string; label: string }[] }) {
  const router = useRouter();
  const [, start] = useTransition();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [reference, setReference] = useState(item?.reference ?? "");
  const [title, setTitle] = useState(item?.title ?? "");
  const [noticeType, setNoticeType] = useState(item?.noticeType ?? (noticeTypes[0]?.code ?? ""));
  const [companyName, setCompanyName] = useState(item?.companyName ?? "");
  const [publishDate, setPublishDate] = useState(item?.publishDate?.slice(0, 10) ?? "");
  const [summary, setSummary] = useState(item?.summary ?? "");
  const [body, setBody] = useState(item?.body ?? "");
  const [isPublished, setIsPublished] = useState(item?.isPublished ?? true);

  const isEdit = !!item?.documentId;

  async function save() {
    if (!reference) { setError("La référence est obligatoire"); return; }
    if (!title) { setError("Le titre est obligatoire"); return; }
    if (!companyName) { setError("La raison sociale est obligatoire"); return; }
    if (!publishDate) { setError("La date de publication est obligatoire"); return; }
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
            reference,
            title,
            noticeType: noticeType || undefined,
            companyName,
            publishDate,
            summary: summary || undefined,
            body: body || undefined,
            isPublished,
          }),
        }
      );
      if (!res.ok) throw new Error((await res.json())?.error?.message ?? "Erreur");
      start(() => router.push("/admin/annonces-legales"));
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
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Titre de l'annonce légale"
        className="w-full text-[22px] font-normal text-[#1d2327] border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:border-gray-400 mb-1 bg-white transition-colors"
      />

      <div className="flex items-center gap-2 text-[13px] text-gray-500 mb-5 px-1 flex-wrap">
        <span className="font-medium">Référence :</span>
        <code className="bg-gray-50 border border-gray-100 px-1.5 py-0.5 rounded text-[12px] text-[#1d2327] font-mono">{reference || "AL-..."}</code>
      </div>

      <div className="flex gap-5 items-start">
        {/* Main */}
        <div className="flex-1 min-w-0 space-y-4">
          <div>
            <label className={wpLabel}>Résumé (extrait)</label>
            <textarea value={summary} onChange={(e) => setSummary(e.target.value)} rows={3} className={wpInput} placeholder="Résumé court de l'annonce…" />
          </div>
          <div>
            <label className={wpLabel}>Texte complet <span className="text-red-500">*</span></label>
            <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={10} className={wpInput} placeholder="Texte intégral de l'annonce légale..." />
          </div>
        </div>

        {/* Sidebar */}
        <div className="w-[272px] shrink-0 space-y-3">
          <Metabox title="Publier">
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-[13px] cursor-pointer">
                <input type="checkbox" className="w-4 h-4 accent-[#1d2327]" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} />
                Publiée (visible sur le site)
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

          <Metabox title="Informations">
            <div className="space-y-3">
              <div>
                <label className={wpLabel}>Type d'annonce</label>
                {noticeTypes.length > 0 ? (
                  <select value={noticeType} onChange={(e) => setNoticeType(e.target.value)} className={wpInput}>
                    {noticeTypes.map((t) => (
                      <option key={t.code} value={t.code}>{t.label}</option>
                    ))}
                  </select>
                ) : (
                  <input value={noticeType} onChange={(e) => setNoticeType(e.target.value)} className={wpInput} placeholder="Type..." />
                )}
              </div>
              <div>
                <label className={wpLabel}>Raison sociale <span className="text-red-500">*</span></label>
                <input value={companyName} onChange={(e) => setCompanyName(e.target.value)} className={wpInput} placeholder="SARL EXAMPLE..." />
              </div>
              <div>
                <label className={wpLabel}>Date de publication <span className="text-red-500">*</span></label>
                <input type="date" value={publishDate} onChange={(e) => setPublishDate(e.target.value)} className={wpInput} />
              </div>
            </div>
          </Metabox>
        </div>
      </div>
    </div>
  );
}
