/**
 * CT-DOC-SPONSOR-001 §M11.1 — Routes sponsored-reboost
 *
 * Route custom : POST /api/sponsored-campaigns/:campaignId/reboost
 * Routes CRUD  : find/findOne/create/update/delete avec middleware auth
 *
 * Note : createCoreRouter avec option config est appele avant le chargement
 * des schemas Strapi — routes definies manuellement pour eviter l'erreur
 * "Cannot read properties of undefined (reading 'kind')".
 */

const READ_MW  = [{ name: 'global::sponsored-auth', config: { roles: ['super_admin', 'regie', 'redacteur'] } }];
const WRITE_MW = [{ name: 'global::sponsored-auth', config: { roles: ['super_admin', 'regie'] } }];

/** Auth Strapi par défaut désactivée — le middleware sponsored-auth gère l'accès avec le JWT admin. */
const AUTH_OFF = { auth: false as const, policies: [] as [] };

export default {
  routes: [
    // Route custom re-boost (declaree AVANT les routes CRUD)
    {
      method: 'POST',
      path: '/sponsored-campaigns/:campaignId/reboost',
      handler: 'sponsored-reboost.reboost',
      config: { ...AUTH_OFF, middlewares: WRITE_MW },
    },
    // Routes CRUD standard
    {
      method: 'GET',
      path: '/sponsored-reboosts',
      handler: 'sponsored-reboost.find',
      config: { ...AUTH_OFF, middlewares: READ_MW },
    },
    {
      method: 'GET',
      path: '/sponsored-reboosts/:id',
      handler: 'sponsored-reboost.findOne',
      config: { ...AUTH_OFF, middlewares: READ_MW },
    },
    {
      method: 'POST',
      path: '/sponsored-reboosts',
      handler: 'sponsored-reboost.create',
      config: { ...AUTH_OFF, middlewares: WRITE_MW },
    },
    {
      method: 'PUT',
      path: '/sponsored-reboosts/:id',
      handler: 'sponsored-reboost.update',
      config: { ...AUTH_OFF, middlewares: WRITE_MW },
    },
    {
      method: 'DELETE',
      path: '/sponsored-reboosts/:id',
      handler: 'sponsored-reboost.delete',
      config: { ...AUTH_OFF, middlewares: WRITE_MW },
    },
  ],
};
