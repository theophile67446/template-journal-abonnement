"use client";

/**
 * CT-DOC-SPONSOR-001 §M6.5 — Onglet Historique lifecycle
 * Charge les logs lifecycle de la campagne (R-05 : append-only, audit trail)
 */

import { useEffect, useState } from "react";
import { Clock, RefreshCw } from "lucide-react";
import { CampaignStatusBadge } from "./CampaignStatusBadge";
import { cmCollectionUrl, SPONSORED_CM } from "@/lib/sponsored/cm-paths";
import { Postbox, btnSecondary, card } from "./SponsoringUi";

interface LifecycleLog {
  id: string;
  action: string;
  previousStatus?: string;
  newStatus?: string;
  executedAt: string;
  metadata?: Record<string, unknown>;
}

const ACTION_LABELS: Record<string, string> = {
  scheduled_to_active:      "Activation automatique",
  active_to_boost_ended:    "Fin de boost",
  boost_ended_to_completed: "Campagne terminée",
  full_unpublish:           "Dépublication article",
  auto_archive:             "Archivage automatique",
  featured_off:             "Retrait mise en avant",
  low_ctr_alert:            "Alerte CTR faible",
  no_traffic_alert:         "Alerte aucun trafic",
  campaign_cancelled:       "Annulation manuelle",
};

function Skeleton({ className }: { className: string }) {
  return <div className={`animate-pulse bg-gray-200 rounded ${className}`} />;
}

export default function LifecycleTab({ campaignId }: { campaignId: string }) {
  const [logs, setLogs] = useState<LifecycleLog[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        "filters[campaign][documentId][$eq]": campaignId,
        sort: "executedAt:desc",
        pageSize: "100",
        "fields[0]": "action",
        "fields[1]": "previousStatus",
        "fields[2]": "newStatus",
        "fields[3]": "executedAt",
        "fields[4]": "metadata",
      });
      const res = await fetch(cmCollectionUrl(SPONSORED_CM.lifecycleLog, qs.toString()));
      if (!res.ok) return;
      const json = await res.json();
      setLogs(
        (json.results ?? []).map((l: Record<string, unknown>) => ({
          id: String(l.documentId ?? l.id ?? ""),
          action: String(l.action ?? ""),
          previousStatus: l.previousStatus ? String(l.previousStatus) : undefined,
          newStatus: l.newStatus ? String(l.newStatus) : undefined,
          executedAt: String(l.executedAt ?? ""),
          metadata: l.metadata as Record<string, unknown> | undefined,
        }))
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [campaignId]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end">
        <button type="button" onClick={load} className={btnSecondary}>
          <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
          Rafraîchir
        </button>
      </div>

      {loading ? (
        <Postbox title="Historique des transitions">
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
          </div>
        </Postbox>
      ) : logs.length === 0 ? (
        <Postbox title="Historique des transitions">
          <div className="py-8 text-center">
            <Clock size={24} className="text-gray-200 mx-auto mb-2" />
            <p className="text-[13px] text-gray-400">Aucune transition enregistrée pour cette campagne.</p>
          </div>
        </Postbox>
      ) : (
        <Postbox title="Historique des transitions">
          <div className="relative">
            <div className="absolute left-[18px] top-3 bottom-3 w-px bg-gray-200" />
            <div className="space-y-3">
              {logs.map((log) => {
                const isAlert = log.action.includes("_alert");
                return (
                  <div key={log.id} className="relative flex gap-4 pl-10">
                    <div className={`absolute left-[13px] top-3 w-2.5 h-2.5 rounded-full border-2 border-white z-10 ${
                      isAlert ? "bg-amber-400" : "bg-[#1d2327]"
                    }`} />
                    <div className={`flex-1 ${card} p-4`}>
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div>
                        <p className="text-sm font-semibold text-[#1D2939]">
                          {ACTION_LABELS[log.action] ?? log.action}
                        </p>
                        {(log.previousStatus || log.newStatus) && (
                          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                            {log.previousStatus && <CampaignStatusBadge status={log.previousStatus} />}
                            {log.previousStatus && log.newStatus && (
                              <span className="text-gray-400 text-[11px]">→</span>
                            )}
                            {log.newStatus && <CampaignStatusBadge status={log.newStatus} />}
                          </div>
                        )}
                      </div>
                      <time className="text-[11px] text-gray-400 whitespace-nowrap shrink-0">
                        {new Date(log.executedAt).toLocaleString("fr-FR")}
                      </time>
                    </div>

                    {log.metadata && Object.keys(log.metadata).length > 0 && (
                      <details className="mt-2">
                        <summary className="text-[11px] text-gray-400 cursor-pointer hover:text-gray-600">
                          Détails techniques
                        </summary>
                        <pre className="mt-1.5 text-[10px] bg-gray-50 rounded-lg p-2 overflow-x-auto text-gray-600">
                          {JSON.stringify(log.metadata, null, 2)}
                        </pre>
                      </details>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          </div>
        </Postbox>
      )}
    </div>
  );
}
