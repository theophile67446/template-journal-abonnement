/**
 * Comprehensive seed script for Cameroon Tribune Strapi backend.
 *
 * Usage: npm run seed  (alias: npm run seed:ct)
 *
 * Idempotent: re-running will skip entries whose unique key (slug/id/code) already exists.
 *
 * Seeds in dependency order:
 *   (upload images from data/uploads) → rubrics → authors → articles → breaking-news → kiosque-editions
 *   → subscription-plans → promo-codes → jobs → personalities
 *   → government-functions → government-personalities → government-events → government-mandates
 *   → fact-checks → tenders → multimedia-items → ad-packages → institutional-pages → global
 *
 * Then sets public read permissions on all collection-types and single-types.
 */

'use strict';

const data = require('./seed-data');
const { initSeedMedia } = require('./seed-media');
const { seedSponsoredAnalytics, seedAdAnalytics } = require('./seed-analytics');

const log = (msg) => console.log(`[seed-ct] ${msg}`);

/** Helpers média initialisés au début du seed. */
let media = null;

/** Normalise les slugs Strapi (ASCII, tirets). */
function normalizeSlug(value) {
  if (!value || typeof value !== 'string') return value;
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9-_.~]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function withNormalizedSlug(entry) {
  if (entry.slug) entry.slug = normalizeSlug(entry.slug);
  return entry;
}

async function findBySlug(model, slug) {
  if (!slug) return null;
  const results = await strapi.documents(`api::${model}.${model}`).findMany({
    filters: { slug: { $eq: slug } },
    limit: 1,
  });
  return results?.[0] || null;
}

async function findByField(model, field, value) {
  if (value === undefined || value === null) return null;
  const results = await strapi.documents(`api::${model}.${model}`).findMany({
    filters: { [field]: { $eq: value } },
    limit: 1,
  });
  return results?.[0] || null;
}

async function upsertBySlug(model, entry, status = 'published') {
  withNormalizedSlug(entry);
  if (!entry.slug) {
    return strapi.documents(`api::${model}.${model}`).create({ data: entry, status });
  }
  const existing = await findBySlug(model, entry.slug);
  if (existing) {
    return strapi.documents(`api::${model}.${model}`).update({
      documentId: existing.documentId,
      data: entry,
      status,
    });
  }
  return strapi.documents(`api::${model}.${model}`).create({ data: entry, status });
}

async function upsertByField(model, field, entry, status = 'published') {
  const value = entry[field];
  const existing = await findByField(model, field, value);
  if (existing) {
    return strapi.documents(`api::${model}.${model}`).update({
      documentId: existing.documentId,
      data: entry,
      status,
    });
  }
  return strapi.documents(`api::${model}.${model}`).create({ data: entry, status });
}

async function upsertSingle(model, entry) {
  // Single types: just use create (Strapi replaces if exists for single types)
  // Strapi 5 single type pattern: documents API handles it
  return strapi.documents(`api::${model}.${model}`).update({
    documentId: undefined,
    data: entry,
    status: 'published',
  }).catch(async () => {
    return strapi.documents(`api::${model}.${model}`).create({
      data: entry,
      status: 'published',
    });
  });
}

// ============================================================================
// SEEDERS
// ============================================================================

async function seedRubrics() {
  log(`Seeding ${data.rubrics.length} rubrics...`);
  const map = {};
  for (const r of data.rubrics) {
    const saved = await upsertBySlug('rubric', r);
    map[r.slug] = saved;
  }
  return map;
}

async function seedCategories() {
  log(`Seeding ${data.categories.length} categories...`);
  const map = {};
  for (const c of data.categories) {
    const saved = await upsertBySlug('category', c);
    map[c.slug] = saved;
  }
  return map;
}

async function seedAuthors() {
  log(`Seeding ${data.authors.length} authors...`);
  const map = {};
  for (const a of data.authors) {
    const { slug: originalSlug, ...payload } = a;
    try {
      const saved = await upsertByField('author', 'email', payload);
      map[originalSlug || a.email] = saved;
    } catch (err) {
      console.error(`[seed-ct] FAILED author "${a.name}" (email=${a.email}): ${err.message}`);
      throw err;
    }
  }
  return map;
}

const PREMIUM_ARTICLE_COUNT = 10;

