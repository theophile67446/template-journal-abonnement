"use client";

/**
 * CT-DOC-SPONSOR-001 §M6.5 — Fiche campagne avec 4 onglets
 * Résumé · Statistiques · Historique lifecycle · Re-boost
 */

import { useState } from "react";
import Link from "next/link";
import {
  FileText,
  Ban, ChevronRight, Loader2, AlertCircle, FileBarChart, Play,
} from "lucide-react";
import { CampaignStatusBadge, SponsorshipModelBadge } from "./CampaignStatusBadge";
import CommercialBlock from "./CommercialBlock";
import { Postbox, btnSecondary, btnPrimary, WpSubNav, WpNotice } from "./SponsoringUi";
import { normalizeApiError } from "@/lib/api-error";
import StatsTab from "./StatsTab";
import LifecycleTab from "./LifecycleTab";
import ReboostTab from "./ReboostTab";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface CampaignFull {
  documentId: string;
  status: string;
  sponsorshipModel: string;
  startAt?: string | null;
  endAt?: string | null;
  boostDays?: number | null;
  priceAmount?: number | null;
  priceCurrency?: string;
  contractRef?: string | null;
  article?: { documentId: string; title?: string; slug?: string } | null;
  advertiser?: { documentId: string; name?: string } | null;
  adPackage?: { documentId: string; name?: string } | null;
}

type Tab = "resume" | "stats" | "lifecycle" | "reboost";

const TABS: { id: Tab; label: string }[] = [
  { id: "resume", label: "Résumé" },
  { id: "stats", label: "Statistiques" },
  { id: "lifecycle", label: "Historique" },
  { id: "reboost", label: "Re-boost" },
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function fmtDate(d?: string | null) {
  if (!d) return "-";
  return new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" });
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 py-3 border-b border-gray-100 last:border-0">
      <dt className="text-[12px] text-gray-500 w-32 shrink-0 mt-0.5">{label}</dt>
      <dd className="flex-1 text-sm text-[#1D2939] font-medium">{value}</dd>
    </div>
  );
}


// ---------------------------------------------------------------------------
// Composant principal
// ---------------------------------------------------------------------------

