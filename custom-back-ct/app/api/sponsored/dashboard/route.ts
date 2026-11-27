/**
 * CT-DOC-SPONSOR-001 §M6.3 — API proxy dashboard sponsoring
 *
 * GET /api/sponsored/dashboard?from=YYYY-MM-DD&to=YYYY-MM-DD
 *
 * Agrège côté serveur (Next.js → Strapi) les données nécessaires aux 10 widgets KPI.
 * Ne jamais appeler Strapi directement depuis un Client Component.
 */

import { NextRequest, NextResponse } from "next/server";
import { getValidSession, sessionExpiredResponse } from "@/lib/auth-session";
import { strapiRestGet } from "@/lib/sponsored/rest";
import { fetchAnalyticsDailies } from "@/lib/sponsored/analytics-query";

const STRAPI = process.env.STRAPI_URL ?? "http://localhost:1337";

function strapiGet(token: string, path: string) {
  return fetch(`${STRAPI}${path}`, {
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    cache: "no-store",
  });
}

export async function GET(req: NextRequest) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const { searchParams } = new URL(req.url);
  const to   = searchParams.get("to")   ?? todayUTC();
  const from = searchParams.get("from") ?? daysAgo(30);

  try {
    // -------------------------------------------------------------------------
    // Requêtes parallèles vers Strapi REST API
    // -------------------------------------------------------------------------

    // 1. Campagnes actives (count by status)
    const [
      campaignsRes,
      dailies,
      advertisersRes,
      alertsRes,
      expiringRes,
    ] = await Promise.all([
      strapiGet(
        session.strapiToken,
        `/api/sponsored-campaigns?fields[0]=status&fields[1]=endAt&fields[2]=priceAmount&fields[3]=sponsorshipModel&populate[article][fields][0]=title&populate[article][fields][1]=slug&populate[advertiser][fields][0]=company_name&populate[advertiser][fields][1]=documentId&pagination[limit]=500`
      ),
      fetchAnalyticsDailies(session.strapiToken, { from, to, limit: 5000 }),
      strapiGet(
        session.strapiToken,
        `/api/advertisers?fields[0]=company_name&fields[1]=documentId&pagination[limit]=200`
      ),
      strapiGet(
        session.strapiToken,
        `/api/sponsored-lifecycle-logs?filters[action][$in][0]=low_ctr_alert&filters[action][$in][1]=no_traffic_alert&filters[executedAt][$gte]=${daysAgo(7)}&populate[campaign][fields][0]=documentId&sort[0]=executedAt:desc&pagination[limit]=50`
      ),
      strapiGet(
        session.strapiToken,
        `/api/sponsored-campaigns?filters[status][$eq]=active&filters[endAt][$lte]=${daysAhead(7)}&fields[0]=endAt&fields[1]=status&populate[article][fields][0]=title&pagination[limit]=50`
      ),
    ]);

    const campaigns: any[]  = (await safeJson(campaignsRes))?.data ?? [];
    const advertisers: any[] = (await safeJson(advertisersRes))?.data ?? [];
    const alertLogs: any[]  = (await safeJson(alertsRes))?.data ?? [];
    const expiring: any[]   = (await safeJson(expiringRes))?.data ?? [];

    // -------------------------------------------------------------------------
    // Widget 1 — Campagnes actives (count by status)
    // -------------------------------------------------------------------------
    const statusCount: Record<string, number> = {};
    for (const c of campaigns) {
      const s = c.status ?? "unknown";
      statusCount[s] = (statusCount[s] ?? 0) + 1;
    }

    // -------------------------------------------------------------------------
    // Widget 2,3,4,5 — Vues / Clics / CTR / Conversions (agrégats période)
    // -------------------------------------------------------------------------
    let totalPageViews   = 0;
    let totalClicks      = 0;
    let totalConversions = 0;
    const ctrValues: number[] = [];

    // Cartes par campagne pour top articles & annonceurs
    const articleStats: Record<string, { title: string; slug?: string; pageViews: number }> = {};
    const advertiserStats: Record<string, { name: string; pageViews: number; ctrSum: number; ctrCount: number }> = {};
    const referrerCount: Record<string, number> = {};

    for (const d of dailies) {
      const pv = Number(d.pageViews ?? 0);
      const clicks = Number(d.outboundClicks ?? 0);
      const conv = Number(d.conversionCount ?? 0);
      const ctr = Number(d.ctr ?? 0);

      totalPageViews += pv;
      totalClicks += clicks;
      totalConversions += conv;
      if (pv > 0) ctrValues.push(ctr);

      const camp = d.campaign as Record<string, unknown> | undefined;
      const article = camp?.article as Record<string, unknown> | undefined;
      const advertiser = camp?.advertiser as Record<string, unknown> | undefined;

      const articleTitle = article?.title ? String(article.title) : undefined;
      const articleSlug = article?.slug ? String(article.slug) : undefined;
      if (articleTitle) {
        const key = articleTitle;
        if (!articleStats[key]) articleStats[key] = { title: articleTitle, slug: articleSlug, pageViews: 0 };
        articleStats[key].pageViews += pv;
      }

      const advName = advertiser?.company_name
        ? String(advertiser.company_name)
        : advertiser?.name
          ? String(advertiser.name)
          : undefined;
      const advId = advertiser?.documentId ? String(advertiser.documentId) : undefined;
      if (advName && advId) {
        if (!advertiserStats[advId]) advertiserStats[advId] = { name: advName, pageViews: 0, ctrSum: 0, ctrCount: 0 };
        advertiserStats[advId].pageViews += pv;
        if (pv > 0) { advertiserStats[advId].ctrSum += ctr; advertiserStats[advId].ctrCount++; }
      }

      // Top referrers
      if (Array.isArray(d.topReferrers)) {
        for (const r of d.topReferrers as { referrer?: string; count?: number }[]) {
          if (r?.referrer) referrerCount[r.referrer] = (referrerCount[r.referrer] ?? 0) + (r.count ?? 1);
        }
      }
    }

    const avgCTR = ctrValues.length > 0
      ? Math.round((ctrValues.reduce((s, v) => s + v, 0) / ctrValues.length) * 100) / 100
      : 0;

    // -------------------------------------------------------------------------
    // Widget 6 — Top 5 articles
    // -------------------------------------------------------------------------
    const topArticles = Object.values(articleStats)
      .sort((a, b) => b.pageViews - a.pageViews)
      .slice(0, 5);

    // -------------------------------------------------------------------------
    // Widget 7 — Top 5 annonceurs
    // -------------------------------------------------------------------------
    const topAdvertisers = Object.entries(advertiserStats)
      .map(([id, v]) => ({
        documentId: id,
        name: v.name,
        pageViews: v.pageViews,
        avgCTR: v.ctrCount > 0 ? Math.round((v.ctrSum / v.ctrCount) * 100) / 100 : 0,
      }))
      .sort((a, b) => b.pageViews - a.pageViews)
      .slice(0, 5);

    // -------------------------------------------------------------------------
    // Widget 8 — Top 5 sources de trafic
    // -------------------------------------------------------------------------
    const topReferrers = Object.entries(referrerCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([referrer, count]) => ({ referrer, count }));

    // -------------------------------------------------------------------------
    // Widget 9 — Expirations et alertes
    // -------------------------------------------------------------------------
    const expiringCampaigns = expiring.map((c: any) => ({
      documentId: c.documentId,
      articleTitle: c.article?.title ?? "",
      endAt: c.endAt,
    }));

    const alerts = alertLogs.map((l: any) => ({
      action: l.action,
      campaignDocumentId: l.campaign?.documentId,
      executedAt: l.executedAt,
    }));

    // -------------------------------------------------------------------------
    // Widget 10 — Revenus période (sum priceAmount WHERE status active/completed)
    // -------------------------------------------------------------------------
    const activeCampaigns = campaigns.filter(
      (c: any) => c.status === "active" || c.status === "completed"
    );
    const totalRevenue = activeCampaigns.reduce(
      (s: number, c: any) => s + (Number(c.priceAmount) || 0),
      0
    );
    const revenueByModel: Record<string, number> = {};
    for (const c of activeCampaigns) {
      const model = c.sponsorshipModel ?? "other";
      revenueByModel[model] = (revenueByModel[model] ?? 0) + (Number(c.priceAmount) || 0);
    }

    // -------------------------------------------------------------------------
    // Réponse consolidée
    // -------------------------------------------------------------------------
    return NextResponse.json({
      period: { from, to },
      statusCount,
      totalPageViews,
      totalClicks,
      avgCTR,
      totalConversions,
      topArticles,
      topAdvertisers,
      topReferrers,
      expiringCampaigns,
      alerts,
      revenue: { total: totalRevenue, byModel: revenueByModel },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// ---------------------------------------------------------------------------
// Utilitaires
// ---------------------------------------------------------------------------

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

function daysAhead(n: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
