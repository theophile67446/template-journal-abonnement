'use strict';

/**
 * Repair corrupted subscriber names by matching on email
 * from the seed data file.
 */

const fs = require('fs');
const path = require('path');

const SEED_FILE = path.resolve(process.cwd(), 'data', 'cameroon-tribune-seed.json');

async function fixSubscriberNames() {
  const seed = JSON.parse(fs.readFileSync(SEED_FILE, 'utf8'));
  const nameByEmail = new Map();
  for (const sub of seed.subscribers) {
    nameByEmail.set(sub.email.toLowerCase(), sub.name);
  }

  const uid = 'api::subscriber.subscriber';
  const all = await strapi.documents(uid).findMany({ limit: 1000 });

  let fixed = 0;
  let skipped = 0;

  for (const subscriber of all) {
    const seedName = nameByEmail.get((subscriber.email || '').toLowerCase());

    if (!seedName) {
      // Not a seed subscriber, skip
      skipped++;
      continue;
    }

    if (subscriber.name === seedName) {
      console.log(`  ✓ ${subscriber.email} — already correct`);
      skipped++;
      continue;
    }

    console.log(`  ✎ ${subscriber.email}: "${subscriber.name || '(null)'}" → "${seedName}"`);
    await strapi.documents(uid).update({
      documentId: subscriber.documentId,
      data: { name: seedName },
    });
    fixed++;
  }

  console.log(`\nDone: ${fixed} fixed, ${skipped} skipped, ${all.length} total.`);
}

async function main() {
  const { createStrapi, compileStrapi } = require('@strapi/strapi');

  const appContext = await compileStrapi();
  const app = await createStrapi(appContext).load();
  app.log.level = 'error';
  global.strapi = app;

  console.log('[fix-subscriber-names] Repairing corrupted names...\n');
  await fixSubscriberNames();

  await app.destroy();
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
