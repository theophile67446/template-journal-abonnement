/**
 * CT-DOC-SPONSOR-001 — Articles sponsorisés (next-journal-numerique)
 * Build-time : NEXT_PUBLIC_SPONSORED_ARTICLES_ENABLED=true
 */

export const SPONSORED_ARTICLES_ENABLED =
  process.env.NEXT_PUBLIC_SPONSORED_ARTICLES_ENABLED === 'true';

/** Campagne en cours de diffusion — seul statut comptabilisé pour le tracking. */
export const SPONSORED_TRACKING_STATUSES = new Set(['active', 'boost_ended']);
