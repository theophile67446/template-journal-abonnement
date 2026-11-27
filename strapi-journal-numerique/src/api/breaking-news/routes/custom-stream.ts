/**
 * GET /api/breaking-news/stream — SSE temps réel (PROMPT 9.1)
 */
export default {
  routes: [
    {
      method: 'GET',
      path: '/breaking-news/stream',
      handler: 'stream.stream',
      config: {
        auth: false,
        policies: [],
        middlewares: [],
      },
    },
  ],
};
