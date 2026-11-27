/**
 * CT-DOC-SPONSOR-001 — Services de lecture dashboard (§M5.3, §M5.4)
 *
 * Règles :
 *   - Toujours partir des agrégats daily (pré-calculés) pour les jours < today.
 *   - Fusionner avec les events live du jour J (§M5.2).
 *   - getCampaignBenchmark ne doit jamais exposer les données des autres campagnes.
 *   - Les alertes sont écrites dans sponsored-lifecycle-log (R-05, append-only).
 */

import type { Core } from '@strapi/strapi';

// ---------------------------------------------------------------------------
// Types retour
// ---------------------------------------------------------------------------

export interface DailyPoint {
  date: string;
  pageViews: number;
  outboundClicks: number;
  uniqueSessions: number;
  readCompleteCount: number;
  avgDwellSeconds: number;
  ctr: number;
  conversionCount: number;
}

export interface TopReferrer {
  referrer: string;
  count: number;
}

export interface CampaignStats {
  campaignId: string;
  from: string;
  to: string;
  totalPageViews: number;
  totalClicks: number;
  totalUniqueSessions: number;
  totalReadComplete: number;
  totalConversions: number;
  avgCTR: number;
  avgDwellSeconds: number;
  topReferrers: TopReferrer[];
  daily: DailyPoint[];
  expiringsSoon: boolean;
  alerts: string[];
}

export interface CampaignSummary {
  campaignId: string;
  documentId: string;
  totalPageViews: number;
  totalClicks: number;
  ctr: number;
  totalConversions: number;
}

export interface AdvertiserStats {
  advertiserId: string;
  from: string;
  to: string;
  totalPageViews: number;
  totalClicks: number;
  totalConversions: number;
  avgCTR: number;
  campaigns: CampaignSummary[];
}

export interface MetricBenchmark {
  campaign: number;
  median: number;
  percentile: number; // 0–100
}

export interface BenchmarkResult {
  campaignId: string;
  sponsorshipModel: string;
  pageViews: MetricBenchmark;
  ctr: MetricBenchmark;
}

// ---------------------------------------------------------------------------
// Utilitaires
// ---------------------------------------------------------------------------

function todayUTC(): string {
  return new Date().toISOString().slice(0, 10);
}

