export default {
  routes: [
    {
      method: 'POST',
      path: '/organization-invites/create',
      handler: 'organization-invite.create',
      config: { auth: false },
    },
    {
      method: 'GET',
      path: '/organization-invites/preview/:token',
      handler: 'organization-invite.previewByToken',
      config: { auth: false },
    },
    {
      method: 'POST',
      path: '/organization-invites/accept',
      handler: 'organization-invite.accept',
      config: { auth: false },
    },
  ],
};
