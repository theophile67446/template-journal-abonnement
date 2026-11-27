import { factories } from '@strapi/strapi';

const uid = 'api::renewal-intent.renewal-intent';

function getActor(ctx: any) {
    return {
        actorId: ctx.request.headers['x-account-id'],
        actorType: ctx.request.headers['x-account-type'],
        ip: ctx.request.ip,
    };
}

export default factories.createCoreController(uid as any, ({ strapi }) => ({
    async find(ctx) {
        const actor = getActor(ctx);
        if (actor.actorType === 'subscriber' && actor.actorId) {
            ctx.query = {
                ...ctx.query,
                filters: {
                    ...((ctx.query?.filters as any) ?? {}),
                    subscriberId: actor.actorId,
                },
            };
        }
        return super.find(ctx);
    },

    async start(ctx) {
        const result = await strapi.service(uid as any).createIntent(ctx.request.body?.data ?? ctx.request.body, getActor(ctx));
        ctx.status = result.ok === false ? 400 : 200;
        ctx.body = result;
    },

    async initiatePayment(ctx) {
        const result = await strapi.service(uid as any).initiatePayment(
            ctx.params.id,
            ctx.request.body?.data ?? ctx.request.body,
            getActor(ctx)
        );
        ctx.status = result.ok === false ? 400 : 200;
        ctx.body = result;
    },
}));
