"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, ImageIcon, Loader2, X } from "lucide-react";
import BreakingPrioritySelect from "@/components/breaking/BreakingPrioritySelect";
import DisplayModesCheckboxes from "@/components/breaking/DisplayModesCheckboxes";
import GalleryButton from "@/components/GalleryButton";
import ImportButton from "@/components/ImportButton";
import {
  defaultScheduleStartLocal,
} from "@/lib/breaking/datetime";
import {
  displayModesNeedImage,
  sanitizeDisplayModes,
  type DisplayMode,
  type Priority,
} from "@/lib/breaking/display-rules";
import {
  articleBreakingCtaPath,
  defaultArticleBreakingConfig,
  type ArticleBreakingConfig,
  validateArticleBreakingConfig,
} from "@/lib/breaking/article-breaking";

const wpInput =
  "w-full text-[13px] px-3 py-2 border border-gray-200 rounded-lg bg-white focus:border-gray-400 focus:outline-none transition-colors";
const wpLabel = "text-[13px] text-[#1d2327] font-medium mb-1.5 block";

function SwitchRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-3 cursor-pointer">
      <span className="text-[13px] text-[#1d2327]">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 focus:outline-none ${
          checked ? "bg-ct-green" : "bg-gray-200"
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform duration-200 ${
            checked ? "translate-x-[18px]" : "translate-x-[3px]"
          }`}
        />
      </button>
    </label>
  );
}

interface Props {
  open: boolean;
  articleTitle: string;
  articleSlug: string;
  coverPreview?: string;
  initialConfig?: ArticleBreakingConfig;
  pushEnabled?: boolean;
  saving?: boolean;
  onConfirm: (config: ArticleBreakingConfig) => void;
  onCancel: () => void;
}

export default function ArticleBreakingConfigModal({
  open,
  articleTitle,
  articleSlug,
  coverPreview,
  initialConfig,
  pushEnabled = false,
  saving = false,
  onConfirm,
  onCancel,
}: Props) {
  const [config, setConfig] = useState<ArticleBreakingConfig>(
    initialConfig ?? defaultArticleBreakingConfig()
  );
  const [error, setError] = useState("");
  const [imagePreview, setImagePreview] = useState(coverPreview ?? "");

  useEffect(() => {
    if (open) {
      setConfig(initialConfig ?? defaultArticleBreakingConfig());
      setImagePreview(coverPreview ?? "");
      setError("");
    }
  }, [open, initialConfig, coverPreview]);

  if (!open) return null;

  const showImage = displayModesNeedImage(config.displayModes);
  const showPopup = config.displayModes.includes("popup");
  const cta = articleBreakingCtaPath(articleSlug);

  function setPriority(p: Priority) {
    setConfig((c) => ({
      ...c,
      priority: p,
      displayModes: sanitizeDisplayModes(p, c.displayModes),
    }));
  }

  function setFutureDate(on: boolean) {
    setConfig((c) => ({
      ...c,
      futureDate: on,
      startAt: on && !c.startAt ? defaultScheduleStartLocal() : c.startAt,
    }));
  }

  function handleConfirm() {
    const err = validateArticleBreakingConfig(config);
    if (err) {
      setError(err);
      return;
    }
    onConfirm(config);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-gray-100 sticky top-0 bg-white">
          <div className="flex items-center gap-2">
            <AlertTriangle size={18} className="text-red-500 shrink-0" />
            <div>
              <h3 className="font-semibold text-[#1d2327]">Breaking News</h3>
              <p className="text-[12px] text-gray-500">Configuration rapide</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="text-gray-400 hover:text-gray-600 p-1"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {error && (
            <div className="text-sm text-red-700 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          <div className="rounded-lg bg-gray-50 border border-gray-100 px-3 py-2.5 space-y-1">
            <div className="text-[12px] text-gray-500">Titre (depuis l&apos;article)</div>
            <div className="text-[13px] font-medium text-[#1d2327] line-clamp-2">
              {articleTitle || "-"}
            </div>
            <div className="text-[12px] text-gray-500 pt-1">Lien CTA</div>
            <div className="text-[13px] text-blue-700 font-mono truncate">{cta}</div>
          </div>

          <div>
            <label className={wpLabel}>Priorité</label>
            <BreakingPrioritySelect value={config.priority} onChange={setPriority} />
          </div>

          <div>
            <label className={wpLabel}>Emplacements</label>
            <DisplayModesCheckboxes
              priority={config.priority}
              modes={config.displayModes}
              onChange={(modes) => setConfig((c) => ({ ...c, displayModes: modes }))}
              pushEnabled={pushEnabled}
            />
          </div>

          {showImage && (
            <div>
              <label className={wpLabel}>Image</label>
              {imagePreview ? (
                <img
                  src={imagePreview}
                  alt=""
                  className="w-full aspect-video object-cover rounded-lg border border-gray-100 mb-2"
                />
              ) : (
                <div className="w-full aspect-video flex items-center justify-center rounded-lg border border-dashed border-gray-200 bg-gray-50 text-gray-400 mb-2">
                  <ImageIcon size={22} />
                </div>
              )}
              <p className="text-[11px] text-gray-500 mb-2">
                La couverture de l&apos;article sera utilisée si aucune image n&apos;est choisie.
              </p>
              <div className="flex flex-col gap-2">
                <GalleryButton
                  onSelect={(media) => {
                    setConfig((c) => ({ ...c, imageId: media.id }));
                    setImagePreview(media.url);
                  }}
                />
                <ImportButton
                  onSuccess={(media) => {
                    setConfig((c) => ({ ...c, imageId: media.id }));
                    setImagePreview(media.url);
                  }}
                  onError={(err) => setError(err)}
                />
              </div>
            </div>
          )}

          <div className="border-t border-gray-100 pt-3 space-y-3">
            <SwitchRow
              label="Date ultérieure"
              checked={config.futureDate}
              onChange={setFutureDate}
            />
            {config.futureDate && (
              <div className="space-y-3">
                <div>
                  <label className={wpLabel}>Date de début</label>
                  <input
                    type="datetime-local"
                    value={config.startAt}
                    onChange={(e) =>
                      setConfig((c) => ({ ...c, startAt: e.target.value }))
                    }
                    className={wpInput}
                  />
                </div>
                <div>
                  <label className={wpLabel}>Date de fin</label>
                  <input
                    type="datetime-local"
                    value={config.expiresAt}
                    min={config.startAt || undefined}
                    onChange={(e) =>
                      setConfig((c) => ({ ...c, expiresAt: e.target.value }))
                    }
                    className={wpInput}
                  />
                </div>
              </div>
            )}
          </div>

          {showPopup && (
            <div>
              <label className={wpLabel}>Durée popup</label>
              <select
                value={config.popupDurationSec}
                onChange={(e) =>
                  setConfig((c) => ({
                    ...c,
                    popupDurationSec: e.target.value as ArticleBreakingConfig["popupDurationSec"],
                  }))
                }
                className={wpInput}
              >
                <option value="5">5 secondes</option>
                <option value="10">10 secondes</option>
                <option value="15">15 secondes</option>
                <option value="permanent">Permanent</option>
              </select>
            </div>
          )}
        </div>

        <div className="flex gap-2 px-5 py-4 border-t border-gray-100 sticky bottom-0 bg-white">
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="flex-1 px-4 py-2.5 text-[13px] border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-60"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={saving}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-[13px] bg-[#d63638] hover:bg-[#c42e30] text-white rounded-lg font-medium disabled:opacity-60"
          >
            {saving && <Loader2 size={14} className="animate-spin" />}
            Activer
          </button>
        </div>
      </div>
    </div>
  );
}
