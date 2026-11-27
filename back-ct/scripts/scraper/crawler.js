/**
 * Crawler : découvre les URLs d'articles depuis le site
 */

const { fetchWithRetry, sleep, BASE_URL } = require('./utils');

// Mapping des catégories du site
const CATEGORIES = [
  { id: 4, slug: 'presidential', name: 'Presidential' },
  { id: 1, slug: 'politique', name: 'Politique' },
  { id: 2, slug: 'economie', name: 'Economie' },
  { id: 5, slug: 'societe', name: 'Société' },
  { id: 6, slug: 'culture', name: 'Culture' },
  { id: 8, slug: 'sports', name: 'Sports' },
  { id: 3, slug: 'international', name: 'International' },
  { id: 11, slug: 'editorial', name: 'Editorial' },
  { id: 7, slug: 'regions', name: 'Régions' },
];

/**
 * Extrait les URLs d'articles depuis une page de catégorie
 */
function extractArticleUrls(html) {
  const urls = new Set();
  const regex = /href="(\/article[^"]*)"/g;
  let m;
  while ((m = regex.exec(html)) !== null) {
    let url = m[1];
    // Normalise les URLs
    if (url.startsWith('/article.html/') || url.startsWith('/articles/')) {
      urls.add(url);
    }
  }
  return Array.from(urls);
}

/**
 * Crawl une catégorie pour découvrir les URLs d'articles
 * @param {Object} category - { id, slug, name }
 * @param {number} maxPages - Nombre max de pages à crawler (par catégorie)
 */
async function crawlCategory(category, maxPages = 5) {
  const allUrls = new Set();
  console.log(`[crawler] Catégorie "${category.name}" (max ${maxPages} pages)...`);

  for (let page = 1; page <= maxPages; page++) {
    let url;
    if (page === 1) {
      url = `/category2.html/${category.id}/fr.html/${category.slug}`;
    } else {
      url = `/category2.html/${category.id}/${page}/fr.html/liste-des-articles`;
    }

    try {
      const html = await fetchWithRetry(url);
      const urls = extractArticleUrls(html);
      urls.forEach(u => allUrls.add(u));
      console.log(`  Page ${page}: ${urls.length} articles trouvés (total: ${allUrls.size})`);

      // Arrête si on a plus d'articles sur la dernière page (fin atteinte)
      if (urls.length === 0) {
        console.log(`  Fin de la catégorie atteinte à la page ${page}`);
        break;
      }

      await sleep(500);
    } catch (err) {
      console.error(`  ERREUR page ${page}: ${err.message}`);
      break;
    }
  }

  return Array.from(allUrls);
}

/**
 * Crawl la homepage pour trouver des articles en plus
 */
async function crawlHomepage() {
  console.log('[crawler] Homepage...');
  const html = await fetchWithRetry('/');
  const urls = extractArticleUrls(html);
  console.log(`  Homepage: ${urls.length} articles trouvés`);
  return urls;
}

/**
 * Crawl complet : toutes les catégories + homepage
 */
async function crawlAll(maxPagesPerCategory = 5) {
  const allUrls = new Set();

  // Homepage
  const homeUrls = await crawlHomepage();
  homeUrls.forEach(u => allUrls.add(u));

  // Catégories
  for (const cat of CATEGORIES) {
    const catUrls = await crawlCategory(cat, maxPagesPerCategory);
    catUrls.forEach(u => allUrls.add(u));
    await sleep(1000);
  }

  console.log(`\n[crawler] TOTAL URLs uniques découvertes: ${allUrls.size}`);
  return Array.from(allUrls);
}

module.exports = { crawlAll, crawlCategory, crawlHomepage, CATEGORIES };
