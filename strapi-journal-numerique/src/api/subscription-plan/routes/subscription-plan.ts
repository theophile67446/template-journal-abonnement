export default {
  routes: [
    { method: 'GET',    path: '/subscription-plans',     handler: 'subscription-plan.find',    config: { auth: false, policies: [], middlewares: [] } },
    { method: 'GET',    path: '/subscription-plans/:id', handler: 'subscription-plan.findOne', config: { auth: false, policies: [], middlewares: [] } },
    { method: 'POST',   path: '/subscription-plans',     handler: 'subscription-plan.create',  config: { auth: false, policies: [], middlewares: [] } },
    { method: 'PUT',    path: '/subscription-plans/:id', handler: 'subscription-plan.update',  config: { auth: false, policies: [], middlewares: [] } },
    { method: 'DELETE', path: '/subscription-plans/:id', handler: 'subscription-plan.delete',  config: { auth: false, policies: [], middlewares: [] } },
  ],
};
