/**
 * Route manuelle lifecycle — §M3.3
 * POST /api/sponsored-campaigns/run-lifecycle
 *
 * Protégée par le middleware 'global::auth' (token API admin Strapi).
 * Ne pas exposer en public — uniquement pour les opérateurs et le debug.
 */
export default {
  routes: [
    {
      method: 'POST',
      path: '/sponsored-campaigns/run-lifecycle',
      handler: 'lifecycle.runLifecycle',
      config: {
        middlewares: [],
        auth: {
          scope: ['admin'],
        },
      },
    },
  ],
};
