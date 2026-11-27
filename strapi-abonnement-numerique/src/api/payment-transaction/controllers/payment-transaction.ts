import { factories } from '@strapi/strapi';

const uid = 'api::payment-transaction.payment-transaction';

export default factories.createCoreController(uid as any, ({ strapi }) => ({
    async find(ctx) {
        const actorId = ctx.request.headers['x-account-id'];
        const actorType = ctx.request.headers['x-account-type'];
        if (actorType === 'subscriber' && actorId) {
            ctx.query = {
                ...ctx.query,
                filters: {
                    ...((ctx.query?.filters as any) ?? {}),
                    subscriberId: actorId,
                },
            };
        }
        return super.find(ctx);
    },

    async recheck(ctx) {
        const transactionId = ctx.params.id;
        const result = await strapi.service(uid as any).recheck(transactionId, {
            actorId: ctx.request.headers['x-account-id'],
            actorType: ctx.request.headers['x-account-type'],
        });

        ctx.body = result;
    },

    async confirm(ctx) {
        const transactionId = ctx.params.id;
        const result = await strapi.service(uid as any).confirm(transactionId, {
            actorId: ctx.request.headers['x-account-id'],
            actorType: ctx.request.headers['x-account-type'],
            ip: ctx.request.ip,
        });

        ctx.status = result.ok === false ? 400 : 200;
        ctx.body = result;
    },
}));
