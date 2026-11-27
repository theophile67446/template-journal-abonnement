import { factories } from '@strapi/strapi';
import { getSubscriberActor } from '../../../utils/subscriber-actor';

const UID = 'api::subscriber-reading-history.subscriber-reading-history';

function mapHistory(row: any) {
  return {
    documentId: row.documentId,
    articleSlug: row.articleSlug,
    articleTitle: row.articleTitle ?? row.articleSlug,
    rubricSlug: row.rubricSlug ?? null,
    progress: Number(row.progress ?? 0),
    readAt: row.readAt,
  };
}

export default factories.createCoreController(UID as any, ({ strapi }) => ({
  async find(ctx) {
    const subscriberId = getSubscriberActor(ctx);
    if (!subscriberId) {
      ctx.status = 401;
      ctx.body = { ok: false, error: 'auth_required' };
      return;
    }
    ctx.query = {
      ...ctx.query,
      filters: {
        ...((ctx.query?.filters as object) ?? {}),
        subscriberId,
      },
    };
    return super.find(ctx);
  },

  async create(ctx) {
    const subscriberId = getSubscriberActor(ctx);
    if (!subscriberId) {
      ctx.status = 401;
      ctx.body = { ok: false, error: 'auth_required' };
      return;
    }
    ctx.request.body = {
      data: {
        ...(ctx.request.body?.data ?? ctx.request.body ?? {}),
        subscriberId,
      },
    };
    return super.create(ctx);
  },

  async update(ctx) {
    ctx.status = 403;
    ctx.body = { ok: false, error: 'use_me_routes' };
  },

  async delete(ctx) {
    ctx.status = 403;
    ctx.body = { ok: false, error: 'use_me_routes' };
  },

  async meList(ctx) {
    const subscriberId = getSubscriberActor(ctx);
    if (!subscriberId) {
      ctx.status = 401;
      ctx.body = { ok: false, error: 'auth_required' };
      return;
    }
    const rows = await strapi.service(UID as any).listForSubscriber(subscriberId);
    ctx.body = { ok: true, items: rows.map(mapHistory) };
  },

  async meUpsert(ctx) {
    const subscriberId = getSubscriberActor(ctx);
    if (!subscriberId) {
      ctx.status = 401;
      ctx.body = { ok: false, error: 'auth_required' };
      return;
    }
    const body = ctx.request.body?.data ?? ctx.request.body ?? {};
    const result = await strapi.service(UID as any).upsertEntry(subscriberId, body);
    if (!result.ok) {
      ctx.status = 400;
      ctx.body = result;
      return;
    }
    ctx.body = { ok: true, item: mapHistory(result.item) };
  },

  async meSync(ctx) {
    const subscriberId = getSubscriberActor(ctx);
    if (!subscriberId) {
      ctx.status = 401;
      ctx.body = { ok: false, error: 'auth_required' };
      return;
    }
    const items = Array.isArray(ctx.request.body?.items)
      ? ctx.request.body.items
      : [];
    const result = await strapi.service(UID as any).syncHistory(subscriberId, items);
    ctx.body = {
      ok: true,
      upserted: result.upserted,
      items: result.items.map(mapHistory),
    };
  },

  async topArticles(ctx) {
    const token = ctx.request.headers['x-stats-token'];
    if (!process.env.ANALYTICS_STATS_TOKEN || token !== process.env.ANALYTICS_STATS_TOKEN) {
      ctx.status = 401;
      ctx.body = { ok: false, error: 'Token requis.' };
      return;
    }

    const db = (strapi as any).db.connection;
    const limit = Math.min(Number(ctx.query?.limit ?? 10), 50);
    const since = ctx.query?.since
      ? new Date(String(ctx.query.since)).toISOString().slice(0, 19).replace('T', ' ')
      : null;

    let query = db('subscriber_reading_histories')
      .select('article_slug', 'article_title')
      .count('* as reads')
      .groupBy('article_slug', 'article_title')
      .orderBy('reads', 'desc')
      .limit(limit);

    if (since) query = query.where('read_at', '>=', since);

    const rows = await query;

    ctx.set('Cache-Control', 'no-store');
    ctx.body = {
      ok: true,
      items: rows.map((r: any) => ({
        articleSlug: r.article_slug,
        articleTitle: r.article_title ?? r.article_slug,
        reads: Number(r.reads ?? 0),
      })),
    };
  },

  async meClear(ctx) {
    const subscriberId = getSubscriberActor(ctx);
    if (!subscriberId) {
      ctx.status = 401;
      ctx.body = { ok: false, error: 'auth_required' };
      return;
    }
    const result = await strapi.service(UID as any).clearHistory(subscriberId);
    ctx.body = result;
  },
}));
