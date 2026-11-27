import { factories } from '@strapi/strapi';

export default factories.createCoreRouter('api::site-asset.site-asset' as any, {
    config: {
        find: { auth: false },
        update: { auth: false },
        delete: { auth: false },
    },
});

