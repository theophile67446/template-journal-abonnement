'use strict';

const bcrypt = require('bcryptjs');

const EMAIL = 'jp.kamga@gmail.com';
const PASSWORD = 'User123!';

async function main() {
  const { createStrapi, compileStrapi } = require('@strapi/strapi');
  const appContext = await compileStrapi();
  const app = await createStrapi(appContext).load();
  app.log.level = 'error';
  global.strapi = app;

  const existing = await strapi.documents('api::subscriber.subscriber').findMany({
    filters: { email: EMAIL },
    limit: 1,
  });

  if (existing?.[0]) {
    console.log('Abonné déjà présent:', EMAIL);
    await app.destroy();
    process.exit(0);
  }

  const hashed = await bcrypt.hash(PASSWORD, 12);
  await strapi.documents('api::subscriber.subscriber').create({
    data: {
      name: 'Jean-Pierre Kamga',
      email: EMAIL,
      category: 'personnel',
      accountStatus: 'actif',
      subscription: '12 mois',
      expiry: '15/09/2026',
      phone: '+237 699 123 456',
      password: hashed,
      isActive: true,
    },
  });

  console.log('Abonné créé:', EMAIL);
  await app.destroy();
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
