import type { CampaignStatus } from "@/components/pages/sponsored/CampaignStatusBadge";

export interface CampaignListParams {
  page?: number;
  pageSize?: number;
  sort?: string;
  advertiserDocumentId?: string;
  sponsorshipModel?: string;
  statuses?: CampaignStatus[];
  dateFrom?: string;
  dateTo?: string;
}

const CM_POPULATE = {
  "populate[article][fields][0]": "title",
  "populate[article][fields][1]": "documentId",
  "populate[advertiser][fields][0]": "company_name",
  "populate[advertiser][fields][1]": "documentId",
} as const;

/** Champs CM — documentId requis pour les liens fiche campagne. */
const CM_FIELDS = {
  "fields[0]": "documentId",
  "fields[1]": "status",
  "fields[2]": "sponsorshipModel",
  "fields[3]": "startAt",
  "fields[4]": "endAt",
  "fields[5]": "priceAmount",
} as const;

function applyListFilters(
  target: Record<string, string | number>,
  params: CampaignListParams
) {
  if (params.advertiserDocumentId) {
    target["filters[advertiser][documentId][$eq]"] = params.advertiserDocumentId;
  }
  if (params.sponsorshipModel) {
    target["filters[sponsorshipModel][$eq]"] = params.sponsorshipModel;
  }
  if (params.dateFrom) {
    target["filters[startAt][$gte]"] = `${params.dateFrom}T00:00:00.000Z`;
  }
  if (params.dateTo) {
    target["filters[startAt][$lte]"] = `${params.dateTo}T23:59:59.999Z`;
  }
  // Ne pas filtrer par statut métier via CM (champ réservé à la publication).
}

/** Paramètres Content Manager — liste fiable avec JWT admin. */
export function buildCampaignListCmParams(params: CampaignListParams): Record<string, string | number> {
  const out: Record<string, string | number> = {
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 25,
    sort: params.sort ?? "createdAt:desc",
    ...CM_FIELDS,
    ...CM_POPULATE,
  };
  applyListFilters(out, params);
  return out;
}

/** Query REST Strapi — statut métier fiable (fallback). */
export function buildCampaignListRestQuery(params: CampaignListParams): string {
  const p = new URLSearchParams();
  p.set("pagination[page]", String(params.page ?? 1));
  p.set("pagination[pageSize]", String(params.pageSize ?? 25));
  p.set("sort[0]", params.sort ?? "createdAt:desc");
  p.set("populate[article][fields][0]", "title");
  p.set("populate[article][fields][1]", "documentId");
  p.set("populate[advertiser][fields][0]", "company_name");
  p.set("populate[advertiser][fields][1]", "documentId");
  p.set("fields[0]", "documentId");
  p.set("fields[1]", "status");
  p.set("fields[2]", "sponsorshipModel");
  p.set("fields[3]", "startAt");
  p.set("fields[4]", "endAt");
  p.set("fields[5]", "priceAmount");

  if (params.advertiserDocumentId) {
    p.set("filters[advertiser][documentId][$eq]", params.advertiserDocumentId);
  }
  if (params.sponsorshipModel) {
    p.set("filters[sponsorshipModel][$eq]", params.sponsorshipModel);
  }
  if (params.dateFrom) {
    p.set("filters[startAt][$gte]", `${params.dateFrom}T00:00:00.000Z`);
  }
  if (params.dateTo) {
    p.set("filters[startAt][$lte]", `${params.dateTo}T23:59:59.999Z`);
  }
  params.statuses?.forEach((s, i) => p.set(`filters[status][$in][${i}]`, s));

  return p.toString();
}
