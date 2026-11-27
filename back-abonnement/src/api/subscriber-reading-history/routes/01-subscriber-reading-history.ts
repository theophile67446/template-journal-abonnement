export default {
  routes: [
    {
      method: 'GET',
      path: '/subscriber-reading-histories/top-articles',
      handler: 'subscriber-reading-history.topArticles',
      config: { auth: false },
    },
    {
      method: 'GET',
      path: '/subscriber-reading-histories/me',
      handler: 'subscriber-reading-history.meList',
      config: { auth: false },
    },
    {
      method: 'POST',
      path: '/subscriber-reading-histories/me',
      handler: 'subscriber-reading-history.meUpsert',
      config: { auth: false },
    },
    {
      method: 'POST',
      path: '/subscriber-reading-histories/me/sync',
      handler: 'subscriber-reading-history.meSync',
      config: { auth: false },
    },
    {
      method: 'DELETE',
      path: '/subscriber-reading-histories/me',
      handler: 'subscriber-reading-history.meClear',
      config: { auth: false },
    },
  ],
};
