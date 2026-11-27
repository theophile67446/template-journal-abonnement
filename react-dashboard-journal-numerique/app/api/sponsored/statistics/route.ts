/**
 * GET /api/sponsored/statistics?from=YYYY-MM-DD&to=YYYY-MM-DD
 * Analytics globales — données next-journal-numerique (collect) agrégées Strapi
 */
import { NextRequest, NextResponse } from "next/server";
import { getValidSession, sessionExpiredResponse } from "@/lib/auth-session";
import { strapiRestGet } from "@/lib/sponsored/rest";
import {
  fetchAnalyticsDailies,
  fetchAnalyticsEvents,
} from "@/lib/sponsored/analytics-query";

async function safeJson(res: Response) {
  if (!res.ok) return {};
  return res.json().catch(() => ({}));
}

function todayUTC(): string {
  return new Date().toISOString().slice(0, 10);
}

function daysAgo(n: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

type DailyAgg = {
  date: string;
  pageViews: number;
  outboundClicks: number;
  uniqueSessions: number;
  readCompleteCount: number;
  conversionCount: number;
  dwellSum: number;
  dwellCount: number;
};

function emptyDaily(date: string): DailyAgg {
  return {
    date,
    pageViews: 0,
    outboundClicks: 0,
    uniqueSessions: 0,
    readCompleteCount: 0,
    conversionCount: 0,
    dwellSum: 0,
    dwellCount: 0,
  };
}

function fillDateRange(from: string, to: string, map: Map<string, DailyAgg>): DailyAgg[] {
  const out: DailyAgg[] = [];
  const cur = new Date(`${from}T12:00:00.000Z`);
  const end = new Date(`${to}T12:00:00.000Z`);
  while (cur <= end) {
    const key = cur.toISOString().slice(0, 10);
    out.push(map.get(key) ?? emptyDaily(key));
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return out;
}

export async function GET(req: NextRequest) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const { searchParams } = new URL(req.url);
  const to = searchParams.get("to") ?? todayUTC();
  const from = searchParams.get("from") ?? daysAgo(30);
  const advertiserDocumentId = searchParams.get("advertiserDocumentId") ?? undefined;

  try {
    const campaignsUrl = new URLSearchParams({
      "fields[0]": "status",
      "fields[1]": "priceAmount",
      "fields[2]": "sponsorshipModel",
      "populate[article][fields][0]": "title",
      "populate[advertiser][fields][0]": "company_name",
      "pagination[limit]": "500",
    });
    if (advertiserDocumentId) {
      campaignsUrl.set("filters[advertiser][documentId][$eq]", advertiserDocumentId);
    }

    const [campaignsRes, dailies, events] = await Promise.all([
      strapiRestGet(session.strapiToken, `/api/sponsored-campaigns?${campaignsUrl}`),
      fetchAnalyticsDailies(session.strapiToken, { from, to, limit: 10000, advertiserDocumentId }),
      fetchAnalyticsEvents(session.strapiToken, { from, to, limit: 10000 }),
    ]);

    const campaigns: Record<string, unknown>[] = (await safeJson(campaignsRes)).data ?? [];

    const statusCount: Record<string, number> = {};
    const revenueByModel: Record<string, number> = {};
    let totalRevenue = 0;

    for (const c of campaigns) {
      const s = String(c.status ?? "unknown");
      statusCount[s] = (statusCount[s] ?? 0) + 1;
      if (c.status === "active" || c.status === "completed") {
        const amt = Number(c.priceAmount) || 0;
        totalRevenue += amt;
        const model = String(c.sponsorshipModel ?? "other");
        revenueByModel[model] = (revenueByModel[model] ?? 0) + amt;
      }
    }

    const dailyMap = new Map<string, DailyAgg>();
    const campaignStats: Record<
      string,
      {
        documentId: string;
        title: string;
        advertiserName: string;
        model: string;
        pageViews: number;
        clicks: number;
        conversions: number;
        readComplete: number;
        sessions: number;
      }
    > = {};
    const articleStats: Record<string, { title: string; pageViews: number; clicks: number }> = {};
    const advertiserStats: Record<string, { name: string; pageViews: number; clicks: number }> = {};
    const modelStats: Record<string, { pageViews: number; clicks: number; conversions: number }> = {};
    const referrerCount: Record<string, number> = {};

    for (const d of dailies) {
      const date = String(d.date ?? "");
      if (!date) continue;

      const pv = Number(d.pageViews ?? 0);
      const clicks = Number(d.outboundClicks ?? 0);
      const sessions = Number(d.uniqueSessions ?? 0);
      const readComplete = Number(d.readCompleteCount ?? 0);
      const conv = Number(d.conversionCount ?? 0);
      const dwell = Number(d.avgDwellSeconds ?? 0);

      const agg = dailyMap.get(date) ?? emptyDaily(date);
      agg.pageViews += pv;
      agg.outboundClicks += clicks;
      agg.uniqueSessions += sessions;
      agg.readCompleteCount += readComplete;
      agg.conversionCount += conv;
      if (dwell > 0) {
        agg.dwellSum += dwell;
        agg.dwellCount += 1;
      }
      dailyMap.set(date, agg);

      const camp = d.campaign as Record<string, unknown> | undefined;
      const campId = String(camp?.documentId ?? "");
      const model = String(camp?.sponsorshipModel ?? "unknown");
      const article = camp?.article as Record<string, unknown> | undefined;
      const advertiser = camp?.advertiser as Record<string, unknown> | undefined;
      const title = String(article?.title ?? "Sans titre");
      const advName = String(advertiser?.company_name ?? "-");

      if (campId) {
        if (!campaignStats[campId]) {
          campaignStats[campId] = {
            documentId: campId,
            title,
            advertiserName: advName,
            model,
            pageViews: 0,
            clicks: 0,
            conversions: 0,
            readComplete: 0,
            sessions: 0,
          };
        }
        campaignStats[campId].pageViews += pv;
        campaignStats[campId].clicks += clicks;
        campaignStats[campId].conversions += conv;
        campaignStats[campId].readComplete += readComplete;
        campaignStats[campId].sessions += sessions;
      }

      if (title) {
        if (!articleStats[title]) articleStats[title] = { title, pageViews: 0, clicks: 0 };
        articleStats[title].pageViews += pv;
        articleStats[title].clicks += clicks;
      }

      if (advName && advName !== "-") {
        if (!advertiserStats[advName]) advertiserStats[advName] = { name: advName, pageViews: 0, clicks: 0 };
        advertiserStats[advName].pageViews += pv;
        advertiserStats[advName].clicks += clicks;
      }

      if (!modelStats[model]) modelStats[model] = { pageViews: 0, clicks: 0, conversions: 0 };
      modelStats[model].pageViews += pv;
      modelStats[model].clicks += clicks;
      modelStats[model].conversions += conv;

      const refs = d.topReferrers as { referrer?: string; count?: number }[] | null;
      if (Array.isArray(refs)) {
        for (const r of refs) {
          if (r?.referrer) referrerCount[r.referrer] = (referrerCount[r.referrer] ?? 0) + (r.count ?? 1);
        }
      }
    }

    const eventBreakdown: Record<string, number> = {
      page_view: 0,
      outbound_click: 0,
      read_progress: 0,
      read_complete: 0,
    };
    const hourlyActivity = Array.from({ length: 24 }, (_, hour) => ({ hour, events: 0 }));

    for (const e of events) {
      const type = String(e.eventType ?? "other");
      eventBreakdown[type] = (eventBreakdown[type] ?? 0) + 1;

      const at = String(e.eventAt ?? "");
      if (at) {
        const h = new Date(at).getHours();
        if (h >= 0 && h < 24) hourlyActivity[h].events += 1;
      }

      const payload = e.payload as Record<string, unknown> | undefined;
      const referrer = payload?.referrer ? String(payload.referrer) : null;
      if (referrer) referrerCount[referrer] = (referrerCount[referrer] ?? 0) + 1;
    }

    const dailySeries = fillDateRange(from, to, dailyMap).map((d) => ({
      date: d.date,
      pageViews: d.pageViews,
      outboundClicks: d.outboundClicks,
      uniqueSessions: d.uniqueSessions,
      readCompleteCount: d.readCompleteCount,
      conversionCount: d.conversionCount,
      ctr: d.pageViews > 0 ? round2((d.outboundClicks / d.pageViews) * 100) : 0,
      avgDwellSeconds: d.dwellCount > 0 ? round2(d.dwellSum / d.dwellCount) : 0,
      readCompleteRate: d.pageViews > 0 ? round2((d.readCompleteCount / d.pageViews) * 100) : 0,
    }));

    const totalPageViews = dailySeries.reduce((s, d) => s + d.pageViews, 0);
    const totalClicks = dailySeries.reduce((s, d) => s + d.outboundClicks, 0);
    const totalSessions = dailySeries.reduce((s, d) => s + d.uniqueSessions, 0);
    const totalReadComplete = dailySeries.reduce((s, d) => s + d.readCompleteCount, 0);
    const totalConversions = dailySeries.reduce((s, d) => s + d.conversionCount, 0);
    const avgCTR = totalPageViews > 0 ? round2((totalClicks / totalPageViews) * 100) : 0;
    const readCompleteRate = totalPageViews > 0 ? round2((totalReadComplete / totalPageViews) * 100) : 0;
    const avgDwellSeconds =
      dailySeries.filter((d) => d.avgDwellSeconds > 0).length > 0
        ? round2(
            dailySeries.reduce((s, d) => s + d.avgDwellSeconds, 0) /
              dailySeries.filter((d) => d.avgDwellSeconds > 0).length
          )
        : 0;

    const topCampaigns = Object.values(campaignStats)
      .map((c) => ({
        ...c,
        ctr: c.pageViews > 0 ? round2((c.clicks / c.pageViews) * 100) : 0,
      }))
      .sort((a, b) => b.pageViews - a.pageViews)
      .slice(0, 10);

    const topArticles = Object.values(articleStats)
      .sort((a, b) => b.pageViews - a.pageViews)
      .slice(0, 10);

    const topAdvertisers = Object.values(advertiserStats)
      .map((a) => ({
        ...a,
        ctr: a.pageViews > 0 ? round2((a.clicks / a.pageViews) * 100) : 0,
      }))
      .sort((a, b) => b.pageViews - a.pageViews)
      .slice(0, 10);

    const topReferrers = Object.entries(referrerCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([referrer, count]) => ({ referrer, count }));

    const modelPerformance = Object.entries(modelStats)
      .map(([model, v]) => ({
        model,
        pageViews: v.pageViews,
        clicks: v.clicks,
        conversions: v.conversions,
        ctr: v.pageViews > 0 ? round2((v.clicks / v.pageViews) * 100) : 0,
      }))
      .sort((a, b) => b.pageViews - a.pageViews);

    const eventTypes = Object.entries(eventBreakdown)
      .filter(([, count]) => count > 0)
      .map(([eventType, count]) => ({ eventType, count }));

    return NextResponse.json({
      period: { from, to },
      totals: {
        totalPageViews,
        totalClicks,
        totalSessions,
        totalReadComplete,
        totalConversions,
        avgCTR,
        readCompleteRate,
        avgDwellSeconds,
        totalRevenue,
        totalCampaigns: campaigns.length,
        activeCampaigns: (statusCount.active ?? 0) + (statusCount.boost_ended ?? 0),
        eventsCollected: events.length,
      },
      dailySeries,
      eventTypes,
      hourlyActivity,
      topCampaigns,
      topArticles,
      topAdvertisers,
      topReferrers,
      modelPerformance,
      statusCount,
      revenueByModel,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
