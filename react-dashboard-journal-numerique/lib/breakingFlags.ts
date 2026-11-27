/**
 * CT-DOC-BREAKING-001 — Breaking news (react-dashboard-journal-numerique)
 * Formulaire v2 toujours actif — pas de feature flag.
 */

export const BREAKING_NEWS_V2_ENABLED = true;

export const BREAKING_PUSH_ENABLED =
  process.env.BREAKING_PUSH_ENABLED === "true";
