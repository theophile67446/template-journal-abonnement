import { factories } from '@strapi/strapi';

// Export the core router directly so Strapi evaluates the routes getter
// lazily (after content-types are registered). Custom routes are in
// custom-device.ts which Strapi loads automatically.
export default factories.createCoreRouter('api::device.device' as any, {
    config: {
        find: { auth: false },
        findOne: { auth: false },
        create: { auth: false },
        update: { auth: false },
        delete: { auth: false },
    },
});

