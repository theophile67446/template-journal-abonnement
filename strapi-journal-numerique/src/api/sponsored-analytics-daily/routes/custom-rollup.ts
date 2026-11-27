/**
 * Route manuelle de rollup journalier — §M5.1
 * POST /api/sponsored-analytics-dailies/run-rollup
 *
 * Protégée par le middleware sponsored-auth (super_admin uniquement).
 */

const ADMIN_MW = [{ name: 'global::sponsored-auth', config: { roles: ['super_admin'] } }];
const AUTH_OFF = { auth: false as const, policies: [] as [] };

export default {
  routes: [
    {
      method: 'POST',
      path: '/sponsored-analytics-dailies/run-rollup',
      handler: 'rollup.runRollup',
      config: { ...AUTH_OFF, middlewares: ADMIN_MW },
    },
  ],
};
