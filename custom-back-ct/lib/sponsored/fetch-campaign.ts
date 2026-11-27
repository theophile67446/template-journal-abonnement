import "server-only";

import { unwrapEntry } from "@/lib/breaking-news-admin";
import type { CampaignFull } from "@/components/pages/sponsored/CampaignDetail";
import { getEntry, UID } from "@/lib/strapi";
import { normalizeCampaignBusinessStatus } from "@/lib/sponsored/campaign-status";
import { fetchCampaignStatusMap } from "@/lib/sponsored/enrich-campaign-status";
import { strapiRestGet } from "@/lib/sponsored/rest";

/** Content Manager — JWT admin fiable (REST /api renvoie 401 avec ce token). */
const CM_DETAIL_PARAMS: Record<string, string> = {
  "fields[0]": "documentId",
  "fields[1]": "status",
  "fields[2]": "sponsorshipModel",
  "fields[3]": "startAt",
  "fields[4]": "endAt",
  "fields[5]": "boostDays",
  "fields[6]": "priceAmount",
  "fields[7]": "priceCurrency",
  "fields[8]": "contractReference",
  "populate[article][fields][0]": "title",
  "populate[article][fields][1]": "slug",
  "populate[article][fields][2]": "documentId",
  "populate[advertiser][fields][0]": "company_name",
  "populate[advertiser][fields][1]": "documentId",
  "populate[adPackage][fields][0]": "name",
  "populate[adPackage][fields][1]": "documentId",
};

const REST_POPULATE =
  "populate[article][fields][0]=title&populate[article][fields][1]=slug&populate[article][fields][2]=documentId&populate[advertiser][fields][0]=company_name&populate[advertiser][fields][1]=documentId&populate[adPackage][fields][0]=name&populate[adPackage][fields][1]=documentId";

function mapToCampaignFull(raw: Record<string, unknown>, fallbackId: string): CampaignFull {
  const article = raw.article as Record<string, unknown> | null | undefined;
  const advertiser = raw.advertiser as Record<string, unknown> | null | undefined;
  const adPackage = raw.adPackage as Record<string, unknown> | null | undefined;

  return {
    documentId: String(raw.documentId ?? fallbackId),
    status: String(raw.status ?? "draft"),
    sponsorshipModel: String(raw.sponsorshipModel ?? "evergreen"),
    startAt: (raw.startAt as string) ?? null,
    endAt: (raw.endAt as string) ?? null,
    boostDays: raw.boostDays != null ? Number(raw.boostDays) : null,
    priceAmount: raw.priceAmount != null ? Number(raw.priceAmount) : null,
    priceCurrency: String(raw.priceCurrency ?? "XAF"),
    contractRef: String(raw.contractReference ?? raw.contractRef ?? "") || null,
    article: article
      ? {
          documentId: String(article.documentId ?? ""),
          title: article.title ? String(article.title) : undefined,
          slug: article.slug ? String(article.slug) : undefined,
        }
      : null,
    advertiser: advertiser
      ? {
          documentId: String(advertiser.documentId ?? ""),
          name: String(advertiser.company_name ?? advertiser.name ?? ""),
        }
      : null,
    adPackage: adPackage
      ? {
          documentId: String(adPackage.documentId ?? ""),
          name: adPackage.name ? String(adPackage.name) : undefined,
        }
      : null,
  };
}

async function fetchCampaignViaRest(
  token: string,
  documentId: string
): Promise<Record<string, unknown> | null> {
  try {
    const res = await strapiRestGet(
      token,
      `/api/sponsored-campaigns?filters[documentId][$eq]=${encodeURIComponent(documentId)}&${REST_POPULATE}&pagination[limit]=1`
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { data?: Record<string, unknown>[] };
    return json.data?.[0] ?? null;
  } catch {
    return null;
  }
}

/** Charge une campagne — CM (JWT admin) puis repli REST + statut métier. */
export async function fetchCampaignForAdmin(
  token: string,
  documentId: string
): Promise<CampaignFull | null> {
  let raw: Record<string, unknown> | null = null;

  try {
    const cm = await getEntry(token, UID.sponsoredCampaign, documentId, CM_DETAIL_PARAMS);
    raw = unwrapEntry(cm);
  } catch {
    raw = null;
  }

  if (!raw?.documentId) {
    raw = await fetchCampaignViaRest(token, documentId);
  }

  if (!raw?.documentId) return null;

  const resolvedId = String(raw.documentId);
  const statusMap = await fetchCampaignStatusMap(token, [resolvedId]);
  const businessStatus = normalizeCampaignBusinessStatus(
    raw.status,
    statusMap.get(resolvedId)
  );

  return mapToCampaignFull({ ...raw, status: businessStatus }, resolvedId);
}

/** Extrait le documentId depuis une réponse CM POST/PUT. */
export { documentIdFromCmResponse } from "@/lib/sponsored/cm-response";

/** Normalise une réponse REST/CM brute (ex. proxy client). */
export function campaignFullFromEntry(
  raw: Record<string, unknown> | null | undefined,
  fallbackId: string
): CampaignFull | null {
  const entry = unwrapEntry(raw);
  if (!entry?.documentId) return null;
  return mapToCampaignFull(entry, fallbackId);
}
