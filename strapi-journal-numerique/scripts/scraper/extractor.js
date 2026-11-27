/**
 * Extraction des données d'un article depuis son HTML brut
 * Approche IA structurée : regex ciblés basés sur l'analyse DOM
 */

const { extract, extractAll, parseDate, normalizeSlug, mapRubric } = require('./utils');

/**
 * Extrait toutes les métadonnées d'un article depuis son HTML
 */
function extractArticle(html, url) {
  // ─── TITRE ───
  const title = extract(html, /<h1>([^<]+)<\/h1>/i) ||
                extract(html, /<meta\s+property="og:title"\s+content="([^"]+)"/i) ||
                extract(html, /<title>([^<]+)<\/title>/i) ||
                'Sans titre';

  // ─── RUBRIQUE ───
  const rubrique = extract(html, /<span class="title-cat"><strong>([^<]+)<\/strong><\/span>/i) ||
                   extract(html, /<span class="title-cat">([^<]+)<\/span>/i) ||
                   '';

  // ─── AUTEUR ───
  const authorMatch = html.match(/<ul class="authar-info">[\s\S]*?<li>\s*<a[^>]*>\s*Par\s+([^<]+)<\/a>/i);
  const author = authorMatch ? authorMatch[1].trim() : 'Rédaction';

  // ─── DATE ───
  const dateMatch = html.match(/<ul class="authar-info">[\s\S]*?<li>\s+(\d{1,2}\s+[A-Za-z]{3}\s+\d{4}\s+\d{2}:\d{2})/i);
  const publishedDate = dateMatch ? parseDate(dateMatch[1]) : new Date().toISOString();

  // ─── IMAGE PRINCIPALE ───
  const imageUrl = extract(html, /<figure class="social-icon">[\s\S]*?<img src="([^"]+)"/i) ||
                   extract(html, /<img src="(https:\/\/www\.cameroon-tribune\.cm\/\/administrateur\/photo\/[^"]+)"/i) ||
                   extract(html, /<meta\s+property="og:image"\s+content="(https?:\/\/[^"]+)"/i) ||
                   null;

  // ─── SOUS-TITRE / ACCROCHE ───
  const subtitle = extract(html, /<p style="font-weight:bold">([\s\S]*?)<\/p>/i) ||
                   extract(html, /<meta\s+property="og:description"\s+content="([^"]+)"/i) ||
                   '';

  // ─── BODY (TEASER SEULEMENT - PAYWALL) ───
  // Le site a un paywall : seul le début est visible
  const bodyMatch = html.match(/<div class="testID" style="text-align:justify">([\s\S]*?)<\/div>/i);
  let body = '';
  if (bodyMatch) {
    // Nettoie les tags HTML basiques pour garder <p>
    body = bodyMatch[1]
      .replace(/\r\n/g, '\n')
      .replace(/&rsquo;/g, "'")
      .replace(/&lsquo;/g, "'")
      .replace(/&rdquo;/g, '"')
      .replace(/&ldquo;/g, '"')
      .replace(/&nbsp;/g, ' ')
      .replace(/&eacute;/g, 'é')
      .replace(/&egrave;/g, 'è')
      .replace(/&agrave;/g, 'à')
      .replace(/&ucirc;/g, 'û')
      .replace(/&icirc;/g, 'î')
      .replace(/&ocirc;/g, 'ô')
      .replace(/&acirc;/g, 'â')
      .replace(/&ccedil;/g, 'ç')
      .replace(/&hellip;/g, '…')
      .replace(/&laquo;/g, '«')
      .replace(/&raquo;/g, '»')
      .replace(/&ndash;/g, '–')
      .replace(/&mdash;/g, '—')
      .replace(/&amp;/g, '&')
      .trim();
  }

  // ─── SLUG ───
  const slug = extract(url, /\/([^\/]+)$/) || normalizeSlug(title);

  // ─── ID DEPUIS URL ───
  const idMatch = url.match(/\/(?:article|articles)\.(?:html\/)?(\d+)/);
  const articleId = idMatch ? idMatch[1] : null;

  // ─── FORMAT ANCIEN vs NOUVEAU ───
  const isOldFormat = url.includes('/article.html/');

  return {
    slug: normalizeSlug(slug),
    title: title.replace(/&rsquo;/g, "'").replace(/&lsquo;/g, "'").replace(/&nbsp;/g, ' ').trim(),
    subtitle: subtitle.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
    description: subtitle.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
    body: body,
    author,
    rubric: mapRubric(rubrique),
    rubricRaw: rubrique,
    imageUrl,
    publishedDate,
    url,
    articleId,
    isOldFormat,
    isPremium: html.includes('article__blur') || html.includes('Cet article complet est réservé aux abonnés'),
    isBreaking: false,
    isFeatured: false,
    readTime: Math.max(1, Math.ceil((body.length + subtitle.length) / 2000)),
    views: 0,
    tags: [],
  };
}

module.exports = { extractArticle };
