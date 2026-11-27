/**
 * CT-DOC-SPONSOR-001 T-05 — Articles isSponsored sans campagne liée.
 *
 *   node scripts/migrate-sponsored-legacy.js --dry-run
 *   node scripts/migrate-sponsored-legacy.js
 */
'use strict';

const { createStrapi, compileStrapi } = require('@strapi/strapi');

const dryRun = process.argv.includes('--dry-run');
const log = (msg) => console.log(`[migrate-sponsored-legacy] ${msg}`);

async function main() {
  const appContext = await compileStrapi();
  const strapi = await createStrapi(appContext).load();

  try {
    const articles = await strapi.db.query('api::article.article').findMany({
      where: {
        $or: [{ isSponsored: true }, { sponsoredBadgeActive: true }],
      },
      populate: ['sponsoredCampaign'],
      limit: 5000,
    });

    let cleared = 0;
    for (const article of articles) {
      const hasCampaign = !!article.sponsoredCampaign;
      if (hasCampaign) continue;

      log(
        `${dryRun ? '[dry-run] ' : ''}Clear legacy flags: ${article.documentId} — ${article.title?.slice(0, 60) ?? ''}`
      );

      if (!dryRun) {
        await strapi.db.query('api::article.article').update({
          where: { id: article.id },
          data: {
            isSponsored: false,
            sponsoredBadgeActive: false,
            isFeatured: false,
            featuredUntil: null,
          },
        });
      }
      cleared++;
    }

    log(`Done — ${cleared} article(s) sans campagne ${dryRun ? 'identifié(s)' : 'corrigé(s)'}.`);
  } finally {
    await strapi.destroy();
  }
}

main().catch((err) => {
  console.error('[migrate-sponsored-legacy] FAILED:', err);
  process.exit(1);
});
