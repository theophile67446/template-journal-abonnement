"use client";

/**
 * CT-DOC-SPONSOR-001 §M10 — Onglet Re-boost (campagnes evergreen uniquement)
 *
 * Fonctionnalités :
 * - Sélecteur durée : 24h / 48h / 72h / Personnalisé (1–168h)
 * - Bouton "Activer le re-boost" → POST /api/sponsored/campaign/[id]/reboost
 * - Historique des re-boosts (Content Manager)
 */

import { useState, useEffect, useCallback } from "react";
import { Zap, Clock, RefreshCw, Loader2, CheckCircle, AlertCircle, History } from "lucide-react";
import { cmCollectionUrl, SPONSORED_CM } from "@/lib/sponsored/cm-paths";
import { Postbox, btnPrimary, btnSecondary, wpInput, wpLabel, WpNotice } from "./SponsoringUi";

interface ReboostRecord {
  id: string;
  startedAt: string;
  durationHours: number;
  endsAt: string;
  triggeredBy?: string;
}

interface Props {
  campaignId: string;
  campaignStatus: string;
  sponsorshipModel: string;
}

const PRESETS = [
  { label: "24h", hours: 24 },
  { label: "48h", hours: 48 },
  { label: "72h", hours: 72 },
];

function fmtDt(iso: string) {
  return new Date(iso).toLocaleString("fr-FR", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

function isExpired(endsAt: string) {
  return new Date(endsAt) < new Date();
}

function Skeleton({ className }: { className: string }) {
  return <div className={`animate-pulse bg-gray-200 rounded ${className}`} />;
}

// ---------------------------------------------------------------------------
// Composant principal
// ---------------------------------------------------------------------------

export default function ReboostTab({ campaignId, campaignStatus, sponsorshipModel }: Props) {
  // ── État re-boost ──────────────────────────────────────────────────────────
  const [selectedPreset, setSelectedPreset] = useState<number | null>(24);
  const [customHours, setCustomHours] = useState("");
  const [isCustom, setIsCustom] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  // ── Historique ─────────────────────────────────────────────────────────────
  const [history, setHistory] = useState<ReboostRecord[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  const loadHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const qs = new URLSearchParams({
        "filters[campaign][documentId][$eq]": campaignId,
        sort: "startedAt:desc",
        pageSize: "20",
        "fields[0]": "startedAt",
        "fields[1]": "durationHours",
        "fields[2]": "endsAt",
        "fields[3]": "triggeredBy",
      });
      const res = await fetch(cmCollectionUrl(SPONSORED_CM.reboost, qs.toString()));
      if (!res.ok) return;
      const json = await res.json();
      setHistory(
        (json.results ?? []).map((r: Record<string, unknown>) => ({
          id: String(r.documentId ?? r.id ?? ""),
          startedAt:     String(r.startedAt ?? ""),
          durationHours: Number(r.durationHours ?? 0),
          endsAt:        String(r.endsAt ?? ""),
          triggeredBy:   r.triggeredBy ? String(r.triggeredBy) : undefined,
        }))
      );
    } finally {
      setLoadingHistory(false);
    }
  }, [campaignId]);

  useEffect(() => { loadHistory(); }, [loadHistory]);

  // ── Restrictions ────────────────────────────────────────────────────────────
  if (sponsorshipModel !== "evergreen") {
    return (
      <Postbox title="Re-boost">
        <div className="py-8 text-center">
          <Zap size={24} className="text-gray-200 mx-auto mb-2" />
          <p className="text-[13px] text-gray-500">
            Le re-boost est uniquement disponible pour les campagnes <strong>Evergreen</strong>.
          </p>
          <p className="text-[12px] text-gray-400 mt-1">Modèle actuel : {sponsorshipModel}</p>
        </div>
      </Postbox>
    );
  }

  const canReboost = ["active", "boost_ended"].includes(campaignStatus);

  // ── Action re-boost ─────────────────────────────────────────────────────────
  async function handleReboost() {
    const hours = isCustom ? parseInt(customHours) : selectedPreset;
    if (!hours || isNaN(Number(hours)) || Number(hours) < 1) {
      setResult({ ok: false, message: "Durée invalide." });
      return;
    }
    if (Number(hours) > 168) {
      setResult({ ok: false, message: "Durée maximale : 168h (7 jours)." });
      return;
    }

    setSubmitting(true);
    setResult(null);

    try {
      const res = await fetch(`/api/sponsored/campaign/${campaignId}/reboost`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ durationHours: Number(hours) }),
      });
      const json = await res.json();

      if (res.ok) {
        setResult({
          ok: true,
          message: `Re-boost activé pour ${hours}h — fin prévue le ${fmtDt(json.data?.endsAt ?? new Date(Date.now() + Number(hours) * 3600000).toISOString())}.`,
        });
        await loadHistory();
      } else {
        setResult({ ok: false, message: json.error ?? `Erreur ${res.status}` });
      }
    } catch {
      setResult({ ok: false, message: "Erreur réseau." });
    } finally {
      setSubmitting(false);
    }
  }

  const durationValue = isCustom ? parseInt(customHours) || 0 : selectedPreset ?? 0;

  return (
    <div className="space-y-4">
      <Postbox title="Activer un re-boost">
        {!canReboost && (
          <WpNotice type="info">
            Le re-boost est impossible pour une campagne en statut <strong>{campaignStatus}</strong>.
            Statuts requis : active ou boost_ended.
          </WpNotice>
        )}

        {canReboost && (
          <div className="space-y-4">
            <div className="space-y-2">
              <p className={wpLabel}>Durée du re-boost</p>
              <div className="flex items-center gap-2 flex-wrap">
                {PRESETS.map((p) => (
                  <button
                    key={p.hours}
                    type="button"
                    onClick={() => { setIsCustom(false); setSelectedPreset(p.hours); setResult(null); }}
                    className={`${btnSecondary} ${!isCustom && selectedPreset === p.hours ? "border-[#1d2327] bg-gray-50" : ""}`}
                  >
                    {p.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => { setIsCustom(true); setSelectedPreset(null); setResult(null); }}
                  className={`${btnSecondary} ${isCustom ? "border-[#1d2327] bg-gray-50" : ""}`}
                >
                  Personnalisé
                </button>
              </div>

              {isCustom && (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={168}
                    value={customHours}
                    onChange={(e) => { setCustomHours(e.target.value); setResult(null); }}
                    placeholder="Ex : 36"
                    className={`${wpInput} w-24`}
                    autoFocus
                  />
                  <span className="text-[13px] text-gray-500">heures (max 168h)</span>
                </div>
              )}
            </div>

            {durationValue > 0 && (
              <p className="text-[12px] text-gray-500 flex items-center gap-1.5">
                <Clock size={13} />
                Fin prévue : <strong className="text-[#1d2327]">
                  {fmtDt(new Date(Date.now() + durationValue * 3600000).toISOString())}
                </strong>
              </p>
            )}

            <WpNotice type="info">
              Le badge « Sponsorisé » reste actif en permanence. Seul <code>isFeatured</code> est désactivé automatiquement à la fin du re-boost.
            </WpNotice>

            {result && (
              <WpNotice type={result.ok ? "success" : "error"}>
                <span className="flex items-start gap-2">
                  {result.ok ? <CheckCircle size={14} className="shrink-0 mt-0.5" /> : <AlertCircle size={14} className="shrink-0 mt-0.5" />}
                  {result.message}
                </span>
              </WpNotice>
            )}

            <button
              type="button"
              onClick={handleReboost}
              disabled={submitting || durationValue < 1}
              className={btnPrimary}
            >
              {submitting ? <Loader2 size={14} className="animate-spin" /> : <Zap size={14} />}
              {submitting ? "Activation…" : `Activer le re-boost${durationValue > 0 ? ` (${durationValue}h)` : ""}`}
            </button>
          </div>
        )}
      </Postbox>

      <Postbox
        title="Historique des re-boosts"
        action={
          <button type="button" onClick={loadHistory} className={btnSecondary}>
            <RefreshCw size={12} className={loadingHistory ? "animate-spin" : ""} />
            Rafraîchir
          </button>
        }
      >
        {loadingHistory ? (
          <div className="space-y-2">
            {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}
          </div>
        ) : history.length === 0 ? (
          <div className="py-8 text-center">
            <History size={24} className="text-gray-200 mx-auto mb-2" />
            <p className="text-[13px] text-gray-400">Aucun re-boost effectué sur cette campagne.</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100 -mx-5">
            {history.map((r) => {
              const expired = isExpired(r.endsAt);
              return (
                <div key={r.id} className="px-5 py-3 flex items-start justify-between gap-4 flex-wrap">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium ${
                        expired ? "bg-gray-100 text-gray-500" : "bg-gray-200 text-[#1d2327]"
                      }`}>
                        <Zap size={9} />
                        {expired ? "Expiré" : "En cours"}
                      </span>
                      <span className="text-[12px] font-medium text-[#1d2327]">{r.durationHours}h de boost</span>
                    </div>
                    <p className="text-[11px] text-gray-400">
                      Démarré : {fmtDt(r.startedAt)}
                      {r.triggeredBy && <> · Par : {r.triggeredBy}</>}
                    </p>
                  </div>
                  <p className="text-[11px] text-gray-500 shrink-0">Fin : {fmtDt(r.endsAt)}</p>
                </div>
              );
            })}
          </div>
        )}
      </Postbox>
    </div>
  );
}
