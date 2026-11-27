'use strict';

const EMAIL = 'jp.kamga@gmail.com';

async function main() {
  const { createStrapi, compileStrapi } = require('@strapi/strapi');
  const appContext = await compileStrapi();
  const app = await createStrapi(appContext).load();
  app.log.level = 'error';
  global.strapi = app;

  const rows = await strapi.documents('api::subscriber.subscriber').findMany({
    filters: { email: EMAIL },
    limit: 1,
  });
  const sub = rows?.[0];
  if (!sub) {
    console.error('Abonné introuvable:', EMAIL);
    process.exit(1);
  }

  await strapi.documents('api::subscriber.subscriber').update({
    documentId: sub.documentId,
    data: { mustChangePassword: false },
  });

  console.log('mustChangePassword=false pour', EMAIL);
  await app.destroy();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
