import { factories } from '@strapi/strapi';

const UID = 'api::subscriber-favorite.subscriber-favorite' as const;

type FavoriteInput = {
  articleSlug: string;
  articleTitle?: string;
  rubricSlug?: string;
  savedAt?: string;
};

export default factories.createCoreService(UID as any, ({ strapi }) => ({
  async listForSubscriber(subscriberId: string) {
    const docs = strapi.documents(UID as any) as any;
    const rows =
      (await docs.findMany({
        filters: { subscriberId },
        sort: { savedAt: 'desc' },
        limit: 500,
      })) ?? [];
    return rows;
  },

  async addFavorite(subscriberId: string, input: FavoriteInput) {
    const articleSlug = String(input.articleSlug ?? '').trim();
    if (!articleSlug) {
      return { ok: false as const, error: 'article_slug_required' };
    }

    const docs = strapi.documents(UID as any) as any;
    const existing = await docs.findMany({
      filters: { subscriberId, articleSlug },
      limit: 1,
    });

    if (existing?.[0]) {
      return { ok: true as const, item: existing[0], created: false };
    }

    const savedAt = input.savedAt ? new Date(input.savedAt).toISOString() : new Date().toISOString();
    const created = await docs.create({
      data: {
        subscriberId,
        articleSlug,
        articleTitle: input.articleTitle?.trim() || articleSlug,
        rubricSlug: input.rubricSlug?.trim() || null,
        savedAt,
        status: 'published',
      },
    });

    return { ok: true as const, item: created, created: true };
  },

  async syncFavorites(subscriberId: string, items: FavoriteInput[]) {
    const docs = strapi.documents(UID as any) as any;
    const existing = await this.listForSubscriber(subscriberId);
    const existingSlugs = new Set(existing.map((row: any) => row.articleSlug));
    let added = 0;

    for (const item of items) {
      const slug = String(item.articleSlug ?? '').trim();
      if (!slug || existingSlugs.has(slug)) continue;
      await docs.create({
        data: {
          subscriberId,
          articleSlug: slug,
          articleTitle: item.articleTitle?.trim() || slug,
          rubricSlug: item.rubricSlug?.trim() || null,
          savedAt: item.savedAt
            ? new Date(item.savedAt).toISOString()
            : new Date().toISOString(),
          status: 'published',
        },
      });
      existingSlugs.add(slug);
      added += 1;
    }

    const merged = await this.listForSubscriber(subscriberId);
    return { ok: true as const, added, items: merged };
  },

  async removeFavorite(subscriberId: string, articleSlug: string) {
    const slug = decodeURIComponent(String(articleSlug ?? '').trim());
    if (!slug) {
      return { ok: false as const, error: 'article_slug_required' };
    }

    const docs = strapi.documents(UID as any) as any;
    const rows = await docs.findMany({
      filters: { subscriberId, articleSlug: slug },
      limit: 1,
    });
    const row = rows?.[0];
    if (!row) {
      return { ok: true as const, removed: false };
    }

    await docs.delete({ documentId: row.documentId });
    return { ok: true as const, removed: true };
  },
}));
