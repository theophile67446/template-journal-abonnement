"use client";

/**
 * FALLBACK STATUT : Le schéma Strapi ne contient pas `streamStatus`.
 * Le statut (upcoming | live | ended) est stocké dans `category` avec le préfixe "__status__".
 * `isActive` reste toujours true pour que le live soit visible.
 * Dès que la migration `streamStatus: enumeration(upcoming, live, ended)` est faite,
 * remplacer buildCategoryValue/parseStatus par un champ direct dans le payload.
 */

import { useState } from "react";
import {
  ChevronDown, Save, Loader2, ImageIcon, X,
  CalendarDays, Clock, Globe, FolderOpen, Radio, RotateCcw,
} from "lucide-react";
import GalleryButton from "@/components/GalleryButton";
import ImportButton from "@/components/ImportButton";
import TagInput from "@/components/TagInput";
import type { MMItem, VideoFormProps as FormProps } from "./VideoForm";

export type { MMItem };
export type LiveFormProps = FormProps;

type LiveStatus = "upcoming" | "live" | "ended";

const STRAPI = process.env.NEXT_PUBLIC_STRAPI_URL ?? "http://localhost:1337";

const STATUS_META: Record<
  LiveStatus,
  { label: string; description: string; color: string; bg: string; border: string }
> = {
  upcoming: {
    label: "À venir",
    description: "Annoncé, pas encore diffusé",
    color: "text-amber-700",
    bg: "bg-amber-50",
    border: "border-amber-400",
  },
  live: {
    label: "En direct",
    description: "Diffusion en cours",
    color: "text-red-700",
    bg: "bg-red-50",
    border: "border-red-500",
  },
  ended: {
    label: "Terminé",
    description: "Diffusion terminée",
    color: "text-gray-600",
    bg: "bg-gray-50",
    border: "border-gray-400",
  },
};

function parseStatusFromCategory(category: string | undefined): LiveStatus {
  if (!category) return "upcoming";
  const m = category.match(/^__status__(upcoming|live|ended)/);
  return m ? (m[1] as LiveStatus) : "upcoming";
}

function buildCategoryValue(status: LiveStatus, extra: string): string {
  return `__status__${status}${extra ? ` | ${extra}` : ""}`;
}

function parseCategoryExtra(category: string | undefined): string {
  if (!category) return "";
  return category.replace(/^__status__(upcoming|live|ended)\s*\|\s*/, "").replace(/^__status__(upcoming|live|ended)/, "");
}

