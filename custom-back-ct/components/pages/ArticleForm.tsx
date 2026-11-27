"use client";
import { useState, useTransition, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, ChevronDown, Globe, ImageIcon, Pencil, Check, X as XIcon, Megaphone, AlertTriangle, ExternalLink } from "lucide-react";
import { slugify } from "@/lib/utils";
import { normalizeStrapiUrl } from "@/lib/mediaUrl";
import SearchSelect from "@/components/SearchSelect";
import GalleryButton from "@/components/GalleryButton";
import ImportButton from "@/components/ImportButton";
import RichTextEditor from "@/components/RichTextEditor";
import TagInput from "@/components/TagInput";
import { CampaignStatusBadge } from "@/components/pages/sponsored/CampaignStatusBadge";

import { SPONSORED_ARTICLES_CLIENT_ENABLED } from "@/lib/sponsoredFlags";
import ArticleBreakingConfigModal from "@/components/breaking/ArticleBreakingConfigModal";
import { BREAKING_PUSH_ENABLED } from "@/lib/breakingFlags";
import {
  configFromLinkedEntry,
  disableLinkedBreakingNews,
  type ArticleBreakingConfig,
  type LinkedBreakingNews,
  upsertArticleBreakingNews,
} from "@/lib/breaking/article-breaking";

interface Rubric   { documentId: string; title: string; slug: string; subRubrics?: string[] }
interface Author   { documentId: string; name: string }
interface Category { documentId: string; name: string }

interface Article {
  documentId: string;
  title?: string;
  subtitle?: string;
  description?: string;
  slug?: string;
  body?: string;
  readTime?: number;
  subRubric?: string;
  region?: string;
  publishedDate?: string | null;
  imageUrl?: string;
  imageCaption?: string;
  cover?: { id: number; url: string } | null;
  isPremium?: boolean;
  isBreaking?: boolean;
  isFeatured?: boolean;
  isHighlight?: boolean;
  isSponsored?: boolean;
  sponsoredBadgeActive?: boolean;
  isArchived?: boolean;
  publishedAt?: string | null;
  rubric?: { documentId: string };
  author?: { documentId: string };
  category?: { documentId: string };
  tags?: string[];
  sponsoredCampaign?: {
    documentId: string;
    status: string;
    startAt?: string | null;
    endAt?: string | null;
    sponsorshipModel?: string;
  } | null;
}

interface Props {
  article?: Article;
  rubrics: Rubric[];
  authors: Author[];
  categories: Category[];
  linkedBreakingNews?: LinkedBreakingNews | null;
  adminEmail?: string;
  onSuccess?: () => void;
}

const UID = "api::article.article";

const REGIONS = [
  "Adamaoua", "Centre", "Est", "Extrême-Nord", "Littoral",
  "Nord", "Nord-Ouest", "Ouest", "Sud", "Sud-Ouest",
] as const;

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

function CoverPreview({ coverPreview, imageUrl, onRemoveCover }: {
  coverPreview: string; imageUrl: string; onRemoveCover: () => void;
}) {
  const [imgError, setImgError] = useState(false);
  const src = coverPreview || imageUrl;

  if (!src) return null;

  return (
    <div className="space-y-2 mb-1">
      {imgError ? (
        <div className="w-full h-[150px] flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-red-200 bg-red-50 text-red-500 text-[12px]">
          <ImageIcon size={22} className="opacity-60" />
          <span>Impossible de charger l'aperçu</span>
          <span className="text-[10px] text-red-400 truncate max-w-[90%]">{src}</span>
        </div>
      ) : (
        <img
          src={src}
          alt="Aperçu couverture"
          className="w-full h-[150px] object-cover rounded-lg border border-gray-100"
          onError={() => setImgError(true)}
        />
      )}
      <button
        type="button"
        onClick={() => { setImgError(false); onRemoveCover(); }}
        className="text-[12px] text-gray-500 hover:text-red-600 hover:underline"
      >
        Supprimer cette image
      </button>
    </div>
  );
}

