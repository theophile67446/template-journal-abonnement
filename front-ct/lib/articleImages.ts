/**
 * Images de couverture par défaut (maquette) lorsque Strapi n'a pas de média `cover`.
 * Les URLs CloudFront proviennent du projet cameroon-tribune.
 */

export const HERO_POLITIQUE_IMG =
  "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/hero-politique-3dmpbJ6hUFSJYkDX7V5qA5.webp";

export const HERO_ECONOMIE_IMG =
  "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/hero-economie-4nueLyZZJmfjdpjgdLiBzV.webp";

export const HERO_SOCIETE_IMG =
  "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/hero-societe-YcFm6ghBBRafnyG5YPqUmX.webp";

export const KIOSQUE_EPAPER_IMG =
  "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/kiosque-epaper-4bRRyzwxbSmgvnda4noJ85.webp";

const BY_RUBRIC: Record<string, string> = {
  politique: HERO_POLITIQUE_IMG,
  presidentiel: HERO_POLITIQUE_IMG,
  economie: HERO_ECONOMIE_IMG,
  societe: HERO_SOCIETE_IMG,
  regions: HERO_SOCIETE_IMG,
  international: HERO_POLITIQUE_IMG,
  sports: KIOSQUE_EPAPER_IMG,
  culture: HERO_SOCIETE_IMG,
};

/** Image de couverture de repli selon la rubrique (slug Strapi). */
export function articlePlaceholderForRubric(rubricSlug?: string | null): string {
  const key = (rubricSlug || "politique").toLowerCase();
  return BY_RUBRIC[key] ?? HERO_POLITIQUE_IMG;
}
