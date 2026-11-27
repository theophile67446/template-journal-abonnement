/**
 * Route publique de collecte analytics — §M4.1, §M11.2
 *
 * POST /api/sponsored-analytics/collect
 * Pas d'auth requise — protégée par validation campagne + rate limit sessionId.
 * Ne jamais ajouter de routes GET ici (T-03 : pas de stats brutes publiques).
 */
export default {
  routes: [
    {
      method: 'POST',
      path: '/sponsored-analytics/collect',
      handler: 'collect.collect',
      config: {
        auth: false,
        policies: [],
        middlewares: [],
      },
    },
  ],
};
