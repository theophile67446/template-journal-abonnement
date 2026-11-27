import type { Campaign } from "@/components/pages/sponsored/CampaignsList";

/** Normalise une entrée campagne REST (statut métier fiable). */
export function mapCampaignFromRecord(item: Record<string, unknown>): Campaign {
  const adv = item.advertiser as Record<string, unknown> | null | undefined;
  const art = item.article as Record<string, unknown> | null | undefined;

  return {
    documentId: String(item.documentId ?? item.id ?? ""),
    status: item.status as Campaign["status"],
    sponsorshipModel: item.sponsorshipModel as Campaign["sponsorshipModel"],
    startAt: (item.startAt as string) ?? null,
    endAt: (item.endAt as string) ?? null,
    priceAmount: item.priceAmount != null ? Number(item.priceAmount) : null,
    article: art
      ? { documentId: String(art.documentId ?? ""), title: art.title as string | undefined }
      : null,
    advertiser: adv
      ? {
          documentId: String(adv.documentId ?? ""),
          name: String(adv.company_name ?? adv.name ?? adv.documentId ?? ""),
        }
      : null,
  };
}

/** @deprecated Préférer mapCampaignFromRecord — le CM renvoie un faux `status` (publication). */
export const mapCampaignFromCm = mapCampaignFromRecord;

/** Total depuis réponse CM (`pagination`) ou REST (`meta.pagination`). */
export function paginationTotal(json: Record<string, unknown>, fallback = 0): number {
  const cm = json.pagination as { total?: number } | undefined;
  if (typeof cm?.total === "number") return cm.total;
  const meta = json.meta as { pagination?: { total?: number } } | undefined;
  if (typeof meta?.pagination?.total === "number") return meta.pagination.total;
  const data = json.data ?? json.results;
  return Array.isArray(data) ? data.length : fallback;
}
