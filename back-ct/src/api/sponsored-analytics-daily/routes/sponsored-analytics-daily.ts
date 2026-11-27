/**
 * CT-DOC-SPONSOR-001 §M11.1 — Routes analytics-daily securisees
 *
 * Routes manuelles (createCoreRouter+config echoue avant chargement schemas Strapi).
 * DELETE reserve super_admin uniquement (T-02 : idempotence rollup).
 */

const READ_MW  = [{ name: 'global::sponsored-auth', config: { roles: ['super_admin', 'regie', 'redacteur'] } }];
const WRITE_MW = [{ name: 'global::sponsored-auth', config: { roles: ['super_admin', 'regie'] } }];
const ADMIN_MW = [{ name: 'global::sponsored-auth', config: { roles: ['super_admin'] } }];

export default {
  routes: [
    { method: 'GET',    path: '/sponsored-analytics-dailies',     handler: 'sponsored-analytics-daily.find',    config: { auth: false, policies: [], middlewares: READ_MW } },
    { method: 'GET',    path: '/sponsored-analytics-dailies/:id', handler: 'sponsored-analytics-daily.findOne', config: { auth: false, policies: [], middlewares: READ_MW } },
    { method: 'POST',   path: '/sponsored-analytics-dailies',     handler: 'sponsored-analytics-daily.create',  config: { auth: false, policies: [], middlewares: WRITE_MW } },
    { method: 'PUT',    path: '/sponsored-analytics-dailies/:id', handler: 'sponsored-analytics-daily.update',  config: { auth: false, policies: [], middlewares: WRITE_MW } },
    { method: 'DELETE', path: '/sponsored-analytics-dailies/:id', handler: 'sponsored-analytics-daily.delete',  config: { auth: false, policies: [], middlewares: ADMIN_MW } },
  ],
};
