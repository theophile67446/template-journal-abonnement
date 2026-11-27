export default {
  routes: [
    {
      method: 'GET',
      path: '/subscribers/dashboard-stats',
      handler: 'subscriber.dashboardStats',
      config: { auth: false },
    },
    {
      method: 'GET',
      path: '/subscribers/me/entitlements',
      handler: 'subscriber.meEntitlements',
      config: {
        auth: false,
      },
    },
    {
      method: 'POST',
      path: '/subscribers/login',
      handler: 'subscriber.login',
      config: {
        auth: false
      }
    },
    {
      method: 'POST',
      path: '/subscribers/verify-default-password',
      handler: 'subscriber.verifyDefaultPassword',
      config: {
        auth: false
      }
    },
    {
      method: 'POST',
      path: '/subscribers/:id/reset-default-password',
      handler: 'subscriber.resetDefaultPassword',
      config: {
        auth: false
      }
    },
    {
      method: 'GET',
      path: '/subscribers',
      handler: 'subscriber.find',
      config: {
        auth: false
      }
    },
    {
      method: 'GET',
      path: '/subscribers/:id/reader-access',
      handler: 'subscriber.readerAccess',
      config: {
        auth: false,
      },
    },
    {
      method: 'GET',
      path: '/subscribers/:id',
      handler: 'subscriber.findOne',
      config: {
        auth: false
      }
    },
    {
      method: 'POST',
      path: '/subscribers',
      handler: 'subscriber.create',
      config: {
        auth: false
      }
    },
    {
      method: 'PUT',
      path: '/subscribers/:id',
      handler: 'subscriber.update',
      config: {
        auth: false
      }
    },
    {
      method: 'DELETE',
      path: '/subscribers/:id',
      handler: 'subscriber.delete',
      config: {
        auth: false
      }
    },
    {
      method: 'POST',
      path: '/subscribers/:id/permanent-delete',
      handler: 'subscriber.permanentDelete',
      config: {
        auth: false
      }
    }
  ]
};
