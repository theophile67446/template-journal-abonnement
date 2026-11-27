/**
 * Routes admin subscription-lead — auth token requis (pas de Public).
 * GET  /subscription-leads          → liste paginée avec filtres
 * PATCH /subscription-leads/:documentId/status → mise à jour statut + notes
 */
export default {
  routes: [
    {
      method: 'GET',
      path: '/subscription-leads',
      handler: 'subscription-lead.adminList',
      config: {
        auth: { scope: ['api::subscription-lead.subscription-lead.adminList'] },
      },
    },
    {
      method: 'GET',
      path: '/subscription-leads/:documentId',
      handler: 'subscription-lead.adminGetOne',
      config: {
        auth: { scope: ['api::subscription-lead.subscription-lead.adminGetOne'] },
      },
    },
    {
      method: 'PATCH',
      path: '/subscription-leads/:documentId/status',
      handler: 'subscription-lead.adminUpdateStatus',
      config: {
        auth: { scope: ['api::subscription-lead.subscription-lead.adminUpdateStatus'] },
      },
    },
  ],
};
