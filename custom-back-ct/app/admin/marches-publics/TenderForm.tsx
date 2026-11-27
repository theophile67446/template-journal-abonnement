"use client";

import { useState, useTransition, useRef } from "react";
import { useRouter } from "next/navigation";
import { Save, Loader2, Upload, X, FileText, ChevronDown } from "lucide-react";

const UID = "api::tender.tender";
const STATUSES = ["ouvert", "en-evaluation", "attribue", "clos"] as const;
type Status = typeof STATUSES[number];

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

const statusLabel: Record<Status, string> = {
  ouvert: "Ouvert",
  "en-evaluation": "En évaluation",
  attribue: "Attribué",
  clos: "Clôturé",
};

interface T {
  documentId: string;
  title?: string;
  reference?: string;
  issuer?: string;
  sector?: string;
  location?: string;
  description?: string;
  publishDate?: string;
  deadline?: string;
  estimatedAmount?: string;
  documentsUrl?: string;
  contactEmail?: string;
  document?: { id: number; url: string; name: string } | null;
  status?: Status;
  isActive?: boolean;
  isPremium?: boolean;
}

export default function TenderForm({ item }: { item?: T }) {
  const router = useRouter();
  const [, start] = useTransition();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState(item?.title ?? "");
  const [reference, setReference] = useState(item?.reference ?? "");
  const [issuer, setIssuer] = useState(item?.issuer ?? "");
  const [sector, setSector] = useState(item?.sector ?? "");
  const [location, setLocation] = useState(item?.location ?? "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [publishDate, setPublishDate] = useState(item?.publishDate?.slice(0, 10) ?? "");
  const [deadline, setDeadline] = useState(item?.deadline?.slice(0, 10) ?? "");
  const [estimatedAmount, setEstimatedAmount] = useState(item?.estimatedAmount ?? "");
  const [documentsUrl, setDocumentsUrl] = useState(item?.documentsUrl ?? "");
  const [contactEmail, setContactEmail] = useState(item?.contactEmail ?? "");
  const [status, setStatus] = useState<Status>(item?.status ?? "ouvert");
  const [isPremium, setIsPremium] = useState(item?.isPremium ?? false);

  // PDF upload
  const [documentId, setDocumentId] = useState<number | null>(item?.document?.id ?? null);
  const [documentName, setDocumentName] = useState<string>(item?.document?.name ?? "");
  const [uploading, setUploading] = useState(false);

  const isEdit = !!item?.documentId;

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("files", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      if (!res.ok) throw new Error("Erreur upload");
      const [uploaded] = await res.json();
      setDocumentId(uploaded.id);
      setDocumentName(uploaded.name || file.name);
    } catch {
      setError("Erreur lors de l'upload du dossier PDF");
    } finally {
      setUploading(false);
    }
  }

  async function save() {
    if (!title) { setError("Le titre est obligatoire"); return; }
    if (!reference) { setError("La référence est obligatoire"); return; }
    setError(""); setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        title,
        reference,
        issuer: issuer || undefined,
        sector: sector || undefined,
        location: location || undefined,
        description: description || undefined,
        publishDate: publishDate || undefined,
        deadline: deadline || undefined,
        estimatedAmount: estimatedAmount || undefined,
        documentsUrl: documentsUrl || undefined,
        contactEmail: contactEmail || undefined,
        status,
        isActive: status === "ouvert" || status === "en-evaluation",
        isPremium,
      };
      if (documentId) payload.document = documentId;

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
      start(() => router.push("/admin/marches-publics"));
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
        placeholder="Titre de l'appel d'offres / marché public"
        className="w-full text-[22px] font-normal text-[#1d2327] border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:border-gray-400 mb-1 bg-white transition-colors"
      />

      <div className="flex items-center gap-2 text-[13px] text-gray-500 mb-5 px-1 flex-wrap">
        <span className="font-medium">Référence :</span>
        <code className="bg-gray-50 border border-gray-100 px-1.5 py-0.5 rounded text-[12px] text-[#1d2327] font-mono">{reference || "AO-..."}</code>
      </div>

      <div className="flex gap-5 items-start">
        {/* Main column */}
        <div className="flex-1 min-w-0 space-y-4">
          <div>
            <label className={wpLabel}>Description / Objet du marché</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={5} className={wpInput} placeholder="Détails sur le marché, conditions de participation…" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={wpLabel}>URL dossier externe</label>
              <input value={documentsUrl} onChange={(e) => setDocumentsUrl(e.target.value)} className={wpInput} placeholder="https://…" />
            </div>
            <div>
              <label className={wpLabel}>Email de contact</label>
              <input type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} className={wpInput} placeholder="dpm@mtp.cm" />
            </div>
          </div>

          {/* PDF Upload */}
          <div>
            <label className={wpLabel}>Dossier PDF à télécharger</label>
            <input ref={fileRef} type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={handleFileChange} />
            {documentId && documentName ? (
              <div className="flex items-center gap-3 px-3 py-2.5 border border-gray-100 rounded-lg bg-gray-50 text-sm">
                <FileText size={15} className="text-gray-500 shrink-0" />
                <span className="flex-1 truncate text-[#1d2327]">{documentName}</span>
                <button
                  type="button"
                  onClick={() => { setDocumentId(null); setDocumentName(""); }}
                  className="text-gray-500 hover:text-red-600 transition-colors"
                >
                  <X size={13} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="flex items-center gap-2 px-3 py-2.5 border border-dashed border-gray-100 rounded-lg text-sm text-gray-500 hover:border-gray-400 hover:text-[#1d2327] transition-colors disabled:opacity-50 w-full justify-center"
              >
                {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                {uploading ? "Upload en cours…" : "Choisir un fichier PDF / Word"}
              </button>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="w-[272px] shrink-0 space-y-3">
          <Metabox title="Publier">
            <div className="space-y-3">
              <div>
                <label className={wpLabel}>Statut</label>
                <select value={status} onChange={(e) => setStatus(e.target.value as Status)} className={wpInput}>
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{statusLabel[s]}</option>
                  ))}
                </select>
              </div>
              <label className="flex items-center gap-2 text-[13px] cursor-pointer">
                <input type="checkbox" className="w-4 h-4 accent-[#1d2327]" checked={isPremium} onChange={(e) => setIsPremium(e.target.checked)} />
                Accès réservé aux abonnés (premium)
              </label>
            </div>
            <div className="border-t border-gray-100 pt-3 mt-3 space-y-2">
              <button type="button" onClick={() => router.back()} className="w-full px-4 py-2 border border-gray-200 rounded-lg text-sm hover:bg-gray-50 text-[#1d2327]">
                Annuler
              </button>
              <button
                type="button"
                onClick={save}
                disabled={saving || uploading}
                className="w-full flex items-center justify-center gap-2 px-5 py-2 bg-[#1d2327] hover:bg-black text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-60"
              >
                {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                Enregistrer
              </button>
            </div>
          </Metabox>

          <Metabox title="Détails du marché">
            <div className="space-y-3">
              <div>
                <label className={wpLabel}>Référence <span className="text-red-500">*</span></label>
                <input value={reference} onChange={(e) => setReference(e.target.value)} className={wpInput} placeholder="MINPOSTEL/2025/001" />
              </div>
              <div>
                <label className={wpLabel}>Autorité contractante</label>
                <input value={issuer} onChange={(e) => setIssuer(e.target.value)} className={wpInput} placeholder="Ministère des Travaux Publics" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={wpLabel}>Secteur</label>
                  <input value={sector} onChange={(e) => setSector(e.target.value)} className={wpInput} placeholder="Travaux..." />
                </div>
                <div>
                  <label className={wpLabel}>Localisation</label>
                  <input value={location} onChange={(e) => setLocation(e.target.value)} className={wpInput} placeholder="Yaoundé..." />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={wpLabel}>Date publication</label>
                  <input type="date" value={publishDate} onChange={(e) => setPublishDate(e.target.value)} className={wpInput} />
                </div>
                <div>
                  <label className={wpLabel}>Date limite</label>
                  <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className={wpInput} />
                </div>
              </div>
              <div>
                <label className={wpLabel}>Montant estimatif</label>
                <input value={estimatedAmount} onChange={(e) => setEstimatedAmount(e.target.value)} className={wpInput} placeholder="50 000 000 FCFA" />
              </div>
            </div>
          </Metabox>
        </div>
      </div>
    </div>
  );
}
