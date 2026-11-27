/**
 * Routes REST append-only pour breaking-news-audit-log (PROMPT 3.3).
 * PUT / DELETE absents volontairement.
 */
export default {
  routes: [
    {
      method: 'GET',
      path: '/breaking-news-audit-logs',
      handler: 'breaking-news-audit-log.find',
      config: { policies: [] },
    },
    {
      method: 'GET',
      path: '/breaking-news-audit-logs/:id',
      handler: 'breaking-news-audit-log.findOne',
      config: { policies: [] },
    },
    {
      method: 'POST',
      path: '/breaking-news-audit-logs',
      handler: 'breaking-news-audit-log.create',
      config: { policies: [] },
    },
  ],
};
