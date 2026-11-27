"use client";

import { useState, useRef } from "react";
import {
  ChevronDown, Save, Loader2, ImageIcon, X,
  CalendarDays, Globe, FolderOpen, GripVertical, Plus, AlertCircle, CheckCircle2,
} from "lucide-react";
import GalleryButton from "@/components/GalleryButton";
import ImportButton from "@/components/ImportButton";
import TagInput from "@/components/TagInput";
import type { MMItem, VideoFormProps as FormProps } from "./VideoForm";

export type { MMItem };
export type GalleryFormProps = FormProps;

const STRAPI = process.env.NEXT_PUBLIC_STRAPI_URL ?? "http://localhost:1337";

const GALLERY_CATEGORIES = [
  "Politique",
  "Économie",
  "Société",
  "Sport",
  "Culture",
  "Environnement",
  "Sécurité",
  "Éducation",
  "Santé",
  "Diplomatie",
  "Événement",
  "Reportage",
  "Portrait",
  "Cérémonie",
];

interface GalleryImage {
  id: number;
  url: string;
  caption: string;
}

function initImages(item: MMItem | undefined): GalleryImage[] {
  if (item?.galleryImages && item.galleryImages.length > 0) {
    return item.galleryImages.map((img) => ({
      id: img.id,
      url: img.url.startsWith("http") ? img.url : `${STRAPI}${img.url}`,
      caption: img.caption ?? "",
    }));
  }
  if (!item?.tags) return [];
  const marker = item.tags.find((t) => t.startsWith("__gallery__"));
  if (!marker) return [];
  try {
    return JSON.parse(marker.slice("__gallery__".length)) as GalleryImage[];
  } catch {
    return [];
  }
}

function Metabox({
  title, children, defaultOpen = true,
}: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-[0_1px_2px_rgba(0,0,0,.04)]">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center justify-between w-full px-4 py-3 border-b border-gray-100/80 text-[13px] font-semibold text-[#1d2327] hover:bg-gray-50/50 text-left transition-colors"
      >
        {title}
        <ChevronDown size={14} className={`text-gray-400 transition-transform ${open ? "" : "-rotate-90"}`} />
      </button>
      {open && <div className="p-4">{children}</div>}
    </div>
  );
}

function Switch({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex items-center justify-between py-1.5 cursor-pointer">
      <span className="text-[13px] text-[#1d2327]">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={value}
        onClick={() => onChange(!value)}
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 focus:outline-none ${value ? "bg-[#0A8A43]" : "bg-gray-200"}`}
      >
        <span className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform duration-200 ${value ? "translate-x-[18px]" : "translate-x-[3px]"}`} />
      </button>
    </label>
  );
}

const wpInput = "w-full text-[13px] px-3 py-2 border border-gray-200 rounded-lg bg-white focus:border-gray-400 focus:outline-none transition-colors";
const wpLabel = "text-[13px] text-[#1d2327] font-medium mb-1.5 block";

