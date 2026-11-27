export default {
  routes: [
    {
      method: 'POST',
      path: '/campaigns/send/:id',
      handler: 'campaign.send',
      config: {
        auth: false,
      },
    },
    {
      method: 'GET',
      path: '/campaigns/:id/recipients',
      handler: 'campaign.recipientsList',
      config: {
        auth: false,
      },
    },
    {
      method: 'POST',
      path: '/campaigns/:id/refresh-metrics',
      handler: 'campaign.refreshMetrics',
      config: {
        auth: false,
      },
    },
  ],
};
