export default {
  routes: [
    {
      method: 'POST',
      path: '/editions/:id/linearize-pdf',
      handler: 'edition.linearizePdf',
      config: {
        auth: false,
      },
    },
    {
      method: 'POST',
      path: '/editions/linearize-pdfs',
      handler: 'edition.linearizeAllPdfs',
      config: {
        auth: false,
      },
    },
    {
      method: 'POST',
      path: '/editions/:id/view',
      handler: 'edition.incrementView',
      config: {
        auth: false
      }
    },
    {
      method: 'GET',
      path: '/editions',
      handler: 'edition.find',
      config: {
        auth: false
      }
    },
    {
      method: 'GET',
      path: '/editions/:id',
      handler: 'edition.findOne',
      config: {
        auth: false
      }
    },
    {
      method: 'POST',
      path: '/editions',
      handler: 'edition.create',
      config: {
        auth: false
      }
    },
    {
      method: 'PUT',
      path: '/editions/:id',
      handler: 'edition.update',
      config: {
        auth: false
      }
    },
    {
      method: 'DELETE',
      path: '/editions/:id',
      handler: 'edition.delete',
      config: {
        auth: false
      }
    }
  ]
};
