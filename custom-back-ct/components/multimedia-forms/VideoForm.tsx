"use client";

import { useState } from "react";
import { ChevronDown, Save, Loader2, ImageIcon, X, CalendarDays, Clock, Globe, FolderOpen, Link, HardDriveUpload } from "lucide-react";
import GalleryButton from "@/components/GalleryButton";
import ImportButton from "@/components/ImportButton";
import TagInput from "@/components/TagInput";
import R2UploadZone from "@/components/R2UploadZone";

export interface MMItem {
  documentId: string;
  title?: string;
  type?: string;
  mediaUrl?: string;
  duration?: string;
  publishedDate?: string;
  sourceLabel?: string;
  category?: string;
  description?: string;
  tags?: string[] | null;
  isFeatured?: boolean;
  isPremium?: boolean;
  isActive?: boolean;
  thumbnailMedia?: { id: number; url: string } | null;
  galleryImages?: Array<{ id: number; url: string; caption?: string }> | null;
}

export interface VideoFormProps {
  item?: MMItem;
  onSave: (payload: Record<string, unknown>) => Promise<void>;
  saving: boolean;
}

const STRAPI = process.env.NEXT_PUBLIC_STRAPI_URL ?? "http://localhost:1337";

function getEmbedUrl(url: string): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtube.com")) {
      const v = u.searchParams.get("v");
      return v ? `https://www.youtube.com/embed/${v}` : null;
    }
    if (u.hostname.includes("youtu.be")) {
      const v = u.pathname.slice(1);
      return v ? `https://www.youtube.com/embed/${v}` : null;
    }
    if (u.hostname.includes("vimeo.com")) {
      const v = u.pathname.split("/").filter(Boolean).pop();
      return v ? `https://player.vimeo.com/video/${v}` : null;
    }
  } catch {
    return null;
  }
  return null;
}

function Metabox({
  title,
  children,
  defaultOpen = true,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-[0_1px_2px_rgba(0,0,0,.04)]">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center justify-between w-full px-4 py-3 border-b border-gray-100/80 text-[13px] font-semibold text-[#1d2327] hover:bg-gray-50/50 text-left transition-colors"
      >
        {title}
        <ChevronDown
          size={14}
          className={`text-gray-400 transition-transform ${open ? "" : "-rotate-90"}`}
        />
      </button>
      {open && <div className="p-4">{children}</div>}
    </div>
  );
}

