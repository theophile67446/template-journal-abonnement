"use client";

import { useState } from "react";
import { Pencil, Check, X, Loader2 } from "lucide-react";
import { SponsorshipModelBadge } from "./CampaignStatusBadge";
import { Postbox, wpInput, btnSecondary } from "./SponsoringUi";

interface Props {
  campaignDocumentId: string;
  priceAmount?: number | null;
  priceCurrency?: string;
  contractRef?: string;
  sponsorshipModel?: string;
  adPackageName?: string;
  onAmountUpdated?: (newAmount: number) => void;
}

export default function CommercialBlock({
  campaignDocumentId,
  priceAmount,
  priceCurrency = "XAF",
  contractRef,
  sponsorshipModel,
  adPackageName,
  onAmountUpdated,
}: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<string>(String(priceAmount ?? ""));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentAmount, setCurrentAmount] = useState<number | null>(priceAmount ?? null);

  async function save() {
    const val = parseFloat(draft);
    if (isNaN(val) || val < 0) { setError("Montant invalide"); return; }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/sponsored/campaigns/${campaignDocumentId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ priceAmount: val }),
        }
      );
      if (!res.ok) throw new Error(`Erreur ${res.status}`);
      setCurrentAmount(val);
      onAmountUpdated?.(val);
      setEditing(false);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur serveur");
    } finally {
      setSaving(false);
    }
  }

  function startEdit() {
    setDraft(String(currentAmount ?? ""));
    setError(null);
    setEditing(true);
  }

  return (
    <Postbox title="Informations commerciales">
      <dl className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-[12px] text-gray-500 shrink-0">Montant HT</dt>
          <dd className="flex items-center gap-2">
            {editing ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  value={draft}
                  min={0}
                  step={1000}
                  autoFocus
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") save(); if (e.key === "Escape") setEditing(false); }}
                  className={`${wpInput} w-28 py-1.5`}
                />
                <span className="text-[12px] text-gray-400">XAF</span>
                <button type="button" onClick={save} disabled={saving} className={btnSecondary}>
                  {saving ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
                </button>
                <button type="button" onClick={() => setEditing(false)} disabled={saving} className={btnSecondary}>
                  <X size={12} />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-[13px] font-medium text-[#1d2327]">
                  {currentAmount != null && currentAmount > 0
                    ? `${currentAmount.toLocaleString("fr-FR")} ${priceCurrency}`
                    : <span className="text-gray-400 font-normal italic">Non renseigné</span>
                  }
                </span>
                <button type="button" onClick={startEdit} className={btnSecondary}>
                  <Pencil size={10} /> Modifier
                </button>
              </div>
            )}
          </dd>
        </div>
        {error && <p className="text-[12px] text-red-500">{error}</p>}

        {sponsorshipModel && (
          <div className="flex items-center justify-between gap-3">
            <dt className="text-[12px] text-gray-500 shrink-0">Modèle</dt>
            <dd><SponsorshipModelBadge model={sponsorshipModel} /></dd>
          </div>
        )}

        {adPackageName && (
          <div className="flex items-center justify-between gap-3">
            <dt className="text-[12px] text-gray-500 shrink-0">Forfait</dt>
            <dd className="text-[13px] text-[#1d2327]">{adPackageName}</dd>
          </div>
        )}

        <div className="flex items-center justify-between gap-3">
          <dt className="text-[12px] text-gray-500 shrink-0">Réf. contrat</dt>
          <dd className="text-[13px] font-mono text-[#1d2327]">
            {contractRef || <span className="text-gray-400 italic font-sans font-normal">Non renseignée</span>}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-3">
          <dt className="text-[12px] text-gray-500 shrink-0">Devise</dt>
          <dd className="text-[13px] text-[#1d2327]">{priceCurrency}</dd>
        </div>
      </dl>
    </Postbox>
  );
}