export default function CampaignDetail({ campaign: initialCampaign }: { campaign: CampaignFull }) {
  const [tab, setTab] = useState<Tab>("resume");
  const [campaign, setCampaign] = useState<CampaignFull>(initialCampaign);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [activating, setActivating] = useState(false);
  const [activateError, setActivateError] = useState<string | null>(null);
  const [activateMessage, setActivateMessage] = useState<string | null>(null);

  async function activateCampaign() {
    setActivating(true);
    setActivateError(null);
    setActivateMessage(null);
    try {
      const res = await fetch(`/api/sponsored/campaigns/${campaign.documentId}/activate`, {
        method: "POST",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(normalizeApiError(json) || `Erreur ${res.status}`);
      }
      const data = json as { status?: string; message?: string };
      if (data.status) {
        setCampaign((prev) => ({ ...prev, status: data.status! }));
      }
      setActivateMessage(data.message ?? "Campagne activée.");
    } catch (e: unknown) {
      setActivateError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setActivating(false);
    }
  }

  async function cancelCampaign() {
    setCancelling(true);
    setCancelError(null);
    try {
      const res = await fetch(`/api/sponsored/campaigns/${campaign.documentId}/cancel`, {
        method: "POST",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(normalizeApiError(json) || `Erreur ${res.status}`);
      const data = json as { status?: string };
      setCampaign((prev) => ({ ...prev, status: data.status ?? "cancelled" }));
      setShowCancelConfirm(false);
    } catch (e: unknown) {
      setCancelError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setCancelling(false);
    }
  }

  const canCancel = !["cancelled", "completed"].includes(campaign.status);
  const canActivate = ["draft", "scheduled"].includes(campaign.status);
  const trackingActive = ["active", "boost_ended"].includes(campaign.status);

  const statusInfo: Record<string, { text: string; type: "info" | "success" | "error" }> = {
    active:      { text: "Campagne en cours — tracking analytics actif.", type: "success" },
    boost_ended: { text: "Boost expiré — la campagne reste en longue traîne (evergreen).", type: "info" },
    completed:   { text: "Campagne terminée. Aucune action possible.", type: "info" },
    cancelled:   { text: "Campagne annulée. Aucune action possible.", type: "error" },
  };
  const currentStatusInfo = statusInfo[campaign.status] ?? null;

  const actionsCard = (
    <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
        <h3 className="text-[12px] font-semibold text-gray-500 uppercase tracking-wide">Actions</h3>
        <CampaignStatusBadge status={campaign.status} />
      </div>
      <div className="p-3 flex flex-col gap-2">
        {currentStatusInfo && !canActivate && (
          <WpNotice type={currentStatusInfo.type}>{currentStatusInfo.text}</WpNotice>
        )}
        {canActivate && (
          <button
            type="button"
            onClick={activateCampaign}
            disabled={activating}
            className={`${btnPrimary} w-full justify-center`}
            title="Active la campagne et démarre le tracking analytics"
          >
            {activating ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} />}
            Activer la campagne
          </button>
        )}
        {campaign.article?.documentId && (
          <Link href={`/admin/articles/${campaign.article.documentId}/modifier`} className={`${btnSecondary} w-full justify-center`}>
            <FileText size={13} /> Éditer l&apos;article
          </Link>
        )}
        <a
          href={`/api/sponsored/exports/campaign/${campaign.documentId}/pdf`}
          target="_blank"
          rel="noopener noreferrer"
          className={`${btnSecondary} w-full justify-center`}
        >
          <FileBarChart size={13} /> Rapport PDF
        </a>
        {canCancel && !showCancelConfirm && (
          <button type="button" onClick={() => setShowCancelConfirm(true)} className={`${btnSecondary} w-full justify-center text-red-600 hover:border-red-300`}>
            <Ban size={13} /> Annuler la campagne
          </button>
        )}
        {showCancelConfirm && (
          <div className="border border-red-200 rounded-md p-3 bg-red-50 flex flex-col gap-2">
            <p className="text-[12px] text-red-700 font-medium">Confirmer l&apos;annulation ?</p>
            <div className="flex gap-2">
              <button type="button" onClick={cancelCampaign} disabled={cancelling} className={`${btnPrimary} flex-1 justify-center bg-red-600 hover:bg-red-700 border-red-600`}>
                {cancelling && <Loader2 size={11} className="animate-spin" />}
                Oui, annuler
              </button>
              <button type="button" onClick={() => setShowCancelConfirm(false)} className={`${btnSecondary} flex-1 justify-center`}>
                Non
              </button>
            </div>
          </div>
        )}
        {activateError && (
          <WpNotice type="error">
            <span className="flex items-center gap-2"><AlertCircle size={12} /> {activateError}</span>
          </WpNotice>
        )}
        {activateMessage && <WpNotice type="success">{activateMessage}</WpNotice>}
        {cancelError && (
          <WpNotice type="error">
            <span className="flex items-center gap-2"><AlertCircle size={12} /> {cancelError}</span>
          </WpNotice>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <WpSubNav items={TABS} active={tab} onChange={setTab} />

      {tab === "resume" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <Postbox title="Informations campagne">
              <dl className="divide-y divide-gray-100">
                <InfoRow
                  label="Article"
                  value={
                    campaign.article ? (
                      <div className="flex items-center gap-2">
                        <span className="line-clamp-1">{campaign.article.title}</span>
                        <Link
                          href={`/admin/articles/${campaign.article.documentId}/modifier`}
                          className="text-ct-green shrink-0"
                        >
                          <ChevronRight size={14} />
                        </Link>
                      </div>
                    ) : <span className="text-gray-400 italic">Non renseigné</span>
                  }
                />
                <InfoRow
                  label="Annonceur"
                  value={campaign.advertiser?.name ?? <span className="text-gray-400 italic">Non renseigné</span>}
                />
                <InfoRow
                  label="Modèle"
                  value={<SponsorshipModelBadge model={campaign.sponsorshipModel} />}
                />
                <InfoRow
                  label="Statut"
                  value={<CampaignStatusBadge status={campaign.status} />}
                />
                <InfoRow
                  label="Début"
                  value={fmtDate(campaign.startAt)}
                />
                <InfoRow
                  label="Fin"
                  value={campaign.sponsorshipModel === "evergreen" ? "∞ (permanent)" : fmtDate(campaign.endAt)}
                />
                {(campaign.boostDays ?? 0) > 0 && (
                  <InfoRow
                    label="Boost"
                    value={`${campaign.boostDays} jours`}
                  />
                )}
              </dl>
            </Postbox>
          </div>

          <div className="flex flex-col gap-4">
            {actionsCard}
            <CommercialBlock
              campaignDocumentId={campaign.documentId}
              priceAmount={campaign.priceAmount}
              priceCurrency={campaign.priceCurrency}
              contractRef={campaign.contractRef ?? undefined}
              sponsorshipModel={campaign.sponsorshipModel}
              adPackageName={campaign.adPackage?.name}
              onAmountUpdated={(val) => setCampaign((prev) => ({ ...prev, priceAmount: val }))}
            />
          </div>
        </div>
      )}

      {tab === "stats" && (
        <StatsTab campaignId={campaign.documentId} campaignStatus={campaign.status} />
      )}
      {tab === "lifecycle" && <LifecycleTab campaignId={campaign.documentId} />}
      {tab === "reboost" && (
        <ReboostTab
          campaignId={campaign.documentId}
          campaignStatus={campaign.status}
          sponsorshipModel={campaign.sponsorshipModel}
        />
      )}
    </div>
  );
}
