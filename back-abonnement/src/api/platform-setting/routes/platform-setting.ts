import { factories } from '@strapi/strapi';

export default factories.createCoreRouter('api::platform-setting.platform-setting' as any, {
    config: {
        find: { auth: false },
        update: { auth: false },
        delete: { auth: false },
    },
});

