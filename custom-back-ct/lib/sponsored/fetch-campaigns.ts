import "server-only";

import type { Campaign } from "@/components/pages/sponsored/CampaignsList";
import { listEntries, UID } from "@/lib/strapi";
import { normalizeCampaignBusinessStatus } from "@/lib/sponsored/campaign-status";
import {
  buildCampaignListCmParams,
  buildCampaignListRestQuery,
  type CampaignListParams,
} from "@/lib/sponsored/campaign-list-query";
import { fetchCampaignStatusMap } from "@/lib/sponsored/enrich-campaign-status";
import { mapCampaignFromRecord, paginationTotal } from "@/lib/sponsored/map-campaign";
import { strapiRestGet } from "@/lib/sponsored/rest";

export interface CampaignListResult {
  campaigns: Campaign[];
  total: number;
}

function mapRowsWithStatuses(
  rows: Record<string, unknown>[],
  statusMap: Map<string, string>
): Campaign[] {
  return rows.map((row) => {
    const docId = String(row.documentId ?? "");
    const businessStatus = normalizeCampaignBusinessStatus(row.status, statusMap.get(docId));
    return mapCampaignFromRecord({ ...row, status: businessStatus });
  });
}

/** Liste campagnes — CM (JWT admin fiable) + statuts métier REST. */
export async function listCampaignsForAdmin(
  token: string,
  params: CampaignListParams = {}
): Promise<CampaignListResult> {
  // Filtre par statut métier : REST uniquement (CM confond publication / métier)
  if (params.statuses?.length) {
    return listCampaignsViaRest(token, params);
  }

  try {
    const cm = await listEntries(token, UID.sponsoredCampaign, buildCampaignListCmParams(params));
    const rows = (cm?.results ?? []) as Record<string, unknown>[];
    const total = paginationTotal(cm as Record<string, unknown>, rows.length);

    if (rows.length > 0 || total > 0) {
      const statusMap = await fetchCampaignStatusMap(
        token,
        rows.map((r) => String(r.documentId ?? ""))
      );
      return {
        campaigns: mapRowsWithStatuses(rows, statusMap),
        total,
      };
    }
  } catch {
    /* repli REST */
  }

  return listCampaignsViaRest(token, params);
}

async function listCampaignsViaRest(
  token: string,
  params: CampaignListParams
): Promise<CampaignListResult> {
  const qs = buildCampaignListRestQuery(params);
  const res = await strapiRestGet(token, `/api/sponsored-campaigns?${qs}`);

  if (!res.ok) {
    return { campaigns: [], total: 0 };
  }

  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  const rows = (json.data ?? []) as Record<string, unknown>[];

  return {
    campaigns: rows.map((row) => mapCampaignFromRecord(row)),
    total: paginationTotal(json, rows.length),
  };
}
