/** UIDs Content Manager — module articles sponsorisés */
export const SPONSORED_CM = {
  campaign: "api::sponsored-campaign.sponsored-campaign",
  reboost: "api::sponsored-reboost.sponsored-reboost",
  lifecycleLog: "api::sponsored-lifecycle-log.sponsored-lifecycle-log",
  adPackage: "api::ad-package.ad-package",
  article: "api::article.article",
  advertiser: "api::advertiser.advertiser",
} as const;

export function cmCollectionUrl(uid: string, query?: string): string {
  const q = query?.replace(/^\?/, "");
  return `/api/strapi/collection-types/${uid}${q ? `?${q}` : ""}`;
}

/** Slugs REST publics — ne jamais envoyer le JWT admin (provoke 401). */
export const PUBLIC_REST_SLUGS = new Set(["articles", "ad-packages"]);
