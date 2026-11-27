export default {
  routes: [
    {
      method: 'POST',
      path: '/subscription-leads/submit',
      handler: 'subscription-lead.submit',
      config: { auth: false },
    },
  ],
};
