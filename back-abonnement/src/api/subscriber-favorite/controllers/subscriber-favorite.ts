import { factories } from '@strapi/strapi';
import { getSubscriberActor } from '../../../utils/subscriber-actor';

const UID = 'api::subscriber-favorite.subscriber-favorite';

function mapFavorite(row: any) {
  return {
    documentId: row.documentId,
    articleSlug: row.articleSlug,
    articleTitle: row.articleTitle ?? row.articleSlug,
    rubricSlug: row.rubricSlug ?? null,
    savedAt: row.savedAt,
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
    ctx.body = { ok: true, items: rows.map(mapFavorite) };
  },

  async meAdd(ctx) {
    const subscriberId = getSubscriberActor(ctx);
    if (!subscriberId) {
      ctx.status = 401;
      ctx.body = { ok: false, error: 'auth_required' };
      return;
    }
    const body = ctx.request.body?.data ?? ctx.request.body ?? {};
    const result = await strapi.service(UID as any).addFavorite(subscriberId, body);
    if (!result.ok) {
      ctx.status = 400;
      ctx.body = result;
      return;
    }
    ctx.body = {
      ok: true,
      created: result.created,
      item: mapFavorite(result.item),
    };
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
    const result = await strapi.service(UID as any).syncFavorites(subscriberId, items);
    ctx.body = {
      ok: true,
      added: result.added,
      items: result.items.map(mapFavorite),
    };
  },

  async meRemove(ctx) {
    const subscriberId = getSubscriberActor(ctx);
    if (!subscriberId) {
      ctx.status = 401;
      ctx.body = { ok: false, error: 'auth_required' };
      return;
    }
    const result = await strapi.service(UID as any).removeFavorite(
      subscriberId,
      ctx.params.articleSlug
    );
    ctx.body = result;
  },
}));
