import { factories } from '@strapi/strapi';

/**
 * API publique append-only : pas de PUT / DELETE (R-BN-06).
 * L'admin Strapi (Content Manager) conserve le CRUD complet.
 */
export default factories.createCoreController(
  'api::breaking-news-audit-log.breaking-news-audit-log',
  () => ({
    async update(ctx) {
      return ctx.forbidden('Les entrées audit breaking news sont append-only');
    },
    async delete(ctx) {
      return ctx.forbidden('Les entrées audit breaking news sont append-only');
    },
  })
);