function getEmbedUrl(url: string): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtube.com")) {
      const v = u.searchParams.get("v");
      return v ? `https://www.youtube.com/embed/${v}?autoplay=0` : null;
    }
    if (u.hostname.includes("youtu.be")) {
      const v = u.pathname.slice(1);
      return v ? `https://www.youtube.com/embed/${v}` : null;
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

export default function LiveForm({ item, onSave, saving }: FormProps) {
  const [title, setTitle] = useState(item?.title ?? "");
  const [streamUrl, setStreamUrl] = useState(item?.mediaUrl ?? "");
  const [replayUrl, setReplayUrl] = useState("");
  const [description, setDescription] = useState(item?.description ?? "");
  const [tags, setTags] = useState<string[]>(item?.tags ?? []);

  const [status, setStatus] = useState<LiveStatus>(
    parseStatusFromCategory(item?.category)
  );
  const [categoryExtra, setCategoryExtra] = useState(
    parseCategoryExtra(item?.category)
  );

  const [broadcastDate, setBroadcastDate] = useState(
    item?.publishedDate?.slice(0, 10) ?? ""
  );
  const [broadcastTime, setBroadcastTime] = useState(
    item?.publishedDate?.slice(11, 16) ?? ""
  );
  const [duration, setDuration] = useState(item?.duration ?? "");
  const [sourceLabel, setSourceLabel] = useState(item?.sourceLabel ?? "");

  const [isFeatured, setIsFeatured] = useState(item?.isFeatured ?? false);
  const [isPremium, setIsPremium] = useState(item?.isPremium ?? false);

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

  const activeUrl = status === "ended" && replayUrl ? replayUrl : streamUrl;
  const embedUrl = getEmbedUrl(activeUrl);

  function handleThumb(media: { id: number; url: string; name: string }) {
    setThumbId(media.id);
    setThumbPreview(media.url.startsWith("http") ? media.url : `${STRAPI}${media.url}`);
  }

  function removeThumb() {
    setThumbId(null);
    setThumbPreview("");
  }

  async function handleSubmit() {
    const finalUrl = status === "ended" && replayUrl.trim()
      ? replayUrl.trim()
      : streamUrl.trim() || undefined;

    const publishedDatetime = broadcastDate
      ? broadcastTime
        ? `${broadcastDate}T${broadcastTime}:00.000Z`
        : broadcastDate
      : undefined;

    await onSave({
      title: title.trim(),
      type: "live",
      mediaUrl: finalUrl,
      description: description.trim() || undefined,
      tags: tags.filter(Boolean),
      duration: duration.trim() || undefined,
      publishedDate: publishedDatetime,
      sourceLabel: sourceLabel.trim() || undefined,
      category: buildCategoryValue(status, categoryExtra),
      isFeatured,
      isPremium,
      isActive: true,
      thumbnailMedia: thumbId ?? null,
    });
  }

  return (
    <div className="flex gap-6 items-start w-full">
      {/* ── Colonne principale ── */}
      <div className="flex-1 min-w-0 space-y-4">
        {/* Titre + badge live pulsant */}
        <div className="relative">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Titre du live"
            className="w-full text-[22px] font-normal text-[#1d2327] border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:border-gray-400 bg-white transition-colors pr-24"
          />
          {status === "live" && (
            <span className="absolute right-4 top-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-500 text-white text-[11px] font-bold tracking-wide">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
              LIVE
            </span>
          )}
        </div>

        {/* URL stream + preview */}
        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,.04)]">
          <div className="px-5 py-3 border-b border-gray-100">
            <h3 className="text-[13px] font-semibold text-[#1d2327]">Liens de diffusion</h3>
          </div>
          <div className="p-5 space-y-4">
            {/* URL stream */}
            <div>
              <label className={wpLabel}>
                <Radio size={11} className="inline mr-1" />
                URL du stream <span className="text-red-400">*</span>
              </label>
              <input
                value={streamUrl}
                onChange={(e) => setStreamUrl(e.target.value)}
                placeholder="https://youtube.com/live/... ou https://facebook.com/crtv/live"
                className={wpInput}
              />
              <p className="text-[11px] text-gray-400 mt-1">
                YouTube Live, Facebook Live, CRTV en direct, ou lien d'embed direct.
              </p>
            </div>

            {/* URL replay */}
            <div>
              <label className={wpLabel}>
                <RotateCcw size={11} className="inline mr-1" />
                URL du replay{" "}
                <span className="text-[11px] font-normal text-gray-400">(optionnel — après diffusion)</span>
              </label>
              <input
                value={replayUrl}
                onChange={(e) => setReplayUrl(e.target.value)}
                placeholder="https://youtube.com/watch?v=... (remplace le stream après la fin)"
                className={wpInput}
              />
            </div>

            {/* Preview embed */}
            {embedUrl ? (
              <div className="rounded-xl overflow-hidden border border-gray-100 bg-black aspect-video">
                <iframe
                  src={embedUrl}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  title="Prévisualisation stream"
                />
              </div>
            ) : activeUrl ? (
              <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-amber-50 border border-amber-100 text-[12px] text-amber-700">
                <Radio size={13} />
                URL non reconnue pour preview — sera affichée en lien externe sur le front.
              </div>
            ) : null}
          </div>
        </div>

        {/* Description / programme */}
        <div className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,.04)]">
          <div className="px-5 py-3 border-b border-gray-100">
            <h3 className="text-[13px] font-semibold text-[#1d2327]">Programme / Description</h3>
          </div>
          <div className="p-5">
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              placeholder="Ordre du jour, intervenants, thèmes abordés..."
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
        {/* Statut — remplace isActive pour les lives */}
        <Metabox title="Statut de diffusion">
          <div className="space-y-2">
            {/* Fallback note */}
            <p className="text-[10px] text-gray-400 mb-3 leading-relaxed">
              Stocké dans <code className="font-mono bg-gray-100 px-1 rounded">category</code> (fallback — migration{" "}
              <code className="font-mono bg-gray-100 px-1 rounded">streamStatus</code> recommandée)
            </p>

            {(["upcoming", "live", "ended"] as LiveStatus[]).map((s) => {
              const meta = STATUS_META[s];
              const active = status === s;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatus(s)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border text-left transition-all ${
                    active
                      ? `${meta.border} ${meta.bg}`
                      : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                  }`}
                >
                  {/* Indicateur pulsant uniquement pour "live" */}
                  <div className="shrink-0 w-5 flex items-center justify-center">
                    {s === "live" ? (
                      <span className={`w-2.5 h-2.5 rounded-full ${
                        active ? "bg-red-500 animate-pulse" : "bg-gray-300"
                      }`} />
                    ) : (
                      <span className={`w-2 h-2 rounded-full ${
                        active
                          ? s === "upcoming" ? "bg-amber-400" : "bg-gray-400"
                          : "bg-gray-200"
                      }`} />
                    )}
                  </div>
                  <div>
                    <p className={`text-[13px] font-semibold leading-tight ${
                      active ? meta.color : "text-[#1d2327]"
                    }`}>
                      {meta.label}
                    </p>
                    <p className="text-[11px] text-gray-400">{meta.description}</p>
                  </div>
                </button>
              );
            })}

            {/* Bouton Enregistrer ici aussi */}
            <button
              type="button"
              onClick={handleSubmit}
              disabled={saving || !title.trim()}
              className="mt-2 w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-[#1d2327] hover:bg-black text-white rounded-lg text-[13px] font-medium transition-colors disabled:opacity-50"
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

        {/* Diffusion */}
        <Metabox title="Diffusion">
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={wpLabel}>
                  <CalendarDays size={11} className="inline mr-1" />
                  Date
                </label>
                <input
                  type="date"
                  value={broadcastDate}
                  onChange={(e) => setBroadcastDate(e.target.value)}
                  className={wpInput}
                />
              </div>
              <div>
                <label className={wpLabel}>
                  <Clock size={11} className="inline mr-1" />
                  Heure
                </label>
                <input
                  type="time"
                  value={broadcastTime}
                  onChange={(e) => setBroadcastTime(e.target.value)}
                  className={wpInput}
                />
              </div>
            </div>
            <div>
              <label className={wpLabel}>Durée estimée</label>
              <input
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="02:00 ou 1h30"
                className={wpInput}
              />
            </div>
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

        {/* Options */}
        <Metabox title="Options" defaultOpen={false}>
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
                <Globe size={11} className="inline mr-1" />
                Source
              </label>
              <input
                value={sourceLabel}
                onChange={(e) => setSourceLabel(e.target.value)}
                placeholder="CRTV, Radio Cameroun..."
                className={wpInput}
              />
            </div>
            <div>
              <label className={wpLabel}>
                <FolderOpen size={11} className="inline mr-1" />
                Catégorie
              </label>
              <input
                value={categoryExtra}
                onChange={(e) => setCategoryExtra(e.target.value)}
                placeholder="Politique, Sport, Conférence..."
                className={wpInput}
              />
            </div>
          </div>
        </Metabox>
      </div>
    </div>
  );
}