export default function ArticleForm({ article, rubrics, authors, categories, linkedBreakingNews, adminEmail, onSuccess }: Props) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [saving, setSaving]   = useState(false);
  const [error, setError]     = useState("");
  const [success, setSuccess] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const [title, setTitle]             = useState(article?.title ?? "");
  const [subtitle, setSubtitle]       = useState(article?.subtitle ?? "");
  const [description, setDescription] = useState(article?.description ?? "");
  const [slug, setSlug]               = useState(article?.slug ?? "");
  const [body, setBody]               = useState(article?.body ?? "");

  const [readTime, setReadTime]     = useState(String(article?.readTime ?? ""));
  const [subRubric, setSubRubric]   = useState(article?.subRubric || article?.region || "");
  const [region, setRegion]         = useState(article?.region ?? "");
  const [publishedDate, setPublishedDate] = useState(article?.publishedDate ? article.publishedDate.slice(0, 16) : "");
  const [rubricId, setRubricId]     = useState(article?.rubric?.documentId ?? "");
  const [authorId, setAuthorId]     = useState(article?.author?.documentId ?? "");
  const [categoryId, setCategoryId] = useState(article?.category?.documentId ?? "");
  const [tags, setTags]             = useState<string[]>(article?.tags ?? []);

  const isRegionsRubric = rubrics.find(r => r.documentId === rubricId)?.slug === "regions";

  const [imageUrl, setImageUrl]         = useState(article?.imageUrl ?? "");
  const [imageCaption, setImageCaption] = useState(article?.imageCaption ?? "");
  const [coverId, setCoverId]           = useState<number | null>(article?.cover?.id ?? null);
  const [coverPreview, setCoverPreview] = useState<string>(article?.cover?.url ?? "");
  const [uploading, setUploading]       = useState(false);

  const [isPremium, setIsPremium]     = useState(article?.isPremium ?? false);
  const [isBreaking, setIsBreaking]   = useState(article?.isBreaking ?? false);
  const [breakingConfig, setBreakingConfig] = useState<ArticleBreakingConfig>(() =>
    configFromLinkedEntry(linkedBreakingNews)
  );
  const [linkedBreakingId, setLinkedBreakingId] = useState(
    linkedBreakingNews?.documentId ?? ""
  );
  const [breakingModalOpen, setBreakingModalOpen] = useState(false);
  const [breakingModalMode, setBreakingModalMode] = useState<"activate" | "edit">("activate");
  const [breakingConfirmOpen, setBreakingConfirmOpen] = useState(false);
  const [isFeatured,   setIsFeatured]   = useState(article?.isFeatured   ?? false);
  const [isHighlight,  setIsHighlight]  = useState(article?.isHighlight  ?? false);
  const [highlightWarning, setHighlightWarning] = useState<string | null>(null);
  const [isSponsored,  setIsSponsored]  = useState(article?.isSponsored  ?? false);

  async function handleHighlightToggle(next: boolean) {
    if (!next) { setIsHighlight(false); setHighlightWarning(null); return; }
    setIsHighlight(true);
    try {
      const res = await fetch(
        `/api/strapi/collection-types/api::article.article?filters[isHighlight][$eq]=true&fields[0]=title&pagination[limit]=5`
      );
      const data = await res.json();
      const others = (data?.results ?? []).filter((a: any) => a.documentId !== article?.documentId);
      if (others.length > 0) {
        setHighlightWarning(
          `${others.length} autre(s) article(s) sont déjà mis en avant. La position principale dans le hero tourne aléatoirement entre tous les articles mis en avant.`
        );
      } else {
        setHighlightWarning(null);
      }
    } catch { setHighlightWarning(null); }
  }
  const [sponsoredBadgeActive, setSponsoredBadgeActive] = useState(article?.sponsoredBadgeActive ?? false);
  const [isArchived, setIsArchived]   = useState(article?.isArchived ?? false);

  const sponsoredCampaign = article?.sponsoredCampaign ?? null;
  const campaignDrivenBadge = sponsoredCampaign?.status === "active" || sponsoredCampaign?.status === "boost_ended";

  // publishedState est géré localement pour refléter immédiatement l'état après publish/unpublish
  const [publishedState, setPublishedState] = useState<boolean>(!!article?.publishedAt);
  const isPublished = publishedState;
  const isEditMode  = !!article?.documentId;

  const [editingSlug, setEditingSlug] = useState(false);
  const [slugDraft, setSlugDraft]     = useState("");

  function openSlugEdit() { setSlugDraft(slug || slugify(title)); setEditingSlug(true); }
  function saveSlugEdit() { setSlug(slugDraft.trim() || slugify(title)); setEditingSlug(false); }
  function cancelSlugEdit() { setEditingSlug(false); }

  function autoSlug() { if (!slug && title) setSlug(slugify(title)); }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true); setError("");
    try {
      const fd = new FormData(); fd.append("files", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      if (!res.ok) throw new Error("Erreur upload");
      const data = await res.json();
      const uploaded = Array.isArray(data) ? data[0] : data;
      setCoverId(uploaded.id);
      setCoverPreview(normalizeStrapiUrl(uploaded.url));
    } catch (err: unknown) { setError(err instanceof Error ? err.message : "Erreur upload image"); }
    finally { setUploading(false); if (fileRef.current) fileRef.current.value = ""; }
  }

  function removeCover() { setCoverId(null); setCoverPreview(""); setImageUrl(""); }

  function handleBreakingToggle(next: boolean) {
    if (next) {
      if (!isEditMode) {
        setError("Enregistrez l'article avant d'activer le breaking news");
        return;
      }
      setBreakingConfirmOpen(true);
      return;
    }
    setIsBreaking(false);
  }

  function openBreakingConfig() {
    if (!isEditMode) return;
    setBreakingModalMode("edit");
    setBreakingModalOpen(true);
  }

  async function confirmBreakingConfig(config: ArticleBreakingConfig) {
    setBreakingConfig(config);
    setIsBreaking(true);
    setBreakingModalOpen(false);

    if (isEditMode && article?.documentId) {
      setSaving(true);
      setError("");
      try {
        const id = await upsertArticleBreakingNews({
          articleDocumentId: article.documentId,
          articleTitle: title,
          coverId: coverId,
          config,
          existingDocumentId: linkedBreakingId || undefined,
          adminEmail,
        });
        setLinkedBreakingId(id);
        await fetch(`/api/strapi/collection-types/${UID}/${article.documentId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isBreaking: true }),
        });
        setSuccess("Configuration breaking news enregistrée");
        startTransition(() => router.refresh());
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Erreur breaking news");
        setIsBreaking(false);
      } finally {
        setSaving(false);
      }
    }
  }

  function cancelBreakingModal() {
    setBreakingModalOpen(false);
    if (breakingModalMode === "activate") {
      setIsBreaking(false);
    }
  }

  async function confirmBreakingActivation() {
    setBreakingConfirmOpen(false);
    await confirmBreakingConfig(breakingConfig);
  }

  async function syncBreakingNews(articleDocumentId: string) {
    if (isBreaking) {
      const id = await upsertArticleBreakingNews({
        articleDocumentId,
        articleTitle: title,
        coverId: coverId,
        config: breakingConfig,
        existingDocumentId: linkedBreakingId || undefined,
        adminEmail,
      });
      setLinkedBreakingId(id);
    } else if (linkedBreakingId) {
      await disableLinkedBreakingNews(linkedBreakingId);
    }
  }

  function buildPayload() {
    return {
      title, subtitle: subtitle || undefined, description: description || undefined,
      slug: slug || slugify(title), body: body || undefined,
      readTime: readTime ? parseInt(readTime) : undefined, subRubric: subRubric || undefined,
      region: (isRegionsRubric && subRubric) ? subRubric : undefined,
      publishedDate: publishedDate || undefined, imageUrl: imageUrl || undefined,
      imageCaption: imageCaption || undefined, cover: coverId ?? null,
      isPremium, isBreaking, isFeatured, isHighlight, isSponsored, sponsoredBadgeActive, isArchived,
      rubric: rubricId ? { connect: [{ documentId: rubricId }] } : undefined,
      author: authorId ? { connect: [{ documentId: authorId }] } : undefined,
      category: categoryId ? { connect: [{ documentId: categoryId }] } : undefined,
      tags: tags.filter(Boolean),
    };
  }

  async function save(publish = false) {
    if (!title) { setError("Le titre est obligatoire"); return; }
    if (isRegionsRubric && !subRubric) { setError("La région est obligatoire pour la rubrique Régions"); return; }
    setError(""); setSuccess(""); setSaving(true);
    try {
      const payload = buildPayload();
      const url = isEditMode ? `/api/strapi/collection-types/${UID}/${article!.documentId}` : `/api/strapi/collection-types/${UID}`;
      const method = isEditMode ? "PUT" : "POST";
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e?.error?.message ?? `Erreur de sauvegarde (${res.status})`); }
      const saved = await res.json();
      const savedId = saved?.data?.documentId ?? saved?.documentId ?? article?.documentId;
      if (savedId) {
        try {
          await syncBreakingNews(savedId);
        } catch (syncErr: unknown) {
          throw new Error(
            syncErr instanceof Error
              ? `Article enregistré, mais breaking news : ${syncErr.message}`
              : "Article enregistré, mais erreur breaking news"
          );
        }
      }
      if (publish && !isPublished && savedId) {
        const pubRes = await fetch(`/api/strapi/collection-types/${UID}/${savedId}/actions/publish`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
        if (!pubRes.ok) { const e = await pubRes.json().catch(() => ({})); throw new Error(e?.error?.message ?? `Erreur de publication (${pubRes.status})`); }
        setPublishedState(true); // Mettre à jour l'état local immédiatement
      }
      setSuccess(publish ? "Article enregistré et publié" : isEditMode ? "Modifications enregistrées" : "Article créé avec succès");
      if (onSuccess) onSuccess();
      else if (!isEditMode && savedId) startTransition(() => router.push(`/admin/articles/${savedId}/modifier`));
      // Ne pas rafraîchir après publication : le CM Strapi v5 retourne publishedAt=null pour le brouillon,
      // ce qui réinitialiserait publishedState à false et afficherait "Brouillon" à tort.
      // L'état local publishedState=true suffit. On rafraîchit uniquement pour les sauvegardes en brouillon.
      else if (!publish) startTransition(() => router.refresh());
    } catch (err: unknown) { setError(err instanceof Error ? err.message : "Erreur inconnue"); }
    finally { setSaving(false); }
  }

  async function unpublish() {
    if (!article?.documentId) return;
    setSaving(true); setError("");
    try {
      const res = await fetch(`/api/strapi/collection-types/${UID}/${article.documentId}/actions/unpublish`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e?.error?.message ?? `Erreur de dépublication (${res.status})`); }
      setPublishedState(false); // Mettre à jour l'état local immédiatement
      if (onSuccess) onSuccess(); else startTransition(() => router.refresh());
    } catch (err: unknown) { setError(err instanceof Error ? err.message : "Erreur inconnue"); }
    finally { setSaving(false); }
  }

  return (
    <div className="w-full">
      {/* Notices */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm rounded-lg mb-4">{error}</div>
      )}
      {success && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-3 text-sm rounded-lg mb-4">{success}</div>
      )}

      {/* Title */}
      <input value={title} onChange={(e) => setTitle(e.target.value)} onBlur={autoSlug} placeholder="Ajouter le titre"
        className="w-full text-[22px] font-normal text-[#1d2327] border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:border-gray-400 mb-1 bg-white transition-colors" />

      {/* Permalink */}
      <div className="flex items-center gap-1.5 text-[13px] text-gray-500 mb-5 px-1 flex-wrap">
        <span className="font-medium text-[#1d2327]">Permalien :</span>
        <span className="text-gray-400">{process.env.NEXT_PUBLIC_FRONT_URL ?? "https://ct.cm"}/article/</span>
        {editingSlug ? (
          <>
            <input
              autoFocus
              value={slugDraft}
              onChange={(e) => setSlugDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") saveSlugEdit(); if (e.key === "Escape") cancelSlugEdit(); }}
              className="font-mono text-[12px] text-[#1d2327] border border-ct-green rounded px-1.5 py-0.5 focus:outline-none bg-white min-w-[120px]"
            />
            <button type="button" onClick={saveSlugEdit} title="Enregistrer" className="text-ct-green hover:text-ct-green-deep transition-colors">
              <Check size={14} />
            </button>
            <button type="button" onClick={cancelSlugEdit} title="Annuler" className="text-gray-400 hover:text-gray-600 transition-colors">
              <XIcon size={14} />
            </button>
          </>
        ) : (
          <>
            <code className="font-mono text-[12px] text-[#1d2327]">{slug || "mon-article"}</code>
            <button type="button" onClick={openSlugEdit} title="Modifier le permalien" className="text-gray-400 hover:text-ct-green transition-colors ml-0.5">
              <Pencil size={12} />
            </button>
          </>
        )}
      </div>

      {/* Layout */}
      <div className="flex gap-5 items-start">
        {/* Main column */}
        <div className="flex-1 min-w-0 space-y-4">
          <input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="Sous-titre / chapô"
            className="w-full text-[15px] text-[#1d2327] border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:border-gray-400 bg-white transition-colors" />
          <RichTextEditor value={body} onChange={setBody} placeholder="Contenu de l'article..." />
          <div>
            <label className={wpLabel}>Description (extrait SEO)</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Résumé court (max 280 caractères)" rows={3} maxLength={280} className={wpInput} />
            <p className="text-[11px] text-gray-500 mt-1">{description.length}/280 caractères</p>
          </div>
        </div>

        {/* Sidebar */}
        <div className="w-[272px] shrink-0 space-y-3">
          <Metabox title="Publier">
            <div className="flex items-center justify-between py-1.5 border-b border-gray-100/60 text-[13px]">
              <span className="text-gray-500">Statut :</span>
              <div className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${isPublished ? "bg-emerald-500" : "bg-amber-400"}`} />
                <strong className="text-[#1d2327]">{isPublished ? "Publié" : "Brouillon"}</strong>
              </div>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-gray-100/60 text-[13px]">
              <span className="text-gray-500">Visibilité :</span>
              <strong className="text-[#1d2327] flex items-center gap-1"><Globe size={11} /> Publique</strong>
            </div>
            <div className="flex items-center justify-between py-1.5 text-[13px]">
              <span className="text-gray-500">{isPublished ? "Publié le :" : "Publier :"}</span>
              <strong className="text-[#1d2327]">{publishedDate ? new Date(publishedDate).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" }) : "Immédiatement"}</strong>
            </div>
            <div className="border-t border-gray-100 pt-2.5 mt-2.5 space-y-2">
              <div className="flex items-center justify-between">
                {isEditMode && <button type="button" className="text-[11px] text-gray-500 hover:text-red-600 hover:underline">Mettre à la corbeille</button>}
              </div>
              {!isPublished && (
                <button type="button" onClick={() => save(false)} disabled={saving}
                  className="w-full text-center px-3 py-2 text-[13px] font-medium bg-white border border-gray-200 rounded-lg text-[#1d2327] hover:bg-gray-50 transition-colors disabled:opacity-60">
                  Enregistrer le brouillon
                </button>
              )}
              <button type="button" onClick={() => save(!isPublished)} disabled={saving}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-[#1d2327] hover:bg-black text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-60">
                {saving && <Loader2 size={13} className="animate-spin" />}
                {isPublished ? "Mettre à jour" : "Publier"}
              </button>
              {isPublished && (
                <button type="button" onClick={unpublish} disabled={saving} className="w-full text-center text-[12px] text-gray-500 hover:text-red-600 hover:underline transition-colors disabled:opacity-60">
                  Dépublier
                </button>
              )}
            </div>
          </Metabox>

          <Metabox title="Options éditoriales">
            <div className="space-y-1">
              {/* Toggle Mise en avant (Hero) — séparé de À la une */}
              <div>
                <label className="flex items-center justify-between py-1.5 cursor-pointer group">
                  <div className="min-w-0">
                    <span className="text-[13px] text-[#1d2327] font-semibold">Mise en avant (Hero)</span>
                    <p className="text-[10px] text-gray-400 leading-tight mt-0.5">Article principal de la page d'accueil</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isHighlight}
                    onClick={() => handleHighlightToggle(!isHighlight)}
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 focus:outline-none ml-3 ${
                      isHighlight ? "bg-[#E8C21A]" : "bg-gray-200"
                    }`}
                  >
                    <span className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform duration-200 ${
                      isHighlight ? "translate-x-[18px]" : "translate-x-[3px]"
                    }`} />
                  </button>
                </label>
                {isHighlight && !isPublished && (
                  <div className="mx-0 mb-2 px-3 py-2 bg-red-50 border border-red-300 rounded-lg text-[11px] text-red-700 font-semibold leading-snug">
                    🚫 Cet article est en <strong>brouillon</strong>. Il n'apparaîtra en hero sur le site qu'après publication. Publiez-le pour qu'il s'affiche.
                  </div>
                )}
                {highlightWarning && isHighlight && isPublished && (
                  <div className="mx-0 mb-2 px-3 py-2 bg-amber-50 border border-amber-200 rounded-lg text-[11px] text-amber-700 font-medium leading-snug">
                    ⚠️ {highlightWarning}
                  </div>
                )}
              </div>
              {[
                { label: "À la une", value: isFeatured, onChange: setIsFeatured, disabled: false },
                {
                  label: "Premium",
                  value: isPremium,
                  onChange: setIsPremium,
                  disabled: isSponsored || !!sponsoredCampaign,
                  disabledTitle: "Un article sponsorisé ne peut pas être premium",
                },
                ...(!SPONSORED_ARTICLES_CLIENT_ENABLED ? [{ label: "Sponsorisé", value: isSponsored, onChange: setIsSponsored, disabled: false }] : []),
                { label: "Archivé", value: isArchived, onChange: setIsArchived, disabled: false },
              ].map(({ label, value, onChange, disabled, disabledTitle }) => (
                <label key={label} className={`flex items-center justify-between py-1.5 ${disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer group"}`} title={disabled ? disabledTitle : undefined}>
                  <span className="text-[13px] text-[#1d2327]">{label}</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={value}
                    disabled={disabled}
                    onClick={() => !disabled && onChange(!value)}
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 focus:outline-none ${
                      disabled ? "cursor-not-allowed" : ""
                    } ${value ? "bg-ct-green" : "bg-gray-200"}`}
                  >
                    <span className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform duration-200 ${
                      value ? "translate-x-[18px]" : "translate-x-[3px]"
                    }`} />
                  </button>
                </label>
              ))}

              <label className="flex items-center justify-between py-1.5 cursor-pointer group">
                <span className="text-[13px] text-[#1d2327]">Breaking News</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isBreaking}
                  onClick={() => handleBreakingToggle(!isBreaking)}
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 focus:outline-none ${
                    isBreaking ? "bg-ct-green" : "bg-gray-200"
                  }`}
                >
                  <span className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform duration-200 ${
                    isBreaking ? "translate-x-[18px]" : "translate-x-[3px]"
                  }`} />
                </button>
              </label>

              {isBreaking && isEditMode && (
                <button
                  type="button"
                  onClick={openBreakingConfig}
                  className="w-full mt-1 text-[12px] text-blue-700 hover:underline text-left pl-0.5"
                >
                  Configurer priorité et emplacements…
                </button>
              )}
              {isBreaking && !isEditMode && (
                <p className="text-[11px] text-gray-400 mt-1">
                  Enregistrez l&apos;article pour configurer le breaking news.
                </p>
              )}
            </div>
          </Metabox>

          {/* Modal confirmation activation Breaking News */}
          {breakingConfirmOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
              <div className="bg-white rounded-xl shadow-xl max-w-sm w-full">
                <div className="flex items-center gap-2 px-5 py-4 border-b border-gray-100">
                  <AlertTriangle size={18} className="text-red-500 shrink-0" />
                  <h3 className="font-semibold text-[#1d2327]">Activer Breaking News</h3>
                </div>
                <div className="px-5 py-4">
                  <p className="text-[13px] text-gray-600 mb-1">
                    Confirmer la mise en Breaking News de cet article ?
                  </p>
                  <p className="text-[12px] text-gray-400">
                    Il sera affiché en priorité sur le site immédiatement.
                  </p>
                </div>
                <div className="flex gap-2 px-5 py-4 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => { setBreakingConfirmOpen(false); }}
                    className="flex-1 px-4 py-2.5 text-[13px] border border-gray-200 rounded-lg hover:bg-gray-50"
                  >
                    Annuler
                  </button>
                  <button
                    type="button"
                    onClick={confirmBreakingActivation}
                    disabled={saving}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-[13px] bg-[#d63638] hover:bg-[#c42e30] text-white rounded-lg font-medium disabled:opacity-60"
                  >
                    {saving && <Loader2 size={14} className="animate-spin" />}
                    Confirmer
                  </button>
                </div>
              </div>
            </div>
          )}

          <ArticleBreakingConfigModal
            open={breakingModalOpen}
            articleTitle={title}
            articleSlug={slug || slugify(title)}
            coverPreview={coverPreview}
            initialConfig={breakingConfig}
            pushEnabled={BREAKING_PUSH_ENABLED}
            saving={saving}
            onConfirm={confirmBreakingConfig}
            onCancel={cancelBreakingModal}
          />

          {SPONSORED_ARTICLES_CLIENT_ENABLED && (
            <div className={isPremium ? "opacity-40 pointer-events-none select-none" : undefined} title={isPremium ? "Un article premium ne peut pas être sponsorisé" : undefined}>
            <Metabox title="Sponsoring" defaultOpen={true}>
              {isPremium ? (
                <p className="text-[13px] text-gray-400 flex items-center gap-2">
                  <Megaphone size={14} className="shrink-0" />
                  Non disponible — l'article est premium.
                </p>
              ) : !sponsoredCampaign ? (
                <div className="space-y-3">
                  <p className="text-[13px] text-gray-400 flex items-center gap-2">
                    <Megaphone size={14} className="shrink-0" />
                    Aucune campagne sponsoring liée.
                  </p>
                  {isEditMode && (
                    <Link
                      href={`/admin/articles-sponsorises/campagnes/nouveau?articleId=${article!.documentId}`}
                      className="flex items-center justify-center gap-1.5 w-full px-3 py-2 text-[13px] font-medium border border-ct-green text-ct-green rounded-lg hover:bg-emerald-50 transition-colors"
                    >
                      <Megaphone size={13} />
                      Sponsoriser cet article
                    </Link>
                  )}
                  {!isEditMode && (
                    <p className="text-[11px] text-gray-400">Enregistrez l'article d'abord pour configurer le sponsoring.</p>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] text-gray-500">Statut</span>
                    <CampaignStatusBadge status={sponsoredCampaign.status} />
                  </div>
                  {sponsoredCampaign.startAt && (
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] text-gray-500">Début</span>
                      <span className="text-[13px] text-[#1d2327] font-medium">
                        {new Date(sponsoredCampaign.startAt).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" })}
                      </span>
                    </div>
                  )}
                  {sponsoredCampaign.endAt && sponsoredCampaign.sponsorshipModel !== "evergreen" && (
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] text-gray-500">Fin</span>
                      <span className="text-[13px] text-[#1d2327] font-medium">
                        {new Date(sponsoredCampaign.endAt).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" })}
                      </span>
                    </div>
                  )}
                  {sponsoredCampaign.sponsorshipModel === "evergreen" && (
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] text-gray-500">Durée</span>
                      <span className="text-[13px] text-[#1d2327] font-medium">∞ permanent</span>
                    </div>
                  )}

                  <Link
                    href={`/admin/articles-sponsorises/campagnes/${sponsoredCampaign.documentId}`}
                    className="flex items-center justify-center gap-1.5 w-full px-3 py-2 text-[13px] font-medium border border-ct-green text-ct-green rounded-lg hover:bg-emerald-50 transition-colors"
                  >
                    <Megaphone size={13} />
                    Modifier le sponsoring
                  </Link>

                  {/* Override badge manuel */}
                  <div className="border-t border-gray-100 pt-3 space-y-2">
                    <label className="flex items-center justify-between cursor-pointer">
                      <span className="text-[13px] text-[#1d2327]">
                        Badge sponsorisé
                        <span className="ml-1 text-[11px] text-gray-400" title="Override manuel : laissez la campagne gérer ce paramètre automatiquement">ⓘ</span>
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={sponsoredBadgeActive}
                        onClick={() => setSponsoredBadgeActive(!sponsoredBadgeActive)}
                        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 focus:outline-none ${
                          sponsoredBadgeActive ? "bg-ct-green" : "bg-gray-200"
                        }`}
                      >
                        <span className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform duration-200 ${
                          sponsoredBadgeActive ? "translate-x-[18px]" : "translate-x-[3px]"
                        }`} />
                      </button>
                    </label>
                    {sponsoredBadgeActive !== campaignDrivenBadge && (
                      <div className="flex items-start gap-1.5 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-2">
                        <AlertTriangle size={12} className="text-amber-500 shrink-0 mt-0.5" />
                        <p className="text-[11px] text-amber-700">
                          Override actif : la valeur diffère de celle calculée par la campagne ({campaignDrivenBadge ? "activé" : "désactivé"}). Non recommandé.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </Metabox>
            </div>
          )}

          <Metabox title="Classement">
            <div className="space-y-3">
              <SearchSelect label="Rubrique" options={rubrics} value={rubricId} onChange={(v) => { setRubricId(v); setSubRubric(""); setRegion(""); }} labelKey="title" placeholder="Chercher une rubrique..." />
              {(() => {
                const selectedRubric = rubrics.find(r => r.documentId === rubricId);
                const subRubrics = selectedRubric?.subRubrics;
                const hasSubRubrics = Array.isArray(subRubrics) && subRubrics.length > 0;

                if (hasSubRubrics) {
                  return (
                    <div>
                      <label className={wpLabel}>
                        Sous-rubrique
                        {isRegionsRubric ? <span className="text-red-500"> *</span> : null}
                      </label>
                      <select
                        value={subRubric}
                        onChange={(e) => {
                          setSubRubric(e.target.value);
                          if (isRegionsRubric) setRegion(e.target.value);
                        }}
                        className={wpInput}
                        required={isRegionsRubric}
                      >
                        <option value="">— Sélectionner —</option>
                        {subRubrics.map((s: string) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  );
                }

                return (
                  <div>
                    <label className={wpLabel}>Sous-rubrique</label>
                    <input
                      value={subRubric}
                      onChange={(e) => setSubRubric(e.target.value)}
                      placeholder="Ex : Finances publiques"
                      className={wpInput}
                    />
                  </div>
                );
              })()}
              <SearchSelect label="Auteur" options={authors} value={authorId} onChange={setAuthorId} labelKey="name" placeholder="Chercher un auteur..." />
              <SearchSelect label="Catégorie" options={categories} value={categoryId} onChange={setCategoryId} labelKey="name" placeholder="Chercher une catégorie..." />
            </div>
          </Metabox>

          <Metabox title="Permalien & SEO" defaultOpen={false}>
            <div className="space-y-3">
              <div>
                <label className={wpLabel}>Slug (URL)</label>
                <input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="mon-article-exemple" className={`${wpInput} font-mono`} />
              </div>
              <div>
                <label className={wpLabel}>Temps de lecture (min)</label>
                <input type="number" min="1" value={readTime} onChange={(e) => setReadTime(e.target.value)} placeholder="5" className={wpInput} />
              </div>
              <div>
                <label className={wpLabel}>Date de publication</label>
                <input type="datetime-local" value={publishedDate} onChange={(e) => setPublishedDate(e.target.value)} className={wpInput} />
              </div>
            </div>
          </Metabox>

          <Metabox title="Tags" defaultOpen={false}>
            <TagInput value={tags} onChange={setTags} />
          </Metabox>

          <Metabox title="Image de couverture">
            {/* Aperçu : image galerie/upload OU image URL externe */}
            <CoverPreview
              coverPreview={coverPreview}
              imageUrl={imageUrl}
              onRemoveCover={removeCover}
            />

            {/* Boutons galerie / import — toujours visibles */}
            <div className="mt-3 flex items-center gap-3">
              <GalleryButton onSelect={(media) => { setCoverId(media.id); setCoverPreview(media.url); setImageUrl(""); }} />
              <span className="text-gray-300 text-[13px]">ou</span>
              <ImportButton onSuccess={(media) => { setCoverId(media.id); setCoverPreview(media.url); setImageUrl(""); }} onError={(err) => setError(err)} />
            </div>

            <div className="mt-3 space-y-2 border-t border-gray-100 pt-3">
              <div>
                <label className={wpLabel}>ou URL externe</label>
                <input
                  value={imageUrl}
                  onChange={(e) => { setImageUrl(e.target.value); if (e.target.value) { setCoverId(null); setCoverPreview(""); } }}
                  placeholder="https://exemple.cm/image.jpg"
                  className={wpInput}
                />
              </div>
              <div>
                <label className={wpLabel}>Légende</label>
                <input value={imageCaption} onChange={(e) => setImageCaption(e.target.value)} placeholder="Crédit photo" className={wpInput} />
              </div>
            </div>
          </Metabox>
        </div>
      </div>
    </div>
  );
}
