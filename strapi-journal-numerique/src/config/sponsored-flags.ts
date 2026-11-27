/**
 * CT-DOC-SPONSOR-001 — Articles sponsorisés (strapi-journal-numerique)
 * Activer en prod : SPONSORED_ARTICLES_ENABLED=true
 */

export const SPONSORED_ARTICLES_ENABLED =
  process.env.SPONSORED_ARTICLES_ENABLED === 'true';

export const SPONSORED_LIFECYCLE_CRON_ENABLED =
  SPONSORED_ARTICLES_ENABLED &&
  process.env.SPONSORED_LIFECYCLE_CRON_ENABLED !== 'false';

export const SPONSORED_ANALYTICS_RATE_LIMIT = parseInt(
  process.env.SPONSORED_ANALYTICS_RATE_LIMIT ?? '60',
  10
);

export const SPONSORED_EXPORT_MAX_ROWS = parseInt(
  process.env.SPONSORED_EXPORT_MAX_ROWS ?? '10000',
  10
);
