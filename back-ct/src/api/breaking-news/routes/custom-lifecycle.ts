/**
 * POST /api/breaking-news/run-lifecycle — déclenchement manuel (PROMPT 4.1)
 */
export default {
  routes: [
    {
      method: 'POST',
      path: '/breaking-news/run-lifecycle',
      handler: 'lifecycle.runLifecycle',
      config: {
        auth: {
          scope: ['admin'],
        },
      },
    },
  ],
};
