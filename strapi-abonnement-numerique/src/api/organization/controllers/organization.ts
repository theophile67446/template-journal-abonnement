import { factories } from '@strapi/strapi';

const ORG_UID = 'api::organization.organization' as any;
const SUBSCRIBER_UID = 'api::subscriber.subscriber' as any;

function normalizeCompanyKey(value: string) {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

function guessOrganizationCategory(subscriberCategory: string): string {
  if (subscriberCategory === 'institution') return 'institution';
  if (subscriberCategory === 'organisation_internationale') {
    return 'organisation_internationale';
  }
  return 'entreprise';
}

export default factories.createCoreController(ORG_UID as any, ({ strapi }) => ({
  async migrateFromCompanies(ctx) {
    const accountType = ctx.request.headers['x-account-type'];
    if (accountType !== 'admin') {
      ctx.status = 401;
      ctx.body = { ok: false, error: 'Session administrative requise.' };
      return;
    }

    const dryRun = ctx.query?.dryRun === 'true' || ctx.query?.dryRun === '1';

    const subscribers = await (strapi.documents(SUBSCRIBER_UID) as any).findMany({
      populate: ['organization'],
      limit: 5000,
    });

    const orgDocs = await (strapi.documents(ORG_UID) as any).findMany({
      filters: { deletedAt: { $null: true } },
      limit: 5000,
    });

    const orgByKey = new Map<string, any>();
    for (const org of orgDocs || []) {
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
      duplicatesMerged: 0,
      proposals: [] as Array<{ company: string; organizationId: string; subscriberCount: number }>,
    };

    const companyGroups = new Map<string, any[]>();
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
          organization = await (strapi.documents(ORG_UID) as any).create({
            data: {
              name: displayName,
              category,
              isActive: true,
            },
          });
          orgByKey.set(key, organization);
          report.organizationsCreated += 1;
        } else {
          report.organizationsCreated += 1;
        }
      } else {
        report.duplicatesMerged += 1;
      }

      report.proposals.push({
        company: displayName,
        organizationId: organization?.documentId ?? '(dry-run)',
        subscriberCount: group.length,
      });

      if (dryRun || !organization?.documentId) {
        continue;
      }

      for (const subscriber of group) {
        await (strapi.documents(SUBSCRIBER_UID) as any).update({
          documentId: subscriber.documentId,
          data: {
            organization: organization.documentId,
            company: organization.name || displayName,
          },
        });
        report.subscribersLinked += 1;
      }
    }

    ctx.body = { ok: true, report };
  },
}));