function roundTwo(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Percentile d'une valeur dans un tableau trié croissant.
 * Retourne 0–100.
 */
function percentileOf(value: number, sorted: number[]): number {
  if (sorted.length === 0) return 0;
  const below = sorted.filter((v) => v < value).length;
  return Math.round((below / sorted.length) * 100);
}

function median(sorted: number[]): number {
  if (sorted.length === 0) return 0;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

/** Fusionne les topReferrers de plusieurs jours (somme par referrer). */
function mergeTopReferrers(
  lists: (TopReferrer[] | null | undefined)[]
): TopReferrer[] {
  const acc = new Map<string, number>();
  for (const list of lists) {
    if (!list) continue;
    for (const { referrer, count } of list) {
      acc.set(referrer, (acc.get(referrer) ?? 0) + count);
    }
  }
  return [...acc.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([referrer, count]) => ({ referrer, count }));
}

// ---------------------------------------------------------------------------
// Agrégation live events du jour courant via Knex
// ---------------------------------------------------------------------------

async function liveToday(
  strapi: Core.Strapi,
  campaignId: number,
  date: string
): Promise<DailyPoint> {
  const knex = (strapi.db as any).connection;
  const table = 'sponsored_analytics_events';
  const lnkTable = 'sponsored_analytics_events_campaign_lnk';
  const dayStart = `${date} 00:00:00`;
  const dayEnd   = `${date} 23:59:59`;

  function baseEventQuery() {
    return knex(`${table} as e`)
      .join(`${lnkTable} as lnk`, 'lnk.sponsored_analytics_event_id', 'e.id')
      .where('lnk.sponsored_campaign_id', campaignId)
      .whereBetween('e.event_at', [dayStart, dayEnd]);
  }

  const [agg] = await baseEventQuery()
    .select(
      knex.raw("SUM(CASE WHEN e.event_type = 'page_view' THEN 1 ELSE 0 END) as page_views"),
      knex.raw("SUM(CASE WHEN e.event_type = 'outbound_click' THEN 1 ELSE 0 END) as outbound_clicks"),
      knex.raw("SUM(CASE WHEN e.event_type = 'read_complete' THEN 1 ELSE 0 END) as read_complete_count"),
      knex.raw('COUNT(DISTINCT e.session_id) as unique_sessions'),
      knex.raw(
        "AVG(CASE WHEN e.event_type = 'read_complete' AND JSON_UNQUOTE(JSON_EXTRACT(e.payload, '$.dwellSeconds')) IS NOT NULL THEN CAST(JSON_UNQUOTE(JSON_EXTRACT(e.payload, '$.dwellSeconds')) AS DECIMAL(10,2)) ELSE NULL END) as avg_dwell_seconds"
      )
    );

  const pageViews      = Number(agg?.page_views ?? 0);
  const outboundClicks = Number(agg?.outbound_clicks ?? 0);

  const [convRow] = await baseEventQuery()
    .where('e.event_type', 'outbound_click')
    .whereRaw("JSON_UNQUOTE(JSON_EXTRACT(e.payload, '$.trackId')) = ?", ['primary'])
    .count('e.id as cnt');

  const referrerRows: Array<{ referrer: string; cnt: string }> = await baseEventQuery()
    .where('e.event_type', 'page_view')
    .whereRaw("JSON_UNQUOTE(JSON_EXTRACT(e.payload, '$.referrer')) IS NOT NULL")
    .whereRaw("JSON_UNQUOTE(JSON_EXTRACT(e.payload, '$.referrer')) != ''")
    .select(
      knex.raw("JSON_UNQUOTE(JSON_EXTRACT(e.payload, '$.referrer')) as referrer"),
      knex.raw('COUNT(*) as cnt')
    )
    .groupByRaw("JSON_UNQUOTE(JSON_EXTRACT(e.payload, '$.referrer'))")
    .orderBy('cnt', 'desc')
    .limit(5);

  return {
    date,
    pageViews,
    outboundClicks,
    uniqueSessions: Number(agg?.unique_sessions ?? 0),
    readCompleteCount: Number(agg?.read_complete_count ?? 0),
    avgDwellSeconds: agg?.avg_dwell_seconds != null
      ? roundTwo(Number(agg.avg_dwell_seconds))
      : 0,
    ctr: pageViews > 0 ? roundTwo((outboundClicks / pageViews) * 100) : 0,
    conversionCount: Number(convRow?.cnt ?? 0),
  };
}

// ---------------------------------------------------------------------------
// Alertes proactives (§M5.4)
// ---------------------------------------------------------------------------

async function checkAndCreateAlerts(
  strapi: Core.Strapi,
  campaignNumId: number,
  campaignDocumentId: string,
  daily: DailyPoint[],
  campaignStatus: string
): Promise<string[]> {
  const alerts: string[] = [];
  const today = todayUTC();

  // -- low_ctr_alert : CTR < 0.5 % pendant 3 jours consécutifs --
  // Regarder les 3 derniers jours complets (< today)
  const lastThree = daily
    .filter((d) => d.date < today)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 3);

  if (
    lastThree.length === 3 &&
    lastThree.every((d) => d.ctr < 0.5 && d.pageViews > 0)
  ) {
    // Éviter de dupliquer : vérifier si une alerte existe déjà dans les 24h
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const existingAlert = await strapi.db
      .query('api::sponsored-lifecycle-log.sponsored-lifecycle-log')
      .findOne({
        where: {
          campaign: campaignNumId,
          action: 'low_ctr_alert',
          executedAt: { $gte: since },
        },
      });

    if (!existingAlert) {
      await strapi.db
        .query('api::sponsored-lifecycle-log.sponsored-lifecycle-log')
        .create({
          data: {
            campaign: campaignNumId,
            action: 'low_ctr_alert',
            metadata: {
              campaignDocumentId,
              ctrs: lastThree.map((d) => ({ date: d.date, ctr: d.ctr })),
            },
            executedAt: new Date().toISOString(),
          },
        });
      alerts.push('low_ctr_alert');
    }
  }

  // -- no_traffic_alert : 0 page_view depuis 24h sur campagne active --
  if (campaignStatus === 'active') {
    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const knex = (strapi.db as any).connection;
    const [recentViews] = await knex('sponsored_analytics_events as e')
      .join('sponsored_analytics_events_campaign_lnk as lnk', 'lnk.sponsored_analytics_event_id', 'e.id')
      .where('lnk.sponsored_campaign_id', campaignNumId)
      .where('e.event_type', 'page_view')
      .where('e.event_at', '>=', since24h.replace('T', ' ').slice(0, 19))
      .count('e.id as cnt');

    if (Number(recentViews?.cnt ?? 0) === 0) {
      const existingNoTraffic = await strapi.db
        .query('api::sponsored-lifecycle-log.sponsored-lifecycle-log')
        .findOne({
          where: {
            campaign: campaignNumId,
            action: 'no_traffic_alert',
            executedAt: { $gte: since24h },
          },
        });

      if (!existingNoTraffic) {
        await strapi.db
          .query('api::sponsored-lifecycle-log.sponsored-lifecycle-log')
          .create({
            data: {
              campaign: campaignNumId,
              action: 'no_traffic_alert',
              metadata: { campaignDocumentId },
              executedAt: new Date().toISOString(),
            },
          });
        alerts.push('no_traffic_alert');
      }
    }
  }

  return alerts;
}

// ---------------------------------------------------------------------------
// getCampaignStats
// ---------------------------------------------------------------------------

export async function getCampaignStats(
  strapi: Core.Strapi,
  campaignDocumentId: string,
  from: string,
  to: string
): Promise<CampaignStats> {
  // Résoudre l'id numérique de la campagne
  const campaign = await strapi.db
    .query('api::sponsored-campaign.sponsored-campaign')
    .findOne({
      where: { documentId: campaignDocumentId },
      select: ['id', 'documentId', 'status', 'endAt'],
    });

  if (!campaign) {
    throw new Error(`Campagne introuvable : ${campaignDocumentId}`);
  }

  const today = todayUTC();

  // -- Chargement agrégats daily (jours < today dans la plage) --
  const historicalDailies = await strapi.db
    .query('api::sponsored-analytics-daily.sponsored-analytics-daily')
    .findMany({
      where: {
        campaign: campaign.id,
        date: { $gte: from, $lte: to < today ? to : yesterdayStr() },
      },
      select: [
        'date', 'pageViews', 'outboundClicks', 'uniqueSessions',
        'readCompleteCount', 'avgDwellSeconds', 'ctr', 'conversionCount', 'topReferrers',
      ],
    });

  const dailyPoints: DailyPoint[] = historicalDailies.map((d: any) => ({
    date: d.date,
    pageViews: d.pageViews ?? 0,
    outboundClicks: d.outboundClicks ?? 0,
    uniqueSessions: d.uniqueSessions ?? 0,
    readCompleteCount: d.readCompleteCount ?? 0,
    avgDwellSeconds: d.avgDwellSeconds ?? 0,
    ctr: d.ctr ?? 0,
    conversionCount: d.conversionCount ?? 0,
  }));

  // -- Fusionner avec les events live du jour J si to >= today --
  if (to >= today) {
    const todayPoint = await liveToday(strapi, campaign.id, today);
    dailyPoints.push(todayPoint);
  }

  // -- Agrégats totaux --
  const totalPageViews      = dailyPoints.reduce((s, d) => s + d.pageViews, 0);
  const totalClicks         = dailyPoints.reduce((s, d) => s + d.outboundClicks, 0);
  const totalUniqueSessions = dailyPoints.reduce((s, d) => s + d.uniqueSessions, 0);
  const totalReadComplete   = dailyPoints.reduce((s, d) => s + d.readCompleteCount, 0);
  const totalConversions    = dailyPoints.reduce((s, d) => s + d.conversionCount, 0);
  const avgCTR = totalPageViews > 0
    ? roundTwo((totalClicks / totalPageViews) * 100)
    : 0;
  const dwellDays = dailyPoints.filter((d) => d.avgDwellSeconds > 0);
  const avgDwellSeconds = dwellDays.length > 0
    ? roundTwo(dwellDays.reduce((s, d) => s + d.avgDwellSeconds, 0) / dwellDays.length)
    : 0;

  // -- topReferrers fusionnés --
  const topReferrers = mergeTopReferrers(
    historicalDailies.map((d: any) => d.topReferrers)
  );

  // -- expiringsSoon : endAt dans ≤ 7 jours --
  const expiringsSoon =
    campaign.status === 'active' &&
    !!campaign.endAt &&
    new Date(campaign.endAt).getTime() - Date.now() <= 7 * 24 * 60 * 60 * 1000;

  // -- Alertes proactives --
  const alerts = await checkAndCreateAlerts(
    strapi,
    campaign.id,
    campaignDocumentId,
    dailyPoints,
    campaign.status
  );

  return {
    campaignId: campaignDocumentId,
    from,
    to,
    totalPageViews,
    totalClicks,
    totalUniqueSessions,
    totalReadComplete,
    totalConversions,
    avgCTR,
    avgDwellSeconds,
    topReferrers,
    daily: dailyPoints.sort((a, b) => a.date.localeCompare(b.date)),
    expiringsSoon,
    alerts,
  };
}

// ---------------------------------------------------------------------------
// getAdvertiserStats
// ---------------------------------------------------------------------------

export async function getAdvertiserStats(
  strapi: Core.Strapi,
  advertiserDocumentId: string,
  from: string,
  to: string
): Promise<AdvertiserStats> {
  // Charger toutes les campagnes de l'annonceur
  const advertiser = await strapi.db
    .query('api::advertiser.advertiser')
    .findOne({
      where: { documentId: advertiserDocumentId },
      select: ['id'],
      populate: {
        sponsoredCampaigns: { select: ['id', 'documentId', 'status'] },
      },
    });

  if (!advertiser) {
    throw new Error(`Annonceur introuvable : ${advertiserDocumentId}`);
  }

  const campaigns: Array<{ id: number; documentId: string; status: string }> =
    advertiser.sponsoredCampaigns ?? [];

  if (campaigns.length === 0) {
    return {
      advertiserId: advertiserDocumentId,
      from,
      to,
      totalPageViews: 0,
      totalClicks: 0,
      totalConversions: 0,
      avgCTR: 0,
      campaigns: [],
    };
  }

  const today = todayUTC();
  const campaignSummaries: CampaignSummary[] = [];

  for (const c of campaigns) {
    // Agrégats daily de la plage
    const dailies = await strapi.db
      .query('api::sponsored-analytics-daily.sponsored-analytics-daily')
      .findMany({
        where: {
          campaign: c.id,
          date: { $gte: from, $lte: to < today ? to : yesterdayStr() },
        },
        select: ['pageViews', 'outboundClicks', 'conversionCount'],
      });

    let pv = dailies.reduce((s: number, d: any) => s + (d.pageViews ?? 0), 0);
    let clicks = dailies.reduce((s: number, d: any) => s + (d.outboundClicks ?? 0), 0);
    let conv = dailies.reduce((s: number, d: any) => s + (d.conversionCount ?? 0), 0);

    // Fusionner live today si nécessaire
    if (to >= today) {
      const todayPt = await liveToday(strapi, c.id, today);
      pv    += todayPt.pageViews;
      clicks += todayPt.outboundClicks;
      conv  += todayPt.conversionCount;
    }

    campaignSummaries.push({
      campaignId: c.id.toString(),
      documentId: c.documentId,
      totalPageViews: pv,
      totalClicks: clicks,
      totalConversions: conv,
      ctr: pv > 0 ? roundTwo((clicks / pv) * 100) : 0,
    });
  }

  // Classement par CTR décroissant
  campaignSummaries.sort((a, b) => b.ctr - a.ctr);

  const totalPageViews   = campaignSummaries.reduce((s, c) => s + c.totalPageViews, 0);
  const totalClicks      = campaignSummaries.reduce((s, c) => s + c.totalClicks, 0);
  const totalConversions = campaignSummaries.reduce((s, c) => s + c.totalConversions, 0);
  const avgCTR = totalPageViews > 0
    ? roundTwo((totalClicks / totalPageViews) * 100)
    : 0;

  return {
    advertiserId: advertiserDocumentId,
    from,
    to,
    totalPageViews,
    totalClicks,
    totalConversions,
    avgCTR,
    campaigns: campaignSummaries,
  };
}

// ---------------------------------------------------------------------------
// getCampaignBenchmark
// ---------------------------------------------------------------------------

export async function getCampaignBenchmark(
  strapi: Core.Strapi,
  campaignDocumentId: string
): Promise<BenchmarkResult> {
  // Charger la campagne cible
  const campaign = await strapi.db
    .query('api::sponsored-campaign.sponsored-campaign')
    .findOne({
      where: { documentId: campaignDocumentId },
      select: ['id', 'documentId', 'sponsorshipModel', 'startAt', 'endAt'],
    });

  if (!campaign) {
    throw new Error(`Campagne introuvable : ${campaignDocumentId}`);
  }

  const model: string = campaign.sponsorshipModel ?? 'evergreen';

  // Charger les autres campagnes du même modèle (complétées ou actives)
  const peers = await strapi.db
    .query('api::sponsored-campaign.sponsored-campaign')
    .findMany({
      where: {
        sponsorshipModel: model,
        documentId: { $ne: campaignDocumentId },
        status: { $in: ['active', 'boost_ended', 'completed'] },
      },
      select: ['id'],
    });

  // Pour chaque pair, récupérer les totaux depuis les agrégats daily
  const peerMetrics: Array<{ pv: number; ctr: number }> = [];

  for (const peer of peers) {
    const dailies = await strapi.db
      .query('api::sponsored-analytics-daily.sponsored-analytics-daily')
      .findMany({
        where: { campaign: peer.id },
        select: ['pageViews', 'outboundClicks'],
      });

    const pv = dailies.reduce((s: number, d: any) => s + (d.pageViews ?? 0), 0);
    const clicks = dailies.reduce((s: number, d: any) => s + (d.outboundClicks ?? 0), 0);
    peerMetrics.push({
      pv,
      ctr: pv > 0 ? roundTwo((clicks / pv) * 100) : 0,
    });
  }

  // Stats de la campagne cible (tous les agrégats disponibles)
  const ownDailies = await strapi.db
    .query('api::sponsored-analytics-daily.sponsored-analytics-daily')
    .findMany({
      where: { campaign: campaign.id },
      select: ['pageViews', 'outboundClicks'],
    });

  const ownPV = ownDailies.reduce((s: number, d: any) => s + (d.pageViews ?? 0), 0);
  const ownClicks = ownDailies.reduce((s: number, d: any) => s + (d.outboundClicks ?? 0), 0);
  const ownCTR = ownPV > 0 ? roundTwo((ownClicks / ownPV) * 100) : 0;

  // Calcul médiane et percentile (sans exposer les valeurs individuelles des pairs)
  const sortedPVs  = [...peerMetrics.map((p) => p.pv)].sort((a, b) => a - b);
  const sortedCTRs = [...peerMetrics.map((p) => p.ctr)].sort((a, b) => a - b);

  return {
    campaignId: campaignDocumentId,
    sponsorshipModel: model,
    pageViews: {
      campaign: ownPV,
      median: roundTwo(median(sortedPVs)),
      percentile: percentileOf(ownPV, sortedPVs),
    },
    ctr: {
      campaign: ownCTR,
      median: roundTwo(median(sortedCTRs)),
      percentile: percentileOf(ownCTR, sortedCTRs),
    },
  };
}

// ---------------------------------------------------------------------------
// Utilitaire interne
// ---------------------------------------------------------------------------

function yesterdayStr(): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}
