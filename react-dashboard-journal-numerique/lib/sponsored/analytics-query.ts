import "server-only";

import { strapiRestGet } from "@/lib/sponsored/rest";

export type AnalyticsDailyRow = Record<string, unknown>;

/** Résout l'id numérique Strapi d'une campagne (filtre relation fiable). */
export async function resolveCampaignNumericId(
  token: string,
  documentId: string
): Promise<number | null> {
  const res = await strapiRestGet(
    token,
    `/api/sponsored-campaigns?filters[documentId][$eq]=${encodeURIComponent(documentId)}&fields[0]=documentId&pagination[limit]=1`
  );
  if (!res.ok) return null;
  const json = (await res.json().catch(() => ({}))) as {
    data?: Array<{ id?: number }>;
  };
  const id = json.data?.[0]?.id;
  return id != null ? Number(id) : null;
}

export interface FetchDailiesParams {
  from: string;
  to: string;
  campaignNumericId?: number;
  advertiserDocumentId?: string;
  limit?: number;
  populateCampaign?: boolean;
}

/** Agrégats journaliers — tri et filtre campagne corrigés pour Strapi 5. */
export async function fetchAnalyticsDailies(
  token: string,
  params: FetchDailiesParams
): Promise<AnalyticsDailyRow[]> {
  const p = new URLSearchParams();
  p.set("filters[date][$gte]", params.from);
  p.set("filters[date][$lte]", params.to);
  p.set("pagination[limit]", String(params.limit ?? 5000));
  p.set("sort[0]", "date:asc");
  p.set("fields[0]", "date");
  p.set("fields[1]", "pageViews");
  p.set("fields[2]", "outboundClicks");
  p.set("fields[3]", "uniqueSessions");
  p.set("fields[4]", "readCompleteCount");
  p.set("fields[5]", "conversionCount");
  p.set("fields[6]", "ctr");
  p.set("fields[7]", "avgDwellSeconds");
  p.set("fields[8]", "topReferrers");

  if (params.campaignNumericId != null) {
    p.set("filters[campaign][id][$eq]", String(params.campaignNumericId));
  }

  if (params.advertiserDocumentId) {
    p.set("filters[campaign][advertiser][documentId][$eq]", params.advertiserDocumentId);
  }

  if (params.populateCampaign !== false) {
    p.set("populate[campaign][fields][0]", "documentId");
    p.set("populate[campaign][fields][1]", "status");
    p.set("populate[campaign][fields][2]", "sponsorshipModel");
    p.set("populate[campaign][populate][article][fields][0]", "title");
    p.set("populate[campaign][populate][advertiser][fields][0]", "company_name");
  }

  const res = await strapiRestGet(token, `/api/sponsored-analytics-dailies?${p}`);
  if (!res.ok) return [];
  const json = (await res.json().catch(() => ({}))) as { data?: AnalyticsDailyRow[] };
  return json.data ?? [];
}

export async function fetchAnalyticsEvents(
  token: string,
  params: {
    from?: string;
    to?: string;
    campaignNumericId?: number;
    limit?: number;
    populateCampaign?: boolean;
  }
): Promise<Record<string, unknown>[]> {
  const p = new URLSearchParams();
  p.set("pagination[limit]", String(params.limit ?? 10000));
  p.set("sort[0]", "eventAt:desc");
  p.set("fields[0]", "eventType");
  p.set("fields[1]", "eventAt");
  p.set("fields[2]", "sessionId");
  p.set("fields[3]", "payload");

  if (params.from) p.set("filters[eventAt][$gte]", `${params.from}T00:00:00.000Z`);
  if (params.to) p.set("filters[eventAt][$lte]", `${params.to}T23:59:59.999Z`);
  if (params.campaignNumericId != null) {
    p.set("filters[campaign][id][$eq]", String(params.campaignNumericId));
  }
  if (params.populateCampaign !== false) {
    p.set("populate[campaign][fields][0]", "documentId");
    p.set("populate[campaign][populate][article][fields][0]", "title");
  }

  const res = await strapiRestGet(token, `/api/sponsored-analytics-events?${p}`);
  if (!res.ok) return [];
  const json = (await res.json().catch(() => ({}))) as { data?: Record<string, unknown>[] };
  return json.data ?? [];
}
