import { factories } from '@strapi/strapi';

const uid = 'api::organization-invite.organization-invite';

export default factories.createCoreController(uid as any, ({ strapi }) => ({
  async create(ctx) {
    const payload = ctx.request.body?.data ?? ctx.request.body ?? {};
    const actorId = ctx.request.headers['x-account-id'];
    const result = await strapi.service(uid as any).createInvite({
      ...payload,
      invitedBySubscriberId: payload.invitedBySubscriberId ?? actorId,
    });
    ctx.status = result.ok === false ? 400 : 200;
    ctx.body = result;
  },

  async previewByToken(ctx) {
    const token = String(ctx.params.token ?? '').trim();
    const result = await strapi.service(uid as any).previewByToken(token);
    ctx.status = result.ok === false ? 404 : 200;
    ctx.body = result;
  },

  async accept(ctx) {
    const payload = ctx.request.body?.data ?? ctx.request.body ?? {};
    const actorId = ctx.request.headers['x-account-id'];
    const actorType = ctx.request.headers['x-account-type'];
    const result = await strapi.service(uid as any).acceptInvite({
      token: payload.token,
      subscriberId: String(payload.subscriberId ?? actorId ?? ''),
      actorType,
      actorId: String(actorId ?? ''),
    });
    ctx.status = result.ok === false ? 400 : 200;
    ctx.body = result;
  },
}));