export default function GalleryForm({ item, onSave, saving }: FormProps) {
  const [title, setTitle] = useState(item?.title ?? "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [tags, setTags] = useState<string[]>(() => (item?.tags ?? []).filter((t) => !t.startsWith("__gallery__")));
  const [images, setImages] = useState<GalleryImage[]>(() => initImages(item));
  const [publishedDate, setPublishedDate] = useState(item?.publishedDate?.slice(0, 10) ?? "");
  const [sourceLabel, setSourceLabel] = useState(item?.sourceLabel ?? "");
  const [category, setCategory] = useState(item?.category ?? "");
  const [showCatDropdown, setShowCatDropdown] = useState(false);
  const [isFeatured, setIsFeatured] = useState(item?.isFeatured ?? false);
  const [isPremium, setIsPremium] = useState(item?.isPremium ?? false);
  const [isActive, setIsActive] = useState(item?.isActive ?? true);
  const [formError, setFormError] = useState("");

  // Drag-and-drop state
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const [dragOverId, setDragOverId] = useState<number | null>(null);

  const firstThumbId = useRef<number | null>(item?.thumbnailMedia?.id ?? null);

  // ── Image management ──────────────────────────────────────────

  function addImage(media: { id: number; url: string; name: string }) {
    const url = media.url.startsWith("http") ? media.url : `${STRAPI}${media.url}`;
    setImages((prev) => {
      if (prev.some((img) => img.id === media.id)) return prev;
      if (prev.length === 0) firstThumbId.current = media.id;
      return [...prev, { id: media.id, url, caption: "" }];
    });
  }

  function removeImage(id: number) {
    setImages((prev) => {
      const next = prev.filter((img) => img.id !== id);
      firstThumbId.current = next.length > 0 ? next[0].id : null;
      return next;
    });
  }

  function updateCaption(id: number, caption: string) {
    setImages((prev) => prev.map((img) => (img.id === id ? { ...img, caption } : img)));
  }

  // ── Drag and drop ─────────────────────────────────────────────

  function handleDragStart(e: React.DragEvent, id: number) {
    setDraggingId(id);
    e.dataTransfer.effectAllowed = "move";
  }

  function handleDragOver(e: React.DragEvent, id: number) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (id !== draggingId) setDragOverId(id);
  }

  function handleDrop(e: React.DragEvent, targetId: number) {
    e.preventDefault();
    if (draggingId === null || draggingId === targetId) return;
    setImages((prev) => {
      const next = [...prev];
      const fromIdx = next.findIndex((i) => i.id === draggingId);
      const toIdx = next.findIndex((i) => i.id === targetId);
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      firstThumbId.current = next[0].id;
      return next;
    });
    setDraggingId(null);
    setDragOverId(null);
  }

  function handleDragEnd() {
    setDraggingId(null);
    setDragOverId(null);
  }

  // ── Submit ────────────────────────────────────────────────────

  async function handleSubmit() {
    if (images.length === 0) {
      setFormError("Au moins une image est requise pour une galerie.");
      return;
    }
    setFormError("");
    await onSave({
      title: title.trim(),
      type: "gallery",
      description: description.trim() || undefined,
      publishedDate: publishedDate || undefined,
      sourceLabel: sourceLabel.trim() || undefined,
      category: category.trim() || undefined,
      isFeatured,
      isPremium,
      isActive,
      thumbnailMedia: firstThumbId.current ?? null,
      galleryImages: images.map((img) => img.id),
      tags: tags.length > 0 ? tags : null,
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
          placeholder="Titre de la galerie photo"
          className="w-full text-[22px] font-normal text-[#1d2327] border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:border-gray-400 bg-white transition-colors"
        />

        {/* Zone images */}
        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,.04)]">
          <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-[13px] font-semibold text-[#1d2327]">
                Photos de la galerie <span className="text-red-400">*</span>
              </h3>
              <p className="text-[11px] text-gray-400 mt-0.5">
                {images.length === 0
                  ? "Aucune photo — glissez pour réordonner"
                  : `${images.length} photo${images.length > 1 ? "s" : ""} · Glissez pour réordonner · La 1ère est la vignette`}
              </p>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <GalleryButton onSelect={addImage} />
              <ImportButton onSuccess={addImage} onError={(e) => console.error(e)} />
            </div>
          </div>

          <div className="p-5">
            {formError && (
              <div className="mb-4 flex items-center gap-2 px-4 py-2.5 rounded-lg bg-red-50 border border-red-100 text-[13px] text-red-600">
                <AlertCircle size={14} className="shrink-0" />
                {formError}
              </div>
            )}

            {images.length === 0 ? (
              /* Empty state */
              <div className="border-2 border-dashed border-gray-200 rounded-xl py-14 flex flex-col items-center gap-4 text-gray-300">
                <ImageIcon size={36} />
                <div className="text-center">
                  <p className="text-[13px] font-medium text-gray-400">Aucune photo pour l'instant</p>
                  <p className="text-[11px] text-gray-300 mt-0.5">Ajoutez depuis la médiathèque ou importez depuis votre appareil</p>
                </div>
                <div className="flex items-center gap-3 mt-1">
                  <GalleryButton onSelect={addImage} />
                  <span className="text-gray-200 text-[11px]">|</span>
                  <ImportButton onSuccess={addImage} onError={(e) => console.error(e)} />
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {images.map((img, index) => (
                  <div
                    key={img.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, img.id)}
                    onDragOver={(e) => handleDragOver(e, img.id)}
                    onDrop={(e) => handleDrop(e, img.id)}
                    onDragEnd={handleDragEnd}
                    className={`flex items-start gap-3 p-2.5 rounded-xl border transition-all ${
                      draggingId === img.id
                        ? "opacity-40 border-dashed border-gray-300 bg-gray-50"
                        : dragOverId === img.id
                          ? "border-[#0A8A43] bg-emerald-50/40"
                          : "border-gray-100 bg-white hover:border-gray-200"
                    }`}
                  >
                    {/* Drag handle */}
                    <div className="flex flex-col items-center gap-1 pt-2 cursor-grab active:cursor-grabbing text-gray-300 hover:text-gray-500 transition-colors flex-shrink-0">
                      <GripVertical size={16} />
                    </div>

                    {/* Miniature */}
                    <div className="relative flex-shrink-0">
                      <div className="w-20 h-16 rounded-lg overflow-hidden bg-gray-100 border border-gray-100">
                        <img
                          src={img.url}
                          alt={img.caption || `Photo ${index + 1}`}
                          className="w-full h-full object-cover"
                          draggable={false}
                        />
                      </div>
                      {/* Badge vignette / numéro */}
                      <span className={`absolute -top-1.5 -left-1.5 text-[9px] font-bold px-1.5 py-0.5 rounded-md ${
                        index === 0
                          ? "bg-[#1d2327] text-white"
                          : "bg-gray-200 text-gray-500"
                      }`}>
                        {index === 0 ? "Vignette" : `#${index + 1}`}
                      </span>
                    </div>

                    {/* Légende */}
                    <div className="flex-1 min-w-0">
                      <input
                        value={img.caption}
                        onChange={(e) => updateCaption(img.id, e.target.value)}
                        placeholder="Légende de la photo (optionnel)…"
                        className="w-full text-[12px] px-3 py-2 border border-gray-200 rounded-lg bg-white focus:border-gray-400 focus:outline-none transition-colors"
                      />
                      {img.caption && (
                        <div className="flex items-center gap-1 mt-1 text-[11px] text-emerald-600">
                          <CheckCircle2 size={10} />
                          <span>Légende définie</span>
                        </div>
                      )}
                    </div>

                    {/* Supprimer */}
                    <button
                      type="button"
                      onClick={() => removeImage(img.id)}
                      className="flex-shrink-0 mt-1 w-7 h-7 rounded-lg bg-gray-100 hover:bg-red-50 hover:text-red-500 text-gray-400 flex items-center justify-center transition-colors"
                      title="Supprimer"
                    >
                      <X size={13} />
                    </button>
                  </div>
                ))}

                {/* Bouton d'ajout en bas */}
                <div className="flex items-center gap-3 pt-3 border-t border-gray-100">
                  <Plus size={13} className="text-gray-400" />
                  <span className="text-[12px] text-gray-400">Ajouter d'autres photos :</span>
                  <GalleryButton onSelect={addImage} />
                  <ImportButton onSuccess={addImage} onError={(e) => console.error(e)} />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Description / Contexte */}
        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,.04)]">
          <div className="px-5 py-3 border-b border-gray-100">
            <h3 className="text-[13px] font-semibold text-[#1d2327]">Contexte & description</h3>
          </div>
          <div className="p-5">
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Contexte du reportage photo, lieu de prise de vue, événement couvert…"
              className={`${wpInput} resize-none`}
            />
          </div>
        </div>

        {/* Tags */}
        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,.04)]">
          <div className="px-5 py-3 border-b border-gray-100">
            <h3 className="text-[13px] font-semibold text-[#1d2327]">Mots-clés</h3>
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
              {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
              {item?.documentId ? "Mettre à jour" : "Enregistrer"}
            </button>
            {images.length > 0 && (
              <p className="text-[11px] text-gray-400 text-center">
                {images.length} photo{images.length > 1 ? "s" : ""} · {images.filter((i) => i.caption).length} légende{images.filter((i) => i.caption).length !== 1 ? "s" : ""}
              </p>
            )}
          </div>
        </Metabox>

        {/* Options */}
        <Metabox title="Options éditoriales">
          <div className="divide-y divide-gray-50">
            <Switch value={isFeatured} onChange={setIsFeatured} label="En avant (À la une)" />
            <Switch value={isPremium} onChange={setIsPremium} label="Abonnés uniquement" />
          </div>
        </Metabox>

        {/* Informations */}
        <Metabox title="Informations">
          <div className="space-y-3">
            {/* Catégorie avec suggestions */}
            <div className="relative">
              <label className={wpLabel}>
                <FolderOpen size={11} className="inline mr-1" />
                Thématique
              </label>
              <input
                value={category}
                onChange={(e) => { setCategory(e.target.value); setShowCatDropdown(true); }}
                onFocus={() => setShowCatDropdown(true)}
                onBlur={() => setTimeout(() => setShowCatDropdown(false), 150)}
                placeholder="Ex : Politique, Sport, Société…"
                className={wpInput}
              />
              {showCatDropdown && (
                <div className="absolute left-0 right-0 top-full mt-1 z-30 bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden max-h-52 overflow-y-auto">
                  {GALLERY_CATEGORIES
                    .filter((c) => c.toLowerCase().includes(category.toLowerCase()))
                    .map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onMouseDown={() => { setCategory(cat); setShowCatDropdown(false); }}
                        className="w-full text-left px-3 py-2 text-[12px] text-[#1d2327] hover:bg-gray-50 transition-colors"
                      >
                        {cat}
                      </button>
                    ))}
                </div>
              )}
            </div>

            <div>
              <label className={wpLabel}>
                <Globe size={11} className="inline mr-1" />
                Photographe / Source
              </label>
              <input
                value={sourceLabel}
                onChange={(e) => setSourceLabel(e.target.value)}
                placeholder="Ex : Jean Fotso / AFP / CT"
                className={wpInput}
              />
            </div>

            <div>
              <label className={wpLabel}>
                <CalendarDays size={11} className="inline mr-1" />
                Date du reportage
              </label>
              <input
                type="date"
                value={publishedDate}
                onChange={(e) => setPublishedDate(e.target.value)}
                className={wpInput}
              />
            </div>
          </div>
        </Metabox>

        {/* Aperçu vignette */}
        {images.length > 0 && (
          <Metabox title="Vignette (1ère photo)" defaultOpen={false}>
            <div className="space-y-2">
              <div className="aspect-video rounded-lg overflow-hidden border border-gray-100 bg-gray-50">
                <img
                  src={images[0].url}
                  alt="Vignette"
                  className="w-full h-full object-cover"
                />
              </div>
              <p className="text-[11px] text-gray-400 text-center">
                Réordonnez les photos pour changer la vignette
              </p>
            </div>
          </Metabox>
        )}
      </div>
    </div>
  );
}
