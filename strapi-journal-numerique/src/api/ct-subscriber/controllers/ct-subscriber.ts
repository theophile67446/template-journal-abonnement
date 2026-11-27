import { factories } from '@strapi/strapi';

export default factories.createCoreController('api::ct-subscriber.ct-subscriber', ({ strapi }) => ({
  async me(ctx) {
    const accountId = ctx.request.headers['x-account-id'] as string | undefined;
    if (!accountId) return ctx.badRequest('X-Account-Id requis.');

    const results = await strapi.documents('api::ct-subscriber.ct-subscriber').findMany({
      filters: { documentId: accountId } as any,
      populate: ['subscription'],
      limit: 1,
    });

    const subscriber = results?.[0];
    if (!subscriber) return ctx.notFound('Abonné introuvable.');

    const sub = subscriber.subscription as any;

    return ctx.send({
      ok: true,
      subscriber: {
        id: subscriber.documentId,
        name: subscriber.name,
        email: subscriber.email,
        phone: subscriber.phone ?? null,
        accountStatus: subscriber.accountStatus,
        isActive: subscriber.isActive !== false,
        registeredAt: subscriber.registeredAt ?? null,
        lastAccess: subscriber.lastAccess ?? null,
        mustChangePassword: subscriber.mustChangePassword === true,
        subscription: sub ? {
          status: sub.status,
          planCode: sub.planCode ?? null,
          planLabel: sub.planLabel ?? null,
          coversDigital: sub.coversDigital ?? true,
          coversPdf: sub.coversPdf ?? false,
          startDate: sub.startDate ?? null,
          endDate: sub.endDate ?? null,
        } : null,
      },
    });
  },

  async entitlements(ctx) {
    const accountId = ctx.request.headers['x-account-id'] as string | undefined;
    if (!accountId) return ctx.badRequest('X-Account-Id requis.');

    const results = await strapi.documents('api::ct-subscriber.ct-subscriber').findMany({
      filters: { documentId: accountId } as any,
      populate: ['subscription'],
      limit: 1,
    });

    const subscriber = results?.[0];
    if (!subscriber) return ctx.notFound('Abonné introuvable.');

    const sub = subscriber.subscription as any;

    let status = 'aucun';
    let coversDigital = false;
    let coversPdf = false;
    let expiresAt: string | null = null;
    let planCode: string | null = null;

    if (sub) {
      status = sub.status ?? 'aucun';
      if (sub.endDate && status === 'actif' && new Date(sub.endDate) < new Date()) {
        status = 'expiré';
      }
      const isActive = status === 'actif';
      coversDigital = isActive ? (sub.coversDigital ?? true) : false;
      coversPdf = isActive ? (sub.coversPdf ?? false) : false;
      expiresAt = sub.endDate ?? null;
      planCode = sub.planCode ?? null;
    }

    return ctx.send({
      ok: true,
      entitlements: { digitalArticles: coversDigital, pdfEditions: coversPdf, status, expiresAt, planCode },
    });
  },
}));
