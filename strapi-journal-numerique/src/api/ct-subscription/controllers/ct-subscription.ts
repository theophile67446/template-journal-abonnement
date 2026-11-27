import { factories } from '@strapi/strapi';

export default factories.createCoreController('api::ct-subscription.ct-subscription', ({ strapi }) => ({

  async find(ctx: any) {
    const { pagination = {}, filters = {}, sort } = ctx.query;
    const page     = parseInt(pagination.page ?? '1');
    const pageSize = parseInt(pagination.pageSize ?? '20');

    const where: Record<string, unknown> = {};
    if (filters?.status?.$eq) where['status'] = filters.status.$eq;
    if (filters?.status?.$in) where['status'] = { $in: filters.status.$in };

    const [results, total] = await Promise.all([
      strapi.db.query('api::ct-subscription.ct-subscription').findMany({
        where,
        populate: { subscriber: true },
        orderBy: sort
          ? (Array.isArray(sort) ? sort : [sort]).map((s: string) => {
              const [field, dir] = s.split(':');
              return { [field]: (dir ?? 'asc').toLowerCase() };
            })
          : [{ createdAt: 'desc' }],
        offset: (page - 1) * pageSize,
        limit: pageSize,
      }),
      strapi.db.query('api::ct-subscription.ct-subscription').count({ where }),
    ]);

    const data = results.map((item: any) => {
      const sub = item.subscriber;
      return {
        id: item.id,
        documentId: item.documentId,
        planCode: item.planCode,
        planLabel: item.planLabel,
        status: item.status,
        coversDigital: item.coversDigital,
        coversPdf: item.coversPdf,
        startDate: item.startDate,
        endDate: item.endDate,
        autoRenew: item.autoRenew,
        paymentMethod: item.paymentMethod,
        notes: item.notes,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
        publishedAt: item.publishedAt,
        subscriber: sub
          ? { id: sub.id, documentId: sub.documentId, name: sub.name, email: sub.email, accountStatus: sub.accountStatus }
          : null,
      };
    });

    return ctx.send({
      data,
      meta: {
        pagination: {
          page,
          pageSize,
          pageCount: Math.ceil(total / pageSize),
          total,
        },
      },
    });
  },

  async upsertForSubscriber(ctx: any) {
    const body = ctx.request.body;
    const { subscriberDocumentId, ...fields } = body;

    if (!subscriberDocumentId) {
      return ctx.badRequest('subscriberDocumentId requis.');
    }

    const subData: Record<string, unknown> = {
      status:        fields.status        ?? 'en_attente',
      planCode:      fields.planCode      ?? null,
      planLabel:     fields.planLabel     ?? null,
      coversDigital: fields.coversDigital ?? true,
      coversPdf:     fields.coversPdf     ?? false,
      startDate:     fields.startDate     ?? null,
      endDate:       fields.endDate       ?? null,
      paymentMethod: fields.paymentMethod ?? null,
      notes:         fields.notes         ?? null,
    };

    const subscribers = await strapi.db.query('api::ct-subscriber.ct-subscriber').findMany({
      where: { documentId: subscriberDocumentId },
      populate: { subscription: true },
      limit: 1,
    });

    const subscriber = subscribers[0];
    if (!subscriber) return ctx.notFound('Abonné introuvable.');

    const existingSub = subscriber.subscription;

    if (existingSub?.id) {
      // Garde-fou : si l'abonnement existant est actif et qu'on tente d'en créer un nouveau
      // avec un forfait différent sans résiliation préalable, on bloque
      if (
        existingSub.status === 'actif' &&
        subData.status === 'actif' &&
        existingSub.planCode !== subData.planCode
      ) {
        const existingPlan = existingSub.planLabel || existingSub.planCode || 'actuel';
        return ctx.conflict(
          `Un abonnement actif (${existingPlan}) existe déjà pour cet abonné. Résiliez-le avant d'en attribuer un nouveau.`
        );
      }
      await strapi.db.query('api::ct-subscription.ct-subscription').update({
        where: { id: existingSub.id },
        data: subData,
      });
    } else {
      await strapi.db.query('api::ct-subscription.ct-subscription').create({
        data: {
          ...subData,
          subscriber: subscriber.id,
          publishedAt: new Date(),
        },
      });
    }

    return ctx.send({ ok: true });
  },
}));
