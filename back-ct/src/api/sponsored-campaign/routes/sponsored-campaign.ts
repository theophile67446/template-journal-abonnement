/**
 * CT-DOC-SPONSOR-001 §M11.1 — Routes sponsored-campaign avec autorisation par role
 *
 * Routes manuelles (createCoreRouter+config echoue avant chargement schemas Strapi).
 *
 * GET  (lecture)  → regie, super_admin, redacteur
 * POST (creation) → regie, super_admin
 * PUT / DELETE    → regie, super_admin
 */

const READ_MW  = [{ name: 'global::sponsored-auth', config: { roles: ['super_admin', 'regie', 'redacteur'] } }];
const WRITE_MW = [{ name: 'global::sponsored-auth', config: { roles: ['super_admin', 'regie'] } }];

/** JWT panel admin — auth Strapi par défaut (users-permissions) refusé ; sponsored-auth gère l'accès. */
const AUTH_OFF = { auth: false as const, policies: [] as [] };

export default {
  routes: [
    { method: 'GET',    path: '/sponsored-campaigns',     handler: 'sponsored-campaign.find',    config: { ...AUTH_OFF, middlewares: READ_MW } },
    { method: 'GET',    path: '/sponsored-campaigns/:id', handler: 'sponsored-campaign.findOne', config: { ...AUTH_OFF, middlewares: READ_MW } },
    { method: 'POST',   path: '/sponsored-campaigns',     handler: 'sponsored-campaign.create',  config: { ...AUTH_OFF, middlewares: WRITE_MW } },
    { method: 'PUT',    path: '/sponsored-campaigns/:id', handler: 'sponsored-campaign.update',  config: { ...AUTH_OFF, middlewares: WRITE_MW } },
    { method: 'DELETE', path: '/sponsored-campaigns/:id', handler: 'sponsored-campaign.delete',  config: { ...AUTH_OFF, middlewares: WRITE_MW } },
  ],
};
