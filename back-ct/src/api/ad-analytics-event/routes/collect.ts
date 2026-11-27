export default {
  routes: [
    {
      method: 'POST',
      path: '/ad-analytics/collect',
      handler: 'collect.collect',
      config: {
        auth: false,
        policies: [],
        middlewares: [],
      },
    },
  ],
};
