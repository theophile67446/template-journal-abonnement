export default {
  routes: [
    {
      method: 'GET',
      path: '/password-resets/subscribers/:id',
      handler: 'password-reset.listForSubscriber',
      config: { auth: false },
    },
    {
      method: 'POST',
      path: '/password-resets/subscribers/:id/email',
      handler: 'password-reset.createEmailReset',
      config: { auth: false },
    },
    {
      method: 'POST',
      path: '/password-resets/subscribers/:id/code',
      handler: 'password-reset.createCodeReset',
      config: { auth: false },
    },
    {
      method: 'POST',
      path: '/password-resets/complete-email',
      handler: 'password-reset.completeEmailReset',
      config: { auth: false },
    },
    {
      method: 'POST',
      path: '/password-resets/change-forced-password',
      handler: 'password-reset.changeForcedPassword',
      config: { auth: false },
    },
  ],
};
