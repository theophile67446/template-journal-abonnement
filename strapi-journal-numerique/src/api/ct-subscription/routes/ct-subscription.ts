export default {
  routes: [
    { method: 'POST',   path: '/ct-subscriptions/upsert-for-subscriber',  handler: 'ct-subscription.upsertForSubscriber',  config: { auth: false, policies: [], middlewares: [] } },
    { method: 'GET',    path: '/ct-subscriptions',                        handler: 'ct-subscription.find',                 config: { auth: false, policies: [], middlewares: [] } },
    { method: 'GET',    path: '/ct-subscriptions/:id',                    handler: 'ct-subscription.findOne',              config: { auth: false, policies: [], middlewares: [] } },
    { method: 'POST',   path: '/ct-subscriptions',                        handler: 'ct-subscription.create',               config: { auth: false, policies: [], middlewares: [] } },
    { method: 'PUT',    path: '/ct-subscriptions/:id',                    handler: 'ct-subscription.update',               config: { auth: false, policies: [], middlewares: [] } },
    { method: 'DELETE', path: '/ct-subscriptions/:id',                    handler: 'ct-subscription.delete',               config: { auth: false, policies: [], middlewares: [] } },
  ],
};
