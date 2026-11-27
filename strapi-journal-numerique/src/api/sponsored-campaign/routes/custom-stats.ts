/**
 * Routes stats campagne — avant /sponsored-campaigns/:id (segment stats)
 */
const READ_MW = [
  {
    name: 'global::sponsored-auth',
    config: { roles: ['super_admin', 'regie', 'redacteur'] },
  },
];

export default {
  routes: [
    {
      method: 'GET',
      path: '/sponsored-campaigns/:documentId/stats',
      handler: 'stats.campaignStats',
      config: { auth: false, policies: [], middlewares: READ_MW },
    },
    {
      method: 'GET',
      path: '/sponsored-campaigns/:documentId/benchmark',
      handler: 'stats.campaignBenchmark',
      config: { auth: false, policies: [], middlewares: READ_MW },
    },
  ],
};
