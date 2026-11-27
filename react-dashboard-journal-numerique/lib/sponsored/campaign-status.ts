import type { CampaignStatus } from "@/components/pages/sponsored/CampaignStatusBadge";

/** Statuts empêchant une nouvelle campagne sur le même article. */
export const BLOCKING_CAMPAIGN_STATUSES: CampaignStatus[] = [
  "draft",
  "scheduled",
  "active",
  "boost_ended",
];

const BLOCKING_SET = new Set<string>(BLOCKING_CAMPAIGN_STATUSES);

export function isBlockingCampaignStatus(status: unknown): boolean {
  return typeof status === "string" && BLOCKING_SET.has(status);
}

export const CM_PUBLICATION_STATUSES = new Set(["published", "modified"]);

/** Le CM confond parfois statut publication / métier — préférer REST si ambigu. */
export function normalizeCampaignBusinessStatus(
  raw: unknown,
  restStatus?: string | null
): CampaignStatus {
  if (restStatus && isBlockingCampaignStatus(restStatus)) return restStatus as CampaignStatus;
  if (typeof raw === "string" && isBlockingCampaignStatus(raw)) return raw as CampaignStatus;
  if (restStatus && typeof restStatus === "string") return restStatus as CampaignStatus;
  if (typeof raw === "string" && raw && !CM_PUBLICATION_STATUSES.has(raw)) {
    return raw as CampaignStatus;
  }
  return "draft";
}
