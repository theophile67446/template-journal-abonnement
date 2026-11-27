/**
 * CT-DOC-SPONSOR-001 §M11.1 — Routes advertiser securisees
 *
 * Routes manuelles (createCoreRouter+config echoue avant chargement schemas Strapi).
 * Donnees commerciales sensibles (email, contrats).
 *
 * GET  → regie, super_admin, redacteur
 * POST / PUT / DELETE → regie, super_admin
 */

const READ_MW  = [{ name: 'global::sponsored-auth', config: { roles: ['super_admin', 'regie', 'redacteur'] } }];
const WRITE_MW = [{ name: 'global::sponsored-auth', config: { roles: ['super_admin', 'regie'] } }];

/** Auth Strapi par défaut désactivée — le middleware sponsored-auth gère l'accès avec le JWT admin. */
const AUTH_OFF = { auth: false as const, policies: [] as [] };

export default {
  routes: [
    { method: 'GET',    path: '/advertisers',     handler: 'advertiser.find',    config: { ...AUTH_OFF, middlewares: READ_MW } },
    { method: 'GET',    path: '/advertisers/:id', handler: 'advertiser.findOne', config: { ...AUTH_OFF, middlewares: READ_MW } },
    { method: 'POST',   path: '/advertisers',     handler: 'advertiser.create',  config: { ...AUTH_OFF, middlewares: WRITE_MW } },
    { method: 'PUT',    path: '/advertisers/:id', handler: 'advertiser.update',  config: { ...AUTH_OFF, middlewares: WRITE_MW } },
    { method: 'DELETE', path: '/advertisers/:id', handler: 'advertiser.delete',  config: { ...AUTH_OFF, middlewares: WRITE_MW } },
  ],
};
