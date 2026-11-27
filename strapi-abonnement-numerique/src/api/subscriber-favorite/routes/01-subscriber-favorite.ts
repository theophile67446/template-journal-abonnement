export default {
  routes: [
    {
      method: 'GET',
      path: '/subscriber-favorites/me',
      handler: 'subscriber-favorite.meList',
      config: { auth: false },
    },
    {
      method: 'POST',
      path: '/subscriber-favorites/me',
      handler: 'subscriber-favorite.meAdd',
      config: { auth: false },
    },
    {
      method: 'POST',
      path: '/subscriber-favorites/me/sync',
      handler: 'subscriber-favorite.meSync',
      config: { auth: false },
    },
    {
      method: 'DELETE',
      path: '/subscriber-favorites/me/:articleSlug',
      handler: 'subscriber-favorite.meRemove',
      config: { auth: false },
    },
  ],
};
