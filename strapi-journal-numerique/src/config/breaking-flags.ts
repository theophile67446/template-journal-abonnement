/**
 * CT-DOC-BREAKING-001 — Breaking news (strapi-journal-numerique)
 * Cron lifecycle toujours actif.
 */

export const BREAKING_LIFECYCLE_CRON_ENABLED = true;

export const BREAKING_LIFECYCLE_RUN_TOKEN =
  process.env.BREAKING_LIFECYCLE_RUN_TOKEN ?? "";

export const BREAKING_WEBSOCKET_ENABLED =
  process.env.BREAKING_WEBSOCKET_ENABLED === "true";
