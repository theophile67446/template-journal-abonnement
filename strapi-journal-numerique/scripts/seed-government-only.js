'use strict';

const data = require('./seed-data');

const log = (msg) => console.log(`[seed-gov] ${msg}`);

async function upsertByField(model, field, entry) {
  const existing = await strapi.documents(`api::${model}.${model}`).findMany({
    filters: { [field]: { $eq: entry[field] } },
    limit: 1,
  });
  if (existing?.length) {
    const updated = await strapi.documents(`api::${model}.${model}`).update({
      documentId: existing[0].documentId,
      data: entry,
    });
    log(`  Updated ${model}: ${entry[field]}`);
    return updated;
  }
  const created = await strapi.documents(`api::${model}.${model}`).create({
    data: entry,
  });
  log(`  Created ${model}: ${entry[field]}`);
  return created;
}

async function upsertBySlug(model, entry) {
  return upsertByField(model, 'slug', entry);
}

async function seedGovernmentFunctions() {
  log(`Seeding ${data.governmentFunctions.length} government functions...`);
  const map = {};
  for (const f of data.governmentFunctions) {
    const saved = await upsertByField('government-function', 'functionId', f);
    map[f.functionId] = saved;
  }
  return map;
}

async function seedGovernmentPersonalities() {
  log(`Seeding ${data.governmentPersonalities.length} government personalities...`);
  const map = {};
  for (const p of data.governmentPersonalities) {
    const saved = await upsertBySlug('government-personality', p);
    map[p.slug] = saved;
  }
  return map;
}

async function seedGovernmentEvents() {
  log(`Seeding ${data.governmentEvents.length} government events...`);
  const map = {};
  for (const e of data.governmentEvents) {
    const saved = await upsertByField('government-event', 'eventId', e);
    map[e.eventId] = saved;
  }
  return map;
}

async function seedGovernmentMandates(funcMap, persoMap, eventMap) {
  log(`Seeding ${data.governmentMandates.length} government mandates...`);
  for (const m of data.governmentMandates) {
    const { _personalitySlug, _functionId, _eventId, ...payload } = m;
    payload.governmentFunction = funcMap[_functionId]?.documentId || null;
    payload.personality = persoMap[_personalitySlug]?.documentId || null;
    payload.event = _eventId ? eventMap[_eventId]?.documentId || null : null;
    await upsertByField('government-mandate', 'mandateId', payload);
  }
}

async function seedAll() {
  try {
    log('=== Starting Government-only seed ===');
    const functionMap = await seedGovernmentFunctions();
    const persoMap = await seedGovernmentPersonalities();
    const eventMap = await seedGovernmentEvents();
    await seedGovernmentMandates(functionMap, persoMap, eventMap);
    log('=== Government seed completed ===');
  } catch (e) {
    console.error('Seed failed:', e);
    throw e;
  }
}

async function main() {
  const { createStrapi, compileStrapi } = require('@strapi/strapi');
  const appContext = await compileStrapi();
  const app = await createStrapi(appContext).load();
  app.log.level = 'error';

  await seedAll();

  await app.destroy();
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
