export default {
  routes: [
    // Routes spéciales AVANT /:id pour éviter le conflit de matching
    { method: 'GET', path: '/ct-subscribers/me',              handler: 'ct-subscriber.me',           config: { auth: false, policies: [], middlewares: [] } },
    { method: 'GET', path: '/ct-subscribers/me/entitlements', handler: 'ct-subscriber.entitlements', config: { auth: false, policies: [], middlewares: [] } },
    // CRUD standard
    { method: 'GET',    path: '/ct-subscribers',     handler: 'ct-subscriber.find',    config: { auth: false, policies: [], middlewares: [] } },
    { method: 'GET',    path: '/ct-subscribers/:id', handler: 'ct-subscriber.findOne', config: { auth: false, policies: [], middlewares: [] } },
    { method: 'POST',   path: '/ct-subscribers',     handler: 'ct-subscriber.create',  config: { auth: false, policies: [], middlewares: [] } },
    { method: 'PUT',    path: '/ct-subscribers/:id', handler: 'ct-subscriber.update',  config: { auth: false, policies: [], middlewares: [] } },
    { method: 'DELETE', path: '/ct-subscribers/:id', handler: 'ct-subscriber.delete',  config: { auth: false, policies: [], middlewares: [] } },
  ],
};
