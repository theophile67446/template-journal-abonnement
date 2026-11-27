/**
 * Résumé tableau de bord sponsoring (SSR)
 */
import { strapiRestGet } from "@/lib/sponsored/rest";
import { fetchAnalyticsDailies } from "@/lib/sponsored/analytics-query";

export interface SponsoringOverview {
  totalCampaigns: number;
  activeCampaigns: number;
  scheduledCampaigns: number;
  totalPageViews: number;
  totalClicks: number;
  avgCTR: number;
}

function todayUTC(): string {
  return new Date().toISOString().slice(0, 10);
}

function daysAgo(n: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

export async function getSponsoringOverview(token: string): Promise<SponsoringOverview> {
  const from = daysAgo(30);
  const to = todayUTC();

  const [campaignsRes, dailies] = await Promise.all([
    strapiRestGet(
      token,
      "/api/sponsored-campaigns?fields[0]=status&pagination[limit]=500"
    ).catch(() => null),
    fetchAnalyticsDailies(token, { from, to, limit: 5000, populateCampaign: false }).catch(
      () => [] as Record<string, unknown>[]
    ),
  ]);

  const campaignsJson = campaignsRes?.ok
    ? ((await campaignsRes.json().catch(() => ({}))) as {
        data?: Record<string, unknown>[];
        meta?: { pagination?: { total?: number } };
      })
    : { data: [] };

  const campaigns = campaignsJson.data ?? [];
  const totalCampaigns = campaignsJson.meta?.pagination?.total ?? campaigns.length;

  let activeCampaigns = 0;
  let scheduledCampaigns = 0;
  for (const c of campaigns) {
    const s = String(c.status ?? "");
    if (s === "active" || s === "boost_ended") activeCampaigns++;
    if (s === "scheduled") scheduledCampaigns++;
  }

  const dailiesList = Array.isArray(dailies) ? dailies : [];
  let totalPageViews = 0;
  let totalClicks = 0;
  const ctrValues: number[] = [];

  for (const d of dailiesList) {
    const pv = Number(d.pageViews ?? 0);
    const clicks = Number(d.outboundClicks ?? 0);
    totalPageViews += pv;
    totalClicks += clicks;
    if (pv > 0) ctrValues.push(Number(d.ctr ?? 0));
  }

  const avgCTR =
    ctrValues.length > 0
      ? Math.round((ctrValues.reduce((s, v) => s + v, 0) / ctrValues.length) * 100) / 100
      : 0;

  return {
    totalCampaigns,
    activeCampaigns,
    scheduledCampaigns,
    totalPageViews,
    totalClicks,
    avgCTR,
  };
}

const FR_DAYS = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];
const FR_MONTHS = [
  "janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre",
];

function fmtNum(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)} M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)} k`;
  return String(n);
}

export function formatSponsoringOverviewLine(o: SponsoringOverview): string {
  const d = new Date();
  const today = `${FR_DAYS[d.getDay()]} ${d.getDate()} ${FR_MONTHS[d.getMonth()]} ${d.getFullYear()}`;

  const parts = [
    today,
    `${o.totalCampaigns} campagne${o.totalCampaigns !== 1 ? "s" : ""}`,
    `${o.activeCampaigns} active${o.activeCampaigns !== 1 ? "s" : ""}`,
    o.scheduledCampaigns > 0 ? `${o.scheduledCampaigns} planifiée${o.scheduledCampaigns !== 1 ? "s" : ""}` : null,
    `${fmtNum(o.totalPageViews)} vues (30j)`,
    `${fmtNum(o.totalClicks)} clics`,
    o.avgCTR > 0 ? `CTR ${o.avgCTR} %` : null,
  ].filter(Boolean);

  return parts.join(" · ");
}
