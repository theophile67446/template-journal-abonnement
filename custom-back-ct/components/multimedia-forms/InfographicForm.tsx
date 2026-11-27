"use client";

/**
 * FORMAT PDF : Le schéma Strapi `thumbnailMedia` accepte uniquement allowedTypes: ["images"].
 * Les PDF ne sont pas supportés via ce champ. Pour les infographies en PDF, utiliser `mediaUrl`
 * (champ texte) avec un lien externe hébergé, ou faire une migration allowedTypes: ["files"].
 * ImportButton accepte image/* uniquement — pas de PDF côté upload direct.
 */

import { useState } from "react";
import {
  ChevronDown, Save, Loader2, ImageIcon, X,
  CalendarDays, Globe, FolderOpen, FileImage,
} from "lucide-react";
import GalleryButton from "@/components/GalleryButton";
import ImportButton from "@/components/ImportButton";
import TagInput from "@/components/TagInput";
import type { MMItem, VideoFormProps as FormProps } from "./VideoForm";

export type { MMItem };
export type InfographicFormProps = FormProps;

const STRAPI = process.env.NEXT_PUBLIC_STRAPI_URL ?? "http://localhost:1337";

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

export default function InfographicForm({ item, onSave, saving }: FormProps) {
  const [title, setTitle] = useState(item?.title ?? "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [tags, setTags] = useState<string[]>(item?.tags ?? []);
  const [publishedDate, setPublishedDate] = useState(
    item?.publishedDate?.slice(0, 10) ?? ""
  );
  const [sourceLabel, setSourceLabel] = useState(item?.sourceLabel ?? "");
  const [category, setCategory] = useState(item?.category ?? "");
  const [isFeatured, setIsFeatured] = useState(item?.isFeatured ?? false);
  const [isPremium, setIsPremium] = useState(item?.isPremium ?? false);
  const [isActive, setIsActive] = useState(item?.isActive ?? true);

  const [imageId, setImageId] = useState<number | null>(
    item?.thumbnailMedia?.id ?? null
  );
  const [imagePreview, setImagePreview] = useState<string>(() => {
    if (item?.thumbnailMedia?.url) {
      const u = item.thumbnailMedia.url;
      return u.startsWith("http") ? u : `${STRAPI}${u}`;
    }
    return "";
  });
  const [imageError, setImageError] = useState(false);

  function handleImage(media: { id: number; url: string; name: string }) {
    setImageId(media.id);
    setImagePreview(media.url.startsWith("http") ? media.url : `${STRAPI}${media.url}`);
    setImageError(false);
  }

  function removeImage() {
    setImageId(null);
    setImagePreview("");
    setImageError(false);
  }

  async function handleSubmit() {
    await onSave({
      title: title.trim(),
      type: "infographic",
      description: description.trim() || undefined,
      tags: tags.filter(Boolean),
      publishedDate: publishedDate || undefined,
      sourceLabel: sourceLabel.trim() || undefined,
      category: category.trim() || undefined,
      isFeatured,
      isPremium,
      isActive,
      thumbnailMedia: imageId ?? null,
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
          placeholder="Titre de l'infographie"
          className="w-full text-[22px] font-normal text-[#1d2327] border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:border-gray-400 bg-white transition-colors"
        />

        {/* Zone image principale — ratio libre */}
        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,.04)]">
          <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between">
            <div>
              <h3 className="text-[13px] font-semibold text-[#1d2327]">
                Image de l'infographie <span className="text-red-400">*</span>
              </h3>
              <p className="text-[11px] text-gray-400 mt-0.5">
                PNG, SVG, JPG haute résolution — ratio libre
              </p>
            </div>
            {imagePreview && (
              <button
                type="button"
                onClick={removeImage}
                className="flex items-center gap-1 text-[12px] text-gray-400 hover:text-red-500 transition-colors"
              >
                <X size={11} />
                Retirer
              </button>
            )}
          </div>

          <div className="p-5">
            {imagePreview ? (
              <div className="space-y-3">
                {/* Preview pleine largeur, ratio naturel de l'image */}
                <div className="w-full rounded-xl border border-gray-100 bg-gray-50 overflow-hidden flex items-center justify-center">
                  {imageError ? (
                    <div className="flex flex-col items-center gap-2 py-10 text-red-400 text-[12px]">
                      <ImageIcon size={28} className="opacity-50" />
                      <span>Impossible de charger l'aperçu</span>
                    </div>
                  ) : (
                    <img
                      src={imagePreview}
                      alt="Aperçu infographie"
                      className="w-full h-auto max-h-[600px] object-contain"
                      onError={() => setImageError(true)}
                    />
                  )}
                </div>

                {/* Note PDF */}
                <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg bg-violet-50 border border-violet-100 text-[11px] text-violet-700">
                  <FileImage size={13} className="shrink-0 mt-0.5" />
                  <span>
                    <strong>Format PDF :</strong> non supporté via upload direct (schéma Strapi limité aux images).
                    Hébergez le PDF et collez l'URL dans le champ <em>Source</em>, ou faites la migration{" "}
                    <code className="font-mono bg-violet-100 px-1 rounded">allowedTypes: ["files"]</code>.
                  </span>
                </div>

                {/* Boutons changer */}
                <div className="flex items-center gap-3 pt-1">
                  <span className="text-[12px] text-gray-400">Changer :</span>
                  <GalleryButton onSelect={handleImage} />
                  <span className="text-gray-200 text-[11px]">|</span>
                  <ImportButton
                    onSuccess={handleImage}
                    onError={(e) => console.error(e)}
                  />
                </div>
              </div>
            ) : (
              /* Zone vide — grande zone de drop visuelle */
              <div className="border-2 border-dashed border-gray-200 rounded-xl py-16 flex flex-col items-center gap-4 text-gray-300 hover:border-violet-200 hover:bg-violet-50/30 transition-colors group">
                <div className="w-14 h-14 rounded-2xl border-2 border-dashed border-gray-200 group-hover:border-violet-200 flex items-center justify-center transition-colors">
                  <ImageIcon size={26} className="group-hover:text-violet-300 transition-colors" />
                </div>
                <div className="text-center space-y-1">
                  <p className="text-[13px] font-medium text-gray-400 group-hover:text-violet-500 transition-colors">
                    Ajoutez l'infographie
                  </p>
                  <p className="text-[11px]">PNG, SVG, JPG · Ratio libre · Haute résolution recommandée</p>
                </div>
                <div className="flex items-center gap-3">
                  <GalleryButton onSelect={handleImage} />
                  <span className="text-gray-200 text-[11px]">|</span>
                  <ImportButton
                    onSuccess={handleImage}
                    onError={(e) => console.error(e)}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Description */}
        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,.04)]">
          <div className="px-5 py-3 border-b border-gray-100">
            <h3 className="text-[13px] font-semibold text-[#1d2327]">Description / Contexte</h3>
          </div>
          <div className="p-5">
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Explication de l'infographie, méthodologie, sources des données..."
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

        {/* Options */}
        <Metabox title="Options">
          <div className="divide-y divide-gray-50">
            <Switch value={isFeatured} onChange={setIsFeatured} label="En avant" />
            <Switch value={isPremium} onChange={setIsPremium} label="Premium" />
          </div>
        </Metabox>

        {/* Métadonnées */}
        <Metabox title="Métadonnées" defaultOpen={false}>
          <div className="space-y-3">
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
                Auteur / Source
              </label>
              <input
                value={sourceLabel}
                onChange={(e) => setSourceLabel(e.target.value)}
                placeholder="Ex : Rédaction CT, AFP Infographies..."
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
                placeholder="Économie, Santé, Élections..."
                className={wpInput}
              />
            </div>
          </div>
        </Metabox>
      </div>
    </div>
  );
}
