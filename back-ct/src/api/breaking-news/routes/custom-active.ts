/**
 * GET /api/breaking-news/active — alertes actives filtrées par canal (PROMPT 4.2)
 */
export default {
  routes: [
    {
      method: 'GET',
      path: '/breaking-news/active',
      handler: 'active.findActive',
      config: {
        auth: false,
        policies: [],
        middlewares: [],
      },
    },
  ],
};
