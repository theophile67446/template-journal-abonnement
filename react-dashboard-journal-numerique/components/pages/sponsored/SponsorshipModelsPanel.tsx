"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Infinity as InfinityIcon,
  Clock,
  Archive,
  EyeOff,
  Loader2,
  Check,
  Pencil,
  X,
} from "lucide-react";
import type { SponsorshipModel, SponsorshipModelConfig } from "@/lib/sponsored/model-config";
import { fmtXAF } from "@/lib/sponsored/pricing";
import { Postbox, WpNotice, wpInput, btnSecondary } from "./SponsoringUi";

const MODEL_ICONS: Record<SponsorshipModel, React.ComponentType<{ size?: number; className?: string }>> = {
  evergreen: InfinityIcon,
  featured_window: Clock,
  auto_archive: Archive,
  full_unpublish: EyeOff,
};

interface Props {
  initialModels: SponsorshipModelConfig[];
}

export default function SponsorshipModelsPanel({ initialModels }: Props) {
  const [models, setModels] = useState(initialModels);
  const [editing, setEditing] = useState<SponsorshipModel | null>(null);
  const [draftPrice, setDraftPrice] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    setModels(initialModels);
  }, [initialModels]);

  const refresh = useCallback(async () => {
    const res = await fetch("/api/sponsored/models");
    if (!res.ok) return;
    const json = await res.json();
    if (json.models) setModels(json.models);
  }, []);

  function startEdit(m: SponsorshipModelConfig) {
    setEditing(m.model);
    setDraftPrice(String(m.pricePerDay));
    setError(null);
    setSuccess(null);
  }

  function cancelEdit() {
    setEditing(null);
    setDraftPrice("");
    setError(null);
  }

  async function savePrice(model: SponsorshipModel) {
    const pricePerDay = parseFloat(draftPrice);
    if (!Number.isFinite(pricePerDay) || pricePerDay < 0) {
      setError("Saisissez un prix journalier valide (≥ 0).");
      return;
    }
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch("/api/sponsored/models", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model, pricePerDay }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? `Erreur ${res.status}`);
      setModels((prev) => prev.map((m) => (m.model === model ? json.model : m)));
      setEditing(null);
      setSuccess(`Tarif mis à jour pour ${json.model.label}.`);
      setTimeout(() => setSuccess(null), 3000);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-[13px] text-gray-500 max-w-2xl">
          Tarif journalier HT par modèle. Lors de la création d&apos;une campagne :{" "}
          <strong className="text-[#1d2327] font-medium">montant = prix × durée (jours)</strong>.
        </p>
        <button type="button" onClick={refresh} className={btnSecondary}>
          Rafraîchir
        </button>
      </div>

      {error && <WpNotice type="error">{error}</WpNotice>}
      {success && <WpNotice type="success">{success}</WpNotice>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {models.map((m) => {
          const Icon = MODEL_ICONS[m.model];
          const isEditing = editing === m.model;

          return (
            <Postbox
              key={m.model}
              title={m.label}
              action={<Icon size={16} className="text-gray-400" />}
            >
              <p className="text-[13px] text-gray-500 leading-relaxed mb-4">{m.description}</p>

              <dl className="text-[12px] space-y-2 mb-4 pb-4 border-b border-gray-100">
                <div className="flex justify-between gap-4">
                  <dt className="text-gray-400">Facturation</dt>
                  <dd className="text-[#1d2327] font-medium text-right">
                    {m.isPermanentCampaign
                      ? "Durée = jours de mise en une"
                      : "Durée = campagne complète"}
                  </dd>
                </div>
                {!m.isPermanentCampaign && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-gray-400">À l&apos;échéance</dt>
                    <dd className="text-[#1d2327] font-medium">{m.endLabel}</dd>
                  </div>
                )}
              </dl>

              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <p className="text-[11px] text-gray-400 uppercase tracking-wide mb-1">Prix journalier HT</p>
                  {isEditing ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        step={500}
                        value={draftPrice}
                        onChange={(e) => setDraftPrice(e.target.value)}
                        autoFocus
                        className={`${wpInput} w-32 text-right`}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") savePrice(m.model);
                          if (e.key === "Escape") cancelEdit();
                        }}
                      />
                      <span className="text-[11px] text-gray-400">XAF/j</span>
                      <button
                        type="button"
                        onClick={() => savePrice(m.model)}
                        disabled={saving}
                        className="w-8 h-8 rounded-lg bg-[#1d2327] text-white flex items-center justify-center disabled:opacity-50"
                      >
                        {saving ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
                      </button>
                      <button type="button" onClick={cancelEdit} disabled={saving} className={btnSecondary}>
                        <X size={13} />
                      </button>
                    </div>
                  ) : (
                    <p className="text-lg font-semibold text-[#1d2327] tabular-nums">
                      {fmtXAF(m.pricePerDay)}
                      <span className="text-[12px] font-normal text-gray-400 ml-1">/ jour</span>
                    </p>
                  )}
                </div>
                {!isEditing && (
                  <button type="button" onClick={() => startEdit(m)} className={btnSecondary}>
                    <Pencil size={12} /> Modifier
                  </button>
                )}
              </div>

              <p className="text-[11px] text-gray-400 mt-3 pt-3 border-t border-gray-50">
                Exemple 14 j → <span className="text-[#1d2327] font-medium">{fmtXAF(m.pricePerDay * 14)} HT</span>
              </p>
            </Postbox>
          );
        })}
      </div>
    </div>
  );
}
