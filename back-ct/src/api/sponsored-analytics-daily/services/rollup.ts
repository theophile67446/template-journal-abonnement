/**
 * CT-DOC-SPONSOR-001 — Job de rollup journalier (§M5.1)
 *
 * Règles :
 *   T-02  isFrozen=true → le record est clôturé, ne jamais le réécrire.
 *   R-02  Les events restent intacts même si la campagne est terminée.
 *
 * Algorithme par campagne :
 *   1. Si daily(campaign, date) existe avec isFrozen=true → skip
 *   2. Agréger les events WHERE eventAt::date = date
 *   3. Calculer ctr, topReferrers, conversionCount
 *   4. Upsert daily + isFrozen=true
 *
 * Idempotence : relancer le même jour produit le même résultat (isFrozen guard).
 */

import type { Core } from '@strapi/strapi';

export interface RollupResult {
  date: string;
  processed: number;
  skipped: number;
  errors: Array<{ campaignId: number; error: string }>;
}

interface TopReferrer {
  referrer: string;
  count: number;
}

// ---------------------------------------------------------------------------
// Point d'entrée
// ---------------------------------------------------------------------------

/**
 * Lance le rollup pour la date donnée (défaut : hier).
 * @param strapi Instance Strapi
 * @param date   "YYYY-MM-DD" — si absent, calcule hier en UTC
 */
export async function runDailyRollup(
  strapi: Core.Strapi,
  date?: string
): Promise<RollupResult> {
  const targetDate = date ?? yesterdayUTC();
  const result: RollupResult = { date: targetDate, processed: 0, skipped: 0, errors: [] };

  // Charger toutes les campagnes dont le cycle de vie a pu générer des events ce jour
  // (statuts passés ou actuels — les events sont immuables même si la campagne est terminée)
  const campaigns = await strapi.db
    .query('api::sponsored-campaign.sponsored-campaign')
    .findMany({
      select: ['id', 'documentId'],
      where: {
        // Inclure scheduled/active/boost_ended/completed — events peuvent exister
        status: { $notIn: ['draft'] },
      },
    });

  for (const campaign of campaigns) {
    try {
      await rollupCampaignDay(strapi, campaign.id, targetDate, result);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      strapi.log.error(
        `[sponsored-rollup] Erreur campagne ${campaign.id} pour ${targetDate} : ${msg}`
      );
      result.errors.push({ campaignId: campaign.id, error: msg });
    }
  }

  strapi.log.info(
    `[sponsored-rollup] ${targetDate} — processed=${result.processed} skipped=${result.skipped} errors=${result.errors.length}`
  );

  return result;
}

// ---------------------------------------------------------------------------
// Rollup d'une campagne sur une date
// ---------------------------------------------------------------------------

async function rollupCampaignDay(
  strapi: Core.Strapi,
  campaignId: number,
  date: string, // "YYYY-MM-DD"
  result: RollupResult
): Promise<void> {
  // Vérifier si un agrégat figé existe déjà (T-02 — idempotence)
  const existing = await strapi.db
    .query('api::sponsored-analytics-daily.sponsored-analytics-daily')
    .findOne({
      where: { campaign: campaignId, date },
      select: ['id', 'isFrozen'],
    });

  if (existing?.isFrozen) {
    result.skipped++;
    return;
  }

  // Agréger les events via Knex (plus performant qu'un findMany ORM)
  const knex = (strapi.db as any).connection;
  const table = 'sponsored_analytics_events';

  // Plage temporelle du jour (UTC)
  const dayStart = `${date} 00:00:00`;
  const dayEnd   = `${date} 23:59:59`;

  // --- Agrégats principaux ---
  function baseEventQuery() {
    return knex(`${table} as e`)
      .join('sponsored_analytics_events_campaign_lnk as lnk', 'lnk.sponsored_analytics_event_id', 'e.id')
      .where('lnk.sponsored_campaign_id', campaignId)
      .whereBetween('e.event_at', [dayStart, dayEnd]);
  }

  const [agg] = await baseEventQuery()
    .select(
      knex.raw('COUNT(*) as total_events'),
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
  const readCompleteCount = Number(agg?.read_complete_count ?? 0);
  const uniqueSessions = Number(agg?.unique_sessions ?? 0);
  const avgDwellSeconds = agg?.avg_dwell_seconds != null
    ? Math.round(Number(agg.avg_dwell_seconds) * 100) / 100
    : 0;

  // --- CTR ---
  const ctr = pageViews > 0
    ? Math.round((outboundClicks / pageViews) * 10000) / 100 // arrondi 2 décimales
    : 0;

  // --- conversionCount : outbound_click avec payload.trackId = 'primary' ---
  const [convRow] = await baseEventQuery()
    .where('e.event_type', 'outbound_click')
    .whereRaw("JSON_UNQUOTE(JSON_EXTRACT(e.payload, '$.trackId')) = ?", ['primary'])
    .count('e.id as cnt');

  const conversionCount = Number(convRow?.cnt ?? 0);

  // --- topReferrers : top 5 referrers par fréquence ---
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

  const topReferrers: TopReferrer[] = referrerRows.map((r) => ({
    referrer: r.referrer,
    count: Number(r.cnt),
  }));

  // --- Upsert (create ou update) ---
  const dailyData = {
    pageViews,
    uniqueSessions,
    outboundClicks,
    readCompleteCount,
    avgDwellSeconds,
    ctr,
    conversionCount,
    topReferrers: topReferrers.length ? topReferrers : null,
    isFrozen: true,
  };

  if (existing) {
    await strapi.db
      .query('api::sponsored-analytics-daily.sponsored-analytics-daily')
      .update({ where: { id: existing.id }, data: dailyData });
  } else {
    await strapi.db
      .query('api::sponsored-analytics-daily.sponsored-analytics-daily')
      .create({
        data: {
          campaign: campaignId,
          date,
          ...dailyData,
        },
      });
  }

  result.processed++;
}

// ---------------------------------------------------------------------------
// Utilitaire date
// ---------------------------------------------------------------------------

function yesterdayUTC(): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10); // "YYYY-MM-DD"
}
