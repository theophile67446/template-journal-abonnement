export default {
  routes: [
    {
      method: 'POST',
      path: '/sponsored-campaigns/:documentId/activate',
      handler: 'activate.campaignActivate',
      config: { auth: false, policies: [], middlewares: [] },
    },
    {
      method: 'POST',
      path: '/sponsored-campaigns/:documentId/cancel',
      handler: 'activate.campaignCancel',
      config: { auth: false, policies: [], middlewares: [] },
    },
  ],
};
