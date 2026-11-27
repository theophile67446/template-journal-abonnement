import { factories } from '@strapi/strapi';

export default factories.createCoreRouter('api::payment-transaction.payment-transaction' as any, {
    config: {
        find: { auth: false },
        findOne: { auth: false },
        create: { auth: false },
        update: { auth: false },
        delete: { auth: false },
    },
});
