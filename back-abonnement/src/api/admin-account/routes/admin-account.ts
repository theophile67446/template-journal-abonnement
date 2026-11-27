import { factories } from '@strapi/strapi';

export default factories.createCoreRouter('api::admin-account.admin-account' as any, {
    config: {
        find: { auth: false },
        findOne: { auth: false },
        create: { auth: false },
        update: { auth: false },
        delete: { auth: false },
    },
});

