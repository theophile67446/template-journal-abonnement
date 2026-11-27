export default {
  routes: [
    {
      method: 'POST',
      path: '/devices/register',
      handler: 'device.register',
      config: { auth: false },
    },
    {
      method: 'GET',
      path: '/devices/status',
      handler: 'device.status',
      config: { auth: false },
    },
    {
      method: 'POST',
      path: '/devices/revoke',
      handler: 'device.revoke',
      config: { auth: false },
    },
    {
      method: 'POST',
      path: '/devices/admin/reset',
      handler: 'device.adminResetAll',
      config: { auth: false },
    },
    {
      method: 'POST',
      path: '/devices/admin/reset-quota',
      handler: 'device.adminResetQuota',
      config: { auth: false },
    },
    {
      method: 'DELETE',
      path: '/devices/admin/:id',
      handler: 'device.adminDelete',
      config: { auth: false },
    },
  ],
};
