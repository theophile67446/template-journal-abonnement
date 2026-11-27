import type { Core } from '@strapi/strapi';
import {
  fetchActiveBreakingNews,
  parseActiveChannel,
} from '../services/active-query';

/**
 * GET /api/breaking-news/active?channel=ticker|banner|hero|popup
 */
export default ({ strapi }: { strapi: Core.Strapi }) => ({
  async findActive(ctx: any) {
    const channel = parseActiveChannel(ctx.query?.channel);
    const limitRaw = parseInt(String(ctx.query?.limit ?? '20'), 10);
    const limit = Number.isFinite(limitRaw) ? limitRaw : 20;

    const result = await fetchActiveBreakingNews(strapi, { channel, limit });

    ctx.set('Cache-Control', 'public, max-age=60');
    ctx.body = {
      data: result.data,
      meta: {
        channel: result.channel,
        count: result.count,
      },
    };
  },
});
