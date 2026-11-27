/**
 * CT-DOC-SPONSOR-001 §M5.3 — Stats & benchmark campagne (lecture DB fiable)
 */
import {
  getCampaignStats,
  getCampaignBenchmark,
} from '../../sponsored-analytics-daily/services/stats-reader';

function daysAgo(n: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

function todayUTC(): string {
  return new Date().toISOString().slice(0, 10);
}

export default ({ strapi }: { strapi: any }) => ({
  async campaignStats(ctx: any) {
    const { documentId } = ctx.params;
    const from = (ctx.query.from as string) ?? daysAgo(30);
    const to = (ctx.query.to as string) ?? todayUTC();

    try {
      const stats = await getCampaignStats(strapi, documentId, from, to);

      const campaign = await strapi.db
        .query('api::sponsored-campaign.sponsored-campaign')
        .findOne({
          where: { documentId },
          select: ['id'],
        });

      const rawEvents = campaign
        ? await strapi.db
            .query('api::sponsored-analytics-event.sponsored-analytics-event')
            .findMany({
              where: { campaign: campaign.id },
              orderBy: { eventAt: 'desc' },
              limit: 100,
              select: ['eventType', 'eventAt', 'sessionId', 'payload'],
            })
        : [];

      ctx.body = {
        period: { from, to },
        daily: stats.daily,
        totalPageViews: stats.totalPageViews,
        totalClicks: stats.totalClicks,
        totalConversions: stats.totalConversions,
        avgCTR: stats.avgCTR,
        topReferrers: stats.topReferrers,
        expiringsSoon: stats.expiringsSoon,
        rawEvents: rawEvents.map((e: Record<string, unknown>) => ({
          eventType: e.eventType,
          eventAt: e.eventAt,
          sessionId: e.sessionId,
          payload: e.payload,
        })),
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erreur inconnue';
      console.error('[campaignStats] error', message);
      ctx.status = 404;
      ctx.body = { error: 'Impossible de charger les statistiques de cette campagne.' };
    }
  },

  async campaignBenchmark(ctx: any) {
    const { documentId } = ctx.params;

    try {
      const campaign = await strapi.db
        .query('api::sponsored-campaign.sponsored-campaign')
        .findOne({
          where: { documentId },
          select: ['id', 'documentId', 'sponsorshipModel'],
        });

      if (!campaign) {
        ctx.status = 404;
        ctx.body = { error: 'Campagne introuvable' };
        return;
      }

      const model: string = campaign.sponsorshipModel ?? 'evergreen';
      const peerCount = await strapi.db
        .query('api::sponsored-campaign.sponsored-campaign')
        .count({
          where: {
            sponsorshipModel: model,
            documentId: { $ne: documentId },
            status: { $in: ['active', 'boost_ended', 'completed'] },
          },
        });

      const bench = await getCampaignBenchmark(strapi, documentId);

      ctx.body = {
        campaignId: documentId,
        sponsorshipModel: bench.sponsorshipModel,
        peerCount,
        pageViews: bench.pageViews,
        ctr: bench.ctr,
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erreur inconnue';
      console.error('[campaignBenchmark] error', message);
      ctx.status = 500;
      ctx.body = { error: 'Impossible de charger le benchmark de cette campagne.' };
    }
  },
});
