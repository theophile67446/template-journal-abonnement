'use strict';

async function main() {
  const { createStrapi, compileStrapi } = require('@strapi/strapi');
  const appContext = await compileStrapi();
  const app = await createStrapi(appContext).load();
  app.log.level = 'error';
  global.strapi = app;

  const offerId = 'd9nvnku6rj360qope1bucxde';
  await strapi.documents('api::subscription-offer.subscription-offer').update({
    documentId: offerId,
    data: {
      description: 'Acces articles premium digital et editions PDF kiosque',
    },
  });
  console.log('Offre mise a jour:', offerId);

  const { resolveSubscriberEntitlements } = require('../dist/src/utils/subscriber-entitlements');
  const ent = await resolveSubscriberEntitlements(strapi, 'a76lhav21qq79ux5z2vnluc6');
  console.log('entitlements', JSON.stringify(ent));

  await app.destroy();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