/** Tire `count` indices uniques pour les articles premium (Fisher-Yates partiel). */
function pickRandomPremiumIndices(total, count) {
  const indices = Array.from({ length: total }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return new Set(indices.slice(0, Math.min(count, total)));
}

async function seedArticles(rubricMap, authorMap, categoryMap) {
  log(`Seeding ${data.articles.length} articles...`);
  const articleMap = {};
  const premiumIndices = pickRandomPremiumIndices(
    data.articles.length,
    PREMIUM_ARTICLE_COUNT
  );
  const premiumSlugs = [];
  let index = 0;
  for (const article of data.articles) {
    const rubric = rubricMap[article._rubricSlug];
    const author = authorMap[article._authorSlug];
    const category = categoryMap[article._categorySlug];
    const { _rubricSlug, _authorSlug, _categorySlug, _coverFile, ...payload } = article;
    payload.rubric = rubric?.documentId || null;
    payload.author = author?.documentId || null;
    payload.category = category?.documentId || null;
    payload.isPremium = premiumIndices.has(index);
    if (payload.isPremium) premiumSlugs.push(payload.slug);
    payload.imageUrl = data.articleImages.getArticleImageUrl(article);
    const coverId = media?.pickCoverForArticle(article, index);
    if (coverId) payload.cover = coverId;
    const saved = await upsertBySlug('article', payload);
    if (payload.slug) articleMap[payload.slug] = saved;
    index += 1;
  }
  log(
    `Articles premium (${premiumSlugs.length}/${data.articles.length}): ${premiumSlugs.join(', ')}`
  );
  return articleMap;
}

async function seedBreakingNews(articleMap = {}) {
  log(`Seeding ${data.breakingNews.length} breaking news items (v2)...`);
  for (const item of data.breakingNews) {
    const { seed_key, article_slug, ...payload } = item;

    if (article_slug && articleMap[article_slug]) {
      payload.article = { connect: [{ documentId: articleMap[article_slug].documentId }] };
    }

    const existing = await strapi.documents('api::breaking-news.breaking-news').findMany({
      filters: seed_key
        ? { title: { $eq: payload.title || payload.text?.slice(0, 80) } }
        : { text: { $eq: payload.text } },
      limit: 1,
    });

    if (existing?.length) {
      await strapi.documents('api::breaking-news.breaking-news').update({
        documentId: existing[0].documentId,
        data: payload,
      });
    } else {
      await strapi.documents('api::breaking-news.breaking-news').create({ data: payload });
    }
  }
}

async function seedKiosqueEditions() {
  log(`Seeding ${data.kiosqueEditions.length} kiosque editions...`);
  let index = 0;
  for (const e of data.kiosqueEditions) {
    const payload = { ...e };
    const coverId = media?.pickByIndex(index);
    if (coverId) payload.cover = coverId;
    await upsertByField('kiosque-edition', 'editionId', payload);
    index += 1;
  }
}

async function seedSubscriptionPlans() {
  log(`Seeding ${data.subscriptionPlans.length} subscription plans...`);
  for (const p of data.subscriptionPlans) {
    await upsertByField('subscription-plan', 'code', p);
  }
}

async function seedPromoCodes() {
  log(`Seeding ${data.promoCodes.length} promo codes...`);
  for (const p of data.promoCodes) {
    await upsertByField('promo-code', 'code', p);
  }
}

async function seedJobs() {
  log(`Seeding ${data.jobs.length} jobs...`);
  let index = 0;
  for (const j of data.jobs) {
    const payload = { ...j };
    const logoId = media?.pickByIndex(index);
    if (logoId) payload.companyLogo = logoId;
    await upsertByField('job', 'jobCode', payload);
    index += 1;
  }
}

async function seedPersonalities() {
  log(`Seeding ${data.personalities.length} personalities...`);
  let index = 0;
  for (const p of data.personalities) {
    const payload = { ...p };
    const avatarId = media?.pickAvatarForSlug(p.slug, index);
    if (avatarId) payload.avatar = avatarId;
    await upsertBySlug('personality', payload);
    index += 1;
  }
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
  let index = 0;
  for (const p of data.governmentPersonalities) {
    const payload = { ...p };
    const avatarId = media?.pickAvatarForSlug(p.slug, index);
    if (avatarId) payload.avatar = avatarId;
    const saved = await upsertBySlug('government-personality', payload);
    map[p.slug] = saved;
    index += 1;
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
    const { _functionId, _personalitySlug, _eventId, ...payload } = m;
    payload.governmentFunction = funcMap[_functionId]?.documentId || null;
    payload.personality = persoMap[_personalitySlug]?.documentId || null;
    payload.event = _eventId ? eventMap[_eventId]?.documentId || null : null;
    await upsertByField('government-mandate', 'mandateId', payload);
  }
}

async function seedFactChecks() {
  log(`Seeding ${data.factChecks.length} fact-checks...`);
  let index = 0;
  for (const f of data.factChecks) {
    const payload = { ...f };
    const imageId = media?.pickByIndex(index);
    if (imageId) payload.image = imageId;
    await upsertBySlug('fact-check', payload);
    index += 1;
  }
}

async function seedTenders() {
  log(`Seeding ${data.tenders.length} tenders...`);
  for (const t of data.tenders) {
    await upsertByField('tender', 'reference', t);
  }
}

async function seedLegalNoticeTypes() {
  log(`Seeding ${data.legalNoticeTypes.length} legal notice types...`);
  for (const t of data.legalNoticeTypes) {
    await upsertByField('legal-notice-type', 'code', t);
  }
}

async function seedLegalNotices() {
  log(`Seeding ${data.legalNotices.length} legal notices...`);
  for (const n of data.legalNotices) {
    await upsertByField('legal-notice', 'reference', withNormalizedSlug({ ...n }));
  }
}

async function seedMultimediaItems() {
  log(`Seeding ${data.multimediaItems.length} multimedia items...`);
  let index = 0;
  for (const m of data.multimediaItems) {
    const payload = { ...m };
    const thumbId = media?.pickByIndex(index);
    if (thumbId) payload.thumbnailMedia = thumbId;
    await upsertBySlug('multimedia-item', payload);
    index += 1;
  }
}

async function seedAdPackages() {
  log(`Seeding ${data.adPackages.length} ad packages...`);
  for (const p of data.adPackages) {
    await upsertByField('ad-package', 'code', p);
  }
}

async function seedAdvertisers() {
  log(`Seeding ${data.advertisers.length} advertisers...`);
  for (const a of data.advertisers) {
    await upsertByField('advertiser', 'company_name', a);
  }
}

async function seedReservations() {
  log(`Seeding ${data.adReservations.length} ad reservations...`);
  const saved = [];
  for (const r of data.adReservations) {
    const { package_code, advertiser_name, ...payload } = r;

    const pkg = package_code
      ? await findByField('ad-package', 'code', package_code)
      : null;
    if (package_code && !pkg) {
      log(`  ⚠️ Package not found: ${package_code} — skipping reservation ${r.reference}`);
      continue;
    }

    const adv = advertiser_name
      ? await findByField('advertiser', 'company_name', advertiser_name)
      : null;
    if (advertiser_name && !adv) {
      log(`  ⚠️ Advertiser not found: ${advertiser_name} — skipping reservation ${r.reference}`);
      continue;
    }

    if (pkg) {
      payload.ad_space = { connect: [{ documentId: pkg.documentId }] };
    }
    if (adv) {
      payload.advertiser = { connect: [{ documentId: adv.documentId }] };
    }

    try {
      const row = await upsertByField('ad-reservation', 'reference', payload);
      saved.push(row);
    } catch (err) {
      log(`  ⚠️ Reservation ${r.reference} ignorée: ${err.message}`);
    }
  }
  return saved;
}

async function seedSponsoredCampaigns(articleMap) {
  log(`Seeding ${data.sponsoredCampaigns.length} sponsored campaigns...`);
  const campaigns = [];

  for (const c of data.sponsoredCampaigns) {
    const {
      contractReference,
      article_slug,
      advertiser_name,
      package_code,
      ...payload
    } = c;

    const article = articleMap[article_slug] ?? (await findBySlug('article', article_slug));
    const advertiser = await findByField('advertiser', 'company_name', advertiser_name);
    const pkg = package_code ? await findByField('ad-package', 'code', package_code) : null;

    if (!article) {
      log(`  ⚠️ Article not found: ${article_slug} — skip ${contractReference}`);
      continue;
    }
    if (!advertiser) {
      log(`  ⚠️ Advertiser not found: ${advertiser_name} — skip ${contractReference}`);
      continue;
    }

    payload.contractReference = contractReference;
    payload.article = { connect: [{ documentId: article.documentId }] };
    payload.advertiser = { connect: [{ documentId: advertiser.documentId }] };
    if (pkg) payload.adPackage = { connect: [{ documentId: pkg.documentId }] };

    const existing = await findByField('sponsored-campaign', 'contractReference', contractReference);

    try {
      let saved;
      if (existing) {
        saved = await strapi.documents('api::sponsored-campaign.sponsored-campaign').update({
          documentId: existing.documentId,
          data: payload,
        });
      } else {
        saved = await strapi.documents('api::sponsored-campaign.sponsored-campaign').create({
          data: payload,
        });
      }

      const isActiveStatus = ['active', 'boost_ended'].includes(payload.status);
      await strapi.documents('api::article.article').update({
        documentId: article.documentId,
        data: {
          isSponsored: isActiveStatus || payload.status === 'completed',
          sponsoredBadgeActive: isActiveStatus || payload.isPermanentBadge === true,
          featuredUntil: payload.endAt ?? payload.boostEndsAt ?? null,
          isFeatured: payload.sponsorshipModel === 'featured_window' && isActiveStatus,
        },
        status: 'published',
      });

      campaigns.push(saved);
    } catch (err) {
      log(`  ⚠️ Campagne ${contractReference} ignorée: ${err.message}`);
    }
  }

  return campaigns;
}

async function loadReservationsForAnalytics() {
  const rows = await strapi.documents('api::ad-reservation.ad-reservation').findMany({
    populate: ['ad_space', 'advertiser'],
    limit: 100,
  });
  return rows ?? [];
}

async function loadCampaignsForAnalytics() {
  const rows = await strapi.documents('api::sponsored-campaign.sponsored-campaign').findMany({
    populate: ['article', 'advertiser'],
    limit: 100,
  });
  return rows ?? [];
}

async function seedInstitutionalPages() {
  log(`Seeding ${data.institutionalPages.length} institutional pages...`);
  for (const p of data.institutionalPages) {
    await upsertBySlug('institutional-page', p);
  }
}

async function seedGlobal() {
  log('Seeding global single-type...');
  try {
    await strapi.documents('api::global.global').update({
      documentId: undefined,
      data: data.global,
      status: 'published',
    });
  } catch (e) {
    await strapi.documents('api::global.global').create({
      data: data.global,
      status: 'published',
    });
  }
}

// ============================================================================
// PERMISSIONS
// ============================================================================

async function setPublicPermissions() {
  log('Setting public read permissions...');
  const publicRole = await strapi
    .query('plugin::users-permissions.role')
    .findOne({ where: { type: 'public' } });

  if (!publicRole) {
    log('WARN: public role not found; skipping permission setup');
    return;
  }

  const contentTypes = [
    'rubric',
    'category',
    'author',
    'article',
    'breaking-news',
    'kiosque-edition',
    'subscription-plan',
    'promo-code',
    'job',
    'personality',
    'government-function',
    'government-personality',
    'government-event',
    'government-mandate',
    'fact-check',
    'tender',
    'legal-notice-type',
    'legal-notice',
    'multimedia-item',
    'ad-package',
    'advertiser',
    'ad-reservation',
    'institutional-page',
    'global',
    'about',
  ];

  const actions = ['find', 'findOne'];

  for (const ct of contentTypes) {
    for (const action of actions) {
      const actionId = `api::${ct}.${ct}.${action}`;
      try {
        const existing = await strapi
          .query('plugin::users-permissions.permission')
          .findOne({ where: { action: actionId, role: publicRole.id } });
        if (!existing) {
          await strapi.query('plugin::users-permissions.permission').create({
            data: { action: actionId, role: publicRole.id },
          });
        }
      } catch (e) {
        // Some actions don't exist for single types — ignore
      }
    }
  }
  log('Public permissions configured.');
}

// ============================================================================
// MAIN
// ============================================================================

async function seedAll() {
  try {
    log('=== Starting Cameroon Tribune seed ===');

    media = await initSeedMedia(strapi);

    const rubricMap = await seedRubrics();
    const categoryMap = await seedCategories();
    const authorMap = await seedAuthors();
    const articleMap = await seedArticles(rubricMap, authorMap, categoryMap);
    await seedBreakingNews(articleMap);
    await seedKiosqueEditions();
    await seedSubscriptionPlans();
    await seedPromoCodes();
    await seedJobs();
    await seedPersonalities();

    const functionMap = await seedGovernmentFunctions();
    const persoMap = await seedGovernmentPersonalities();
    const eventMap = await seedGovernmentEvents();
    await seedGovernmentMandates(functionMap, persoMap, eventMap);

    await seedFactChecks();
    await seedTenders();
    await seedLegalNoticeTypes();
    await seedLegalNotices();
    await seedMultimediaItems();
    await seedAdPackages();
    await seedAdvertisers();
    await seedReservations();
    await seedSponsoredCampaigns(articleMap);
    await seedInstitutionalPages();
    await seedGlobal();

    await setPublicPermissions();

    log('=== Seeding analytics demo ===');
    const campaigns = await loadCampaignsForAnalytics();
    const reservations = await loadReservationsForAnalytics();
    await seedSponsoredAnalytics(strapi, campaigns);
    await seedAdAnalytics(strapi, reservations);

    const sample = await findBySlug('article', 'premium-vatican');
    if (sample?.documentId) {
      const withCover = await strapi.documents('api::article.article').findOne({
        documentId: sample.documentId,
        populate: ['cover'],
      });
      log(
        `Vérif. cover article premium-vatican: ${withCover?.cover?.url ? withCover.cover.url : 'non lié'}`
      );
    }

    log('=== Seed completed successfully ===');
  } catch (error) {
    console.error('[seed-ct] FAILED:', error);
    throw error;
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
