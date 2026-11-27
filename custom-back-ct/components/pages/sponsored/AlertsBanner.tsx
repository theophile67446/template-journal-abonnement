"use client";

import Link from "next/link";
import { Postbox } from "./SponsoringUi";

interface Alert {
  action: "low_ctr_alert" | "no_traffic_alert" | string;
  campaignDocumentId?: string;
  executedAt: string;
}

interface ExpiringCampaign {
  documentId: string;
  articleTitle: string;
  endAt: string;
}

interface Props {
  alerts: Alert[];
  expiringCampaigns: ExpiringCampaign[];
}

const ACTION_LABELS: Record<string, string> = {
  low_ctr_alert: "CTR faible (< 0,5 % sur 3 jours consécutifs)",
  no_traffic_alert: "Aucun trafic depuis 24 h",
};

function daysUntil(dateStr: string): number {
  const now = Date.now();
  const end = new Date(dateStr).getTime();
  return Math.max(0, Math.ceil((end - now) / (1000 * 60 * 60 * 24)));
}

export default function AlertsBanner({ alerts, expiringCampaigns }: Props) {
  const hasItems = alerts.length > 0 || expiringCampaigns.length > 0;
  if (!hasItems) return null;

  return (
    <Postbox title="Expirations et alertes">
      <div className="space-y-2">
        {expiringCampaigns.map((c) => (
          <div
            key={c.documentId}
            className="flex items-start gap-3 px-3 py-2.5 bg-amber-50/80 border border-amber-200/60 rounded-lg text-[13px]"
          >
            <div className="flex-1 min-w-0">
              <p className="font-medium text-[#1d2327] truncate">{c.articleTitle}</p>
              <p className="text-gray-500 text-[12px] mt-0.5">
                Expire dans {daysUntil(c.endAt)} jour{daysUntil(c.endAt) !== 1 ? "s" : ""}
                {" "}({new Date(c.endAt).toLocaleDateString("fr-FR")})
              </p>
            </div>
            <Link
              href={`/admin/articles-sponsorises/campagnes/${c.documentId}`}
              className="text-[12px] font-medium text-ct-green hover:underline whitespace-nowrap"
            >
              Voir
            </Link>
          </div>
        ))}

        {alerts.map((a, i) => (
          <div
            key={`${a.action}-${a.campaignDocumentId}-${i}`}
            className="flex items-start gap-3 px-3 py-2.5 bg-red-50/80 border border-red-200/60 rounded-lg text-[13px]"
          >
            <div className="flex-1 min-w-0">
              <p className="font-medium text-[#1d2327]">{ACTION_LABELS[a.action] ?? a.action}</p>
              <p className="text-gray-500 text-[12px] mt-0.5">
                {new Date(a.executedAt).toLocaleString("fr-FR")}
              </p>
            </div>
            {a.campaignDocumentId && (
              <Link
                href={`/admin/articles-sponsorises/campagnes/${a.campaignDocumentId}`}
                className="text-[12px] font-medium text-ct-green hover:underline whitespace-nowrap"
              >
                Voir
              </Link>
            )}
          </div>
        ))}
      </div>
    </Postbox>
  );
}
