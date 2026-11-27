/**
 * CT-DOC-SPONSOR-001 §M11.1 — Routes analytics-event sécurisées
 *
 * RÈGLE T-01 — Les événements analytics sont APPEND-ONLY.
 * DELETE intentionnellement absent.
 *
 * GET (lecture) → regie, super_admin, redacteur
 * POST (create) → public MAIS uniquement via /api/sponsored-analytics/collect
 *                 (rate-limit + origin check dans le contrôleur collect.ts)
 *                 Les accès directs POST ici sont réservés aux admins.
 */

const READ_MW  = [{ name: 'global::sponsored-auth', config: { roles: ['super_admin', 'regie', 'redacteur'] } }];
const WRITE_MW = [{ name: 'global::sponsored-auth', config: { roles: ['super_admin', 'regie'] } }];

export default {
  routes: [
    {
      method: 'GET',
      path: '/sponsored-analytics-events',
      handler: 'sponsored-analytics-event.find',
      config: { auth: false, policies: [], middlewares: READ_MW },
    },
    {
      method: 'GET',
      path: '/sponsored-analytics-events/:id',
      handler: 'sponsored-analytics-event.findOne',
      config: { auth: false, policies: [], middlewares: READ_MW },
    },
    {
      method: 'POST',
      path: '/sponsored-analytics-events',
      handler: 'sponsored-analytics-event.create',
      config: { auth: false, policies: [], middlewares: WRITE_MW },
    },
    // PUT / DELETE intentionnellement absents (T-01 : append-only)
  ],
};
