export default {
  routes: [
    {
      method: "POST",
      path: "/newsletter-campaigns/test-send",
      handler: "newsletter-campaign.testSend",
      config: { policies: [], middlewares: [] },
    },
    {
      method: "POST",
      path: "/newsletter-campaigns/:documentId/dispatch",
      handler: "newsletter-campaign.dispatch",
      config: { policies: [], middlewares: [] },
    },
  ],
};
