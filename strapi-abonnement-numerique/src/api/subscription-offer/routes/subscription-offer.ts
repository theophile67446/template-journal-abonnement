import { factories } from '@strapi/strapi';

export default factories.createCoreRouter('api::subscription-offer.subscription-offer' as any, {
  config: {
    find: { auth: false },
    findOne: { auth: false },
    create: { auth: false },
    update: { auth: false },
    delete: { auth: false },
  },
});

