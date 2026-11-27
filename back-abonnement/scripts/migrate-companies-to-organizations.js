'use strict';

/**
 * Regroupe subscriber.company → organizations et lie la relation organization.
 *
 * Usage:
 *   node ./scripts/migrate-companies-to-organizations.js
 *   node ./scripts/migrate-companies-to-organizations.js --dry-run
 */

function normalizeCompanyKey(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

function guessOrganizationCategory(subscriberCategory) {
  if (subscriberCategory === 'institution') return 'institution';
  if (subscriberCategory === 'organisation_internationale') {
    return 'organisation_internationale';
  }
  return 'entreprise';
}

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const { createStrapi, compileStrapi } = require('@strapi/strapi');

  const appContext = await compileStrapi();
  const app = await createStrapi(appContext).load();
  app.log.level = 'error';
  global.strapi = app;

  const ORG_UID = 'api::organization.organization';
  const SUBSCRIBER_UID = 'api::subscriber.subscriber';

  const subscribers = await app.documents(SUBSCRIBER_UID).findMany({
    populate: ['organization'],
    limit: 5000,
  });

  const organizations = await app.documents(ORG_UID).findMany({
    filters: { deletedAt: { $null: true } },
    limit: 5000,
  });

  const orgByKey = new Map();
  for (const org of organizations || []) {
    if (org?.name) {
      orgByKey.set(normalizeCompanyKey(org.name), org);
    }
  }

  const report = {
    dryRun,
    scanned: subscribers?.length ?? 0,
    organizationsCreated: 0,
    subscribersLinked: 0,
    skippedAlreadyLinked: 0,
    skippedEmptyCompany: 0,
  };

  const companyGroups = new Map();
  for (const subscriber of subscribers || []) {
    if (subscriber.organization?.documentId) {
      report.skippedAlreadyLinked += 1;
      continue;
    }
    const company = typeof subscriber.company === 'string' ? subscriber.company.trim() : '';
    if (!company) {
      report.skippedEmptyCompany += 1;
      continue;
    }
    const key = normalizeCompanyKey(company);
    const bucket = companyGroups.get(key) ?? [];
    bucket.push(subscriber);
    companyGroups.set(key, bucket);
  }

  for (const [key, group] of companyGroups.entries()) {
    const displayName = group[0]?.company?.trim() || key;
    let organization = orgByKey.get(key);

    if (!organization) {
      const category = guessOrganizationCategory(group[0]?.category || 'entreprise');
      if (!dryRun) {
        organization = await app.documents(ORG_UID).create({
          data: {
            name: displayName,
            category,
            isActive: true,
          },
        });
        orgByKey.set(key, organization);
      }
      report.organizationsCreated += 1;
    }

    if (dryRun || !organization?.documentId) {
      continue;
    }

    for (const subscriber of group) {
      await app.documents(SUBSCRIBER_UID).update({
        documentId: subscriber.documentId,
        data: {
          organization: organization.documentId,
          company: organization.name || displayName,
        },
      });
      report.subscribersLinked += 1;
    }
  }

  console.log(JSON.stringify(report, null, 2));
  await app.destroy();
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
