const READ_MW = [{ name: 'global::sponsored-auth', config: { roles: ['super_admin', 'regie', 'redacteur'] } }];

/** Auth Strapi par défaut désactivée — le middleware sponsored-auth gère l'accès avec le JWT admin. */
const AUTH_OFF = { auth: false as const, policies: [] as [] };

export default {
  routes: [
    {
      method: 'GET',
      path: '/ad-analytics-events',
      handler: 'ad-analytics-event.find',
      config: { ...AUTH_OFF, middlewares: READ_MW },
    },
    {
      method: 'GET',
      path: '/ad-analytics-events/:id',
      handler: 'ad-analytics-event.findOne',
      config: { ...AUTH_OFF, middlewares: READ_MW },
    },
  ],
};
