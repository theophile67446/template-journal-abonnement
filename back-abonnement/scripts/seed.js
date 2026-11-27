'use strict';

const fs = require('fs');
const path = require('path');

const uid = 'api::platform-state.platform-state';
const seedVersion = 'cameroon-tribune-v1';

function readSeedPayload() {
  const filePath = path.resolve(process.cwd(), 'data', 'cameroon-tribune-seed.json');
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

async function seedPlatformData() {
  try {
    const payload = readSeedPayload();
    const existing = await strapi.documents(uid).findFirst({});

    const seedData = {
      payload,
      seedVersion,
      seededAt: new Date().toISOString(),
    };

    let result;

    if (!existing) {
      await strapi.documents(uid).create({ data: seedData });
      result = { created: true, updated: false };
    } else {
      await strapi.documents(uid).update({
        documentId: existing.documentId,
        data: seedData,
      });
      result = { created: false, updated: true };
    }

    console.log('Platform state seeded:', result);
  } catch (error) {
    console.log('Could not import Cameroon Tribune seed data');
    console.error(error);
  }
}

async function main() {
  const { createStrapi, compileStrapi } = require('@strapi/strapi');

  const appContext = await compileStrapi();
  const app = await createStrapi(appContext).load();

  app.log.level = 'error';

  global.strapi = app;
  await seedPlatformData();
  await app.destroy();

  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
