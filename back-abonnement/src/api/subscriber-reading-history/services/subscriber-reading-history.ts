import { factories } from '@strapi/strapi';

const UID = 'api::subscriber-reading-history.subscriber-reading-history' as const;
const MAX_HISTORY = 50;

type HistoryInput = {
  articleSlug: string;
  articleTitle?: string;
  rubricSlug?: string;
  progress?: number;
  readAt?: string;
};

export default factories.createCoreService(UID as any, ({ strapi }) => ({
  async listForSubscriber(subscriberId: string) {
    const docs = strapi.documents(UID as any) as any;
    const rows =
      (await docs.findMany({
        filters: { subscriberId },
        sort: { readAt: 'desc' },
        limit: MAX_HISTORY,
      })) ?? [];
    return rows;
  },

  async upsertEntry(subscriberId: string, input: HistoryInput) {
    const articleSlug = String(input.articleSlug ?? '').trim();
    if (!articleSlug) {
      return { ok: false as const, error: 'article_slug_required' };
    }

    const docs = strapi.documents(UID as any) as any;
    const existing = await docs.findMany({
      filters: { subscriberId, articleSlug },
      limit: 1,
    });

    const readAt = input.readAt ? new Date(input.readAt).toISOString() : new Date().toISOString();
    const progress = Math.min(100, Math.max(0, Number(input.progress ?? 100)));

    const payload = {
      subscriberId,
      articleSlug,
      articleTitle: input.articleTitle?.trim() || articleSlug,
      rubricSlug: input.rubricSlug?.trim() || null,
      progress,
      readAt,
    };

    let item;
    if (existing?.[0]) {
      item = await docs.update({
        documentId: existing[0].documentId,
        data: payload,
      });
    } else {
      item = await docs.create({
        data: { ...payload, status: 'published' },
      });
    }

    await this.trimHistory(subscriberId);
    return { ok: true as const, item };
  },

  async syncHistory(subscriberId: string, items: HistoryInput[]) {
    let upserted = 0;
    for (const item of items) {
      const result = await this.upsertEntry(subscriberId, item);
      if (result.ok) upserted += 1;
    }
    const merged = await this.listForSubscriber(subscriberId);
    return { ok: true as const, upserted, items: merged };
  },

  async clearHistory(subscriberId: string) {
    const docs = strapi.documents(UID as any) as any;
    const rows = await this.listForSubscriber(subscriberId);
    for (const row of rows) {
      await docs.delete({ documentId: row.documentId });
    }
    return { ok: true as const, cleared: rows.length };
  },

  async trimHistory(subscriberId: string) {
    const docs = strapi.documents(UID as any) as any;
    const rows = await docs.findMany({
      filters: { subscriberId },
      sort: { readAt: 'desc' },
      limit: -1,
    });
    const overflow = (rows ?? []).slice(MAX_HISTORY);
    for (const row of overflow) {
      await docs.delete({ documentId: row.documentId });
    }
  },
}));
