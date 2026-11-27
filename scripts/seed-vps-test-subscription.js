'use strict';

const EMAIL = 'jp.kamga@gmail.com';

async function main() {
  const { createStrapi, compileStrapi } = require('@strapi/strapi');
  const appContext = await compileStrapi();
  const app = await createStrapi(appContext).load();
  app.log.level = 'error';
  global.strapi = app;

  const subs = await strapi.documents('api::subscriber.subscriber').findMany({
    filters: { email: EMAIL },
    limit: 1,
  });
  const subscriber = subs?.[0];
  if (!subscriber) {
    console.error('Abonne introuvable:', EMAIL);
    process.exit(1);
  }

  const offers = await strapi.documents('api::subscription-offer.subscription-offer').findMany({
    filters: { active: true },
    limit: 5,
  });
  let offer = offers?.find((o) => /digital|article|12/i.test(String(o.name || o.description || '')));
  if (!offer) offer = offers?.[0];
  if (!offer) {
    offer = await strapi.documents('api::subscription-offer.subscription-offer').create({
      data: {
        name: 'E2E Digital 12 mois',
        duration: '12 mois',
        durationMonths: 12,
        price: '25000',
        priceNum: 25000,
        active: true,
        description: 'Acces articles premium digital et editions PDF',
        billingType: 'individual',
      },
    });
    console.log('Offre creee:', offer.documentId);
  }

  const existing = await strapi.documents('api::subscription.subscription').findMany({
    filters: { subscriberId: subscriber.documentId },
    limit: 5,
  });
  const active = (existing ?? []).find((s) => s.subscriptionStatus === 'actif');
  if (active) {
    console.log('Subscription active deja presente:', active.documentId);
    await app.destroy();
    process.exit(0);
  }

  const start = new Date();
  const end = new Date();
  end.setMonth(end.getMonth() + 12);
  const fmt = (d) =>
    `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;

  await strapi.documents('api::subscription.subscription').create({
    data: {
      subscriberId: subscriber.documentId,
      subscriberName: subscriber.name || 'Jean-Pierre Kamga',
      offerId: offer.documentId,
      offer: offer.name || 'E2E Digital 12 mois',
      startDate: fmt(start),
      endDate: fmt(end),
      subscriptionStatus: 'actif',
      amount: String(offer.priceNum || 25000),
      paymentMethod: 'seed-e2e',
      source: 'system',
      billingScope: 'individual',
      seatCount: 1,
    },
  });

  console.log('Subscription active creee pour', EMAIL);
  await app.destroy();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
