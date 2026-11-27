import { factories } from '@strapi/strapi';
import type { BreakingAuditAction } from '../../breaking-news-audit-log/services/breaking-news-audit-log';
import {
  syncBreakingNewsFields,
  validateBreakingNewsFields,
  pickSyncedPayload,
  loadExistingBreakingNews,
} from './breaking-news-sync';
import { assertNoBreakingSlotConflicts } from './slot-conflict';

export default factories.createCoreService(
  'api::breaking-news.breaking-news',
  ({ strapi }) => ({
    /**
     * Normalise et valide les données avant create/update (PROMPT 3.1).
     * Appelé depuis content-types/breaking-news/lifecycles.ts.
     */
    async prepareWriteData(
      data: Record<string, any>,
      options: { existing?: Record<string, any> | null } = {}
    ) {
      const merged = { ...(options.existing ?? {}), ...data };
      syncBreakingNewsFields(merged, data);
      validateBreakingNewsFields(merged);
      const excludeId = options.existing?.documentId
        ? String(options.existing.documentId)
        : merged.documentId
          ? String(merged.documentId)
          : null;
      await assertNoBreakingSlotConflicts(
        strapi,
        merged,
        excludeId,
        options.existing ?? null
      );
      return pickSyncedPayload(merged);
    },

    async prepareCreateData(data: Record<string, any>) {
      return this.prepareWriteData(data);
    },

    async prepareUpdateData(
      data: Record<string, any>,
      where: Record<string, unknown>
    ) {
      const existing = await loadExistingBreakingNews(where);
      return this.prepareWriteData(data, { existing });
    },

    /** Délègue au service audit-log (PROMPT 3.3). */
    async logAudit(
      action: BreakingAuditAction,
      record: Record<string, unknown>,
      actor: string | { email?: string },
      options?: {
        previousSnapshot?: Record<string, unknown> | null;
        newSnapshot?: Record<string, unknown> | null;
      }
    ) {
      return strapi
        .service('api::breaking-news-audit-log.breaking-news-audit-log')
        .logBreakingAudit(action, record, actor, options);
    },
  })
);

export {
  syncBreakingNewsFields,
  validateBreakingNewsFields,
  pickSyncedPayload,
  loadExistingBreakingNews,
};
