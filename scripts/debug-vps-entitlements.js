'use strict';

const EMAIL = 'jp.kamga@gmail.com';

async function main() {
  const { createStrapi, compileStrapi } = require('@strapi/strapi');
  let resolveSubscriberEntitlements;
  try {
    ({ resolveSubscriberEntitlements } = require('../dist/src/utils/subscriber-entitlements'));
  } catch {
    ({ resolveSubscriberEntitlements } = require('../src/utils/subscriber-entitlements'));
  }
  const appContext = await compileStrapi();
  const app = await createStrapi(appContext).load();
  app.log.level = 'error';
  global.strapi = app;

  const subs = await strapi.documents('api::subscriber.subscriber').findMany({
    filters: { email: EMAIL },
    limit: 1,
  });
  const subscriber = subs?.[0];
  console.log('subscriber', subscriber?.documentId, subscriber?.email);

  const all = await strapi.documents('api::subscription.subscription').findMany({ limit: 20 });
  const mine = (all ?? []).filter((s) => String(s.subscriberId) === String(subscriber?.documentId));
  console.log('subscriptions for user', mine.length);
  for (const s of mine) {
    console.log(JSON.stringify({
      id: s.documentId,
      subscriberId: s.subscriberId,
      status: s.subscriptionStatus,
      start: s.startDate,
      end: s.endDate,
      offerId: s.offerId,
      offer: s.offer,
    }));
  }

  const ent = await resolveSubscriberEntitlements(strapi, String(subscriber.documentId));
  console.log('entitlements', JSON.stringify(ent));

  await app.destroy();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
