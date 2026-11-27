/**
 * CT-DOC-SPONSOR-001 §M11.1 — Routes lifecycle-log securisees
 *
 * Routes manuelles (createCoreRouter+config echoue avant chargement schemas Strapi).
 * DELETE intentionnellement absent (logs append-only).
 */

const READ_MW  = [{ name: 'global::sponsored-auth', config: { roles: ['super_admin', 'regie', 'redacteur'] } }];
const ADMIN_MW = [{ name: 'global::sponsored-auth', config: { roles: ['super_admin'] } }];

/** Auth Strapi par défaut désactivée — le middleware sponsored-auth gère l'accès avec le JWT admin. */
const AUTH_OFF = { auth: false as const, policies: [] as [] };

export default {
  routes: [
    { method: 'GET',  path: '/sponsored-lifecycle-logs',     handler: 'sponsored-lifecycle-log.find',    config: { ...AUTH_OFF, middlewares: READ_MW } },
    { method: 'GET',  path: '/sponsored-lifecycle-logs/:id', handler: 'sponsored-lifecycle-log.findOne', config: { ...AUTH_OFF, middlewares: READ_MW } },
    { method: 'POST', path: '/sponsored-lifecycle-logs',     handler: 'sponsored-lifecycle-log.create',  config: { ...AUTH_OFF, middlewares: ADMIN_MW } },
    { method: 'PUT',  path: '/sponsored-lifecycle-logs/:id', handler: 'sponsored-lifecycle-log.update',  config: { ...AUTH_OFF, middlewares: ADMIN_MW } },
    // DELETE intentionnellement absent — logs append-only
  ],
};
