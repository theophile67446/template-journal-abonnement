export const SPONSORED_ARTICLES_ENABLED = true;

export const SPONSORED_ARTICLES_CLIENT_ENABLED = true;

export const SPONSORED_EXPORT_MAX_ROWS = parseInt(
  process.env.SPONSORED_EXPORT_MAX_ROWS ?? '10000',
  10
);