function Switch({
  value,
  onChange,
  label,
}: {
  value: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <label className="flex items-center justify-between py-1.5 cursor-pointer">
      <span className="text-[13px] text-[#1d2327]">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={value}
        onClick={() => onChange(!value)}
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 focus:outline-none ${
          value ? "bg-[#0A8A43]" : "bg-gray-200"
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform duration-200 ${
            value ? "translate-x-[18px]" : "translate-x-[3px]"
          }`}
        />
      </button>
    </label>
  );
}

const wpInput =
  "w-full text-[13px] px-3 py-2 border border-gray-200 rounded-lg bg-white focus:border-gray-400 focus:outline-none transition-colors";
const wpLabel = "text-[13px] text-[#1d2327] font-medium mb-1.5 block";

export default function VideoForm({ item, onSave, saving }: VideoFormProps) {
  const [title, setTitle] = useState(item?.title ?? "");
  const [mediaUrl, setMediaUrl] = useState(item?.mediaUrl ?? "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [tags, setTags] = useState<string[]>(item?.tags ?? []);
  const [duration, setDuration] = useState(item?.duration ?? "");
  const [publishedDate, setPublishedDate] = useState(
    item?.publishedDate?.slice(0, 10) ?? ""
  );
  const [sourceLabel, setSourceLabel] = useState(item?.sourceLabel ?? "");
  const [category, setCategory] = useState(item?.category ?? "");
  const [isFeatured, setIsFeatured] = useState(item?.isFeatured ?? false);
  const [isPremium, setIsPremium] = useState(item?.isPremium ?? false);
  const [isActive, setIsActive] = useState(item?.isActive ?? true);

  // "url" = lien embed YouTube/Vimeo, "r2" = upload fichier vers Cloudflare R2
  const [mediaMode, setMediaMode] = useState<"url" | "r2">(() =>
    item?.mediaUrl?.includes(".r2.dev") ? "r2" : "url"
  );

  const [thumbId, setThumbId] = useState<number | null>(
    item?.thumbnailMedia?.id ?? null
  );
  const [thumbPreview, setThumbPreview] = useState<string>(() => {
    if (item?.thumbnailMedia?.url) {
      const u = item.thumbnailMedia.url;
      return u.startsWith("http") ? u : `${STRAPI}${u}`;
    }
    return "";
  });

  const embedUrl = getEmbedUrl(mediaUrl);

  function handleThumb(media: { id: number; url: string; name: string }) {
    setThumbId(media.id);
    setThumbPreview(media.url.startsWith("http") ? media.url : `${STRAPI}${media.url}`);
  }

  function removeThumb() {
    setThumbId(null);
    setThumbPreview("");
  }

  async function handleSubmit() {
    await onSave({
      title: title.trim(),
      type: "video",
      mediaUrl: mediaUrl.trim() || undefined,
      description: description.trim() || undefined,
      tags: tags.filter(Boolean),
      duration: duration.trim() || undefined,
      publishedDate: publishedDate || undefined,
      sourceLabel: sourceLabel.trim() || undefined,
      category: category.trim() || undefined,
      isFeatured,
      isPremium,
      isActive,
      thumbnailMedia: thumbId ?? null,
    });
  }

  return (
    <div className="flex gap-6 items-start w-full">
      {/* ── Colonne principale ── */}
      <div className="flex-1 min-w-0 space-y-4">
        {/* Titre */}
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Titre de la vidéo"
          className="w-full text-[22px] font-normal text-[#1d2327] border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:border-gray-400 bg-white transition-colors"
        />

        {/* Source vidéo */}
        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,.04)]">
          <div className="px-5 py-3 border-b border-gray-100">
            <h3 className="text-[13px] font-semibold text-[#1d2327]">Source vidéo</h3>
          </div>
          <div className="p-5 space-y-4">
            {/* Sélecteur de mode */}
            <div className="flex rounded-lg border border-gray-200 overflow-hidden text-[12px] font-medium">
              <button
                type="button"
                onClick={() => setMediaMode("url")}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 transition-colors ${
                  mediaMode === "url"
                    ? "bg-[#1d2327] text-white"
                    : "bg-white text-gray-500 hover:bg-gray-50"
                }`}
              >
                <Link size={12} /> URL externe
              </button>
              <button
                type="button"
                onClick={() => setMediaMode("r2")}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 transition-colors ${
                  mediaMode === "r2"
                    ? "bg-[#1d2327] text-white"
                    : "bg-white text-gray-500 hover:bg-gray-50"
                }`}
              >
                <HardDriveUpload size={12} /> Fichier local
              </button>
            </div>

            {mediaMode === "url" ? (
              <>
                <div>
                  <label className={wpLabel}>
                    Lien embed <span className="text-red-400">*</span>
                  </label>
                  <input
                    value={mediaUrl}
                    onChange={(e) => setMediaUrl(e.target.value)}
                    placeholder="https://youtube.com/watch?v=... ou https://vimeo.com/..."
                    className={wpInput}
                  />
                  <p className="text-[11px] text-gray-400 mt-1">
                    YouTube, Vimeo, ou lien direct CRTV. La prévisualisation s'affiche automatiquement.
                  </p>
                </div>

                {embedUrl ? (
                  <div className="rounded-xl overflow-hidden border border-gray-100 bg-black aspect-video">
                    <iframe
                      src={embedUrl}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      title="Prévisualisation vidéo"
                    />
                  </div>
                ) : mediaUrl ? (
                  <div className="rounded-xl border border-dashed border-amber-200 bg-amber-50 px-4 py-3 text-[12px] text-amber-700">
                    URL non reconnue comme embed YouTube/Vimeo — la vidéo sera lue via lecteur natif sur le front.
                  </div>
                ) : null}
              </>
            ) : (
              <R2UploadZone
                value={mediaUrl}
                onChange={setMediaUrl}
                accept="video/mp4,video/webm,video/ogg,video/quicktime,.mp4,.webm,.ogv,.mov"
                folder="videos"
                label="Choisir ou déposer un fichier vidéo"
                hint="MP4, WebM, OGV, MOV — qualité web recommandée"
              />
            )}
          </div>
        </div>

        {/* Description */}
        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,.04)]">
          <div className="px-5 py-3 border-b border-gray-100">
            <h3 className="text-[13px] font-semibold text-[#1d2327]">Description</h3>
          </div>
          <div className="p-5">
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              placeholder="Description courte de la vidéo, résumé du sujet..."
              className={`${wpInput} resize-none`}
            />
          </div>
        </div>

        {/* Tags */}
        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,.04)]">
          <div className="px-5 py-3 border-b border-gray-100">
            <h3 className="text-[13px] font-semibold text-[#1d2327]">Tags</h3>
          </div>
          <div className="p-5">
            <TagInput value={tags} onChange={setTags} />
          </div>
        </div>
      </div>

      {/* ── Sidebar ── */}
      <div className="w-[272px] shrink-0 space-y-3">
        {/* Publier */}
        <Metabox title="Publier">
          <div className="space-y-3">
            <Switch value={isActive} onChange={setIsActive} label="Actif (visible sur le site)" />
            <button
              type="button"
              onClick={handleSubmit}
              disabled={saving || !title.trim()}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-[#1d2327] hover:bg-black text-white rounded-lg text-[13px] font-medium transition-colors disabled:opacity-50"
            >
              {saving ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Save size={13} />
              )}
              {item?.documentId ? "Mettre à jour" : "Enregistrer"}
            </button>
          </div>
        </Metabox>

        {/* Options éditoriales */}
        <Metabox title="Options">
          <div className="divide-y divide-gray-50">
            <Switch value={isFeatured} onChange={setIsFeatured} label="En avant" />
            <Switch value={isPremium} onChange={setIsPremium} label="Premium" />
          </div>
        </Metabox>

        {/* Vignette */}
        <Metabox title="Vignette">
          <div className="space-y-3">
            {thumbPreview ? (
              <div className="space-y-2">
                <div className="aspect-video rounded-lg overflow-hidden border border-gray-100 bg-gray-50">
                  <img
                    src={thumbPreview}
                    alt="Vignette"
                    className="w-full h-full object-cover"
                  />
                </div>
                <button
                  type="button"
                  onClick={removeThumb}
                  className="flex items-center gap-1 text-[12px] text-gray-400 hover:text-red-500 transition-colors"
                >
                  <X size={11} />
                  Supprimer la vignette
                </button>
              </div>
            ) : (
              <div className="aspect-video rounded-lg border border-dashed border-gray-200 bg-gray-50 flex flex-col items-center justify-center gap-2 text-gray-300">
                <ImageIcon size={24} />
                <span className="text-[11px]">Aucune vignette</span>
              </div>
            )}
            <div className="flex items-center gap-3 pt-1">
              <GalleryButton onSelect={handleThumb} />
              <span className="text-gray-200 text-[11px]">|</span>
              <ImportButton
                onSuccess={handleThumb}
                onError={(e) => console.error(e)}
              />
            </div>
          </div>
        </Metabox>

        {/* Métadonnées */}
        <Metabox title="Métadonnées" defaultOpen={false}>
          <div className="space-y-3">
            <div>
              <label className={wpLabel}>
                <Clock size={11} className="inline mr-1" />
                Durée
              </label>
              <input
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="12:35"
                className={wpInput}
              />
            </div>
            <div>
              <label className={wpLabel}>
                <CalendarDays size={11} className="inline mr-1" />
                Date de publication
              </label>
              <input
                type="date"
                value={publishedDate}
                onChange={(e) => setPublishedDate(e.target.value)}
                className={wpInput}
              />
            </div>
            <div>
              <label className={wpLabel}>
                <Globe size={11} className="inline mr-1" />
                Source
              </label>
              <input
                value={sourceLabel}
                onChange={(e) => setSourceLabel(e.target.value)}
                placeholder="CRTV, YouTube..."
                className={wpInput}
              />
            </div>
            <div>
              <label className={wpLabel}>
                <FolderOpen size={11} className="inline mr-1" />
                Catégorie
              </label>
              <input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="JT, Reportage, Débat..."
                className={wpInput}
              />
            </div>
          </div>
        </Metabox>
      </div>
    </div>
  );
}
