import { factories } from '@strapi/strapi';

const uid = 'api::platform-state.platform-state';

export default factories.createCoreController(uid as any, ({ strapi }) => ({
    async bootstrap(ctx) {
        const payload = await strapi.service(uid).getPlatformState();
        ctx.body = { data: payload };
    },

    async save(ctx) {
        const payload = ctx.request.body?.data;

        if (!payload || typeof payload !== 'object') {
            return ctx.badRequest('Le payload applicatif est requis.');
        }

        const savedPayload = await strapi.service(uid).savePlatformState(payload);
        ctx.body = { data: savedPayload };
    },
}));