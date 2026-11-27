#!/usr/bin/env node
/**
 * Scraper principal Cameroon Tribune
 * Usage: node scripts/scraper/index.js [--limit=N]
 */

const fs = require('fs');
const path = require('path');
const { crawlAll } = require('./crawler');
const { extractArticle } = require('./extractor');
const { generateSeeds } = require('./generator');
const { fetchWithRetry, sleep, BASE_URL } = require('./utils');

const OUTPUT_DIR = path.join(__dirname, 'output');

async function main() {
  const args = process.argv.slice(2);
  const limitArg = args.find(a => a.startsWith('--limit='));
  const maxPages = limitArg ? parseInt(limitArg.split('=')[1], 10) : 5;
  const resumeArg = args.includes('--resume');

  console.log('═══════════════════════════════════════════════════════════════');
  console.log('  SCRAPER CAMEROON TRIBUNE - Extraction vers seeds Strapi');
  console.log('═══════════════════════════════════════════════════════════════');
  console.log(`  Limite: ${maxPages} pages par catégorie`);
  console.log(`  Resume: ${resumeArg ? 'OUI' : 'NON'}`);
  console.log('');

  // ─── PHASE 1: CRAWL ───
  let articleUrls = [];
  const urlsCache = path.join(OUTPUT_DIR, 'article-urls.json');

  if (resumeArg && fs.existsSync(urlsCache)) {
    console.log('[main] Reprise depuis le cache URLs...');
    articleUrls = JSON.parse(fs.readFileSync(urlsCache, 'utf8'));
  } else {
    articleUrls = await crawlAll(maxPages);
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    fs.writeFileSync(urlsCache, JSON.stringify(articleUrls, null, 2));
  }

  console.log(`\n[main] ${articleUrls.length} URLs à extraire\n`);

  // ─── PHASE 2: EXTRACTION ───
  const articlesCache = path.join(OUTPUT_DIR, 'articles-raw.json');
  let articles = [];

  if (resumeArg && fs.existsSync(articlesCache)) {
    console.log('[main] Reprise depuis le cache articles...');
    articles = JSON.parse(fs.readFileSync(articlesCache, 'utf8'));
    console.log(`  ${articles.length} articles déjà extraits`);
  }

  const alreadyProcessed = new Set(articles.map(a => a.url));
  const remainingUrls = articleUrls.filter(u => !alreadyProcessed.has(u));

  console.log(`[main] ${remainingUrls.length} articles restants à extraire`);

  let success = 0;
  let errors = 0;

  for (let i = 0; i < remainingUrls.length; i++) {
    const url = remainingUrls[i];
    const progress = `[${i + 1}/${remainingUrls.length}]`;

    try {
      const html = await fetchWithRetry(url);
      const article = extractArticle(html, url);

      if (!article.title || article.title === 'Sans titre') {
        console.log(`  ${progress} ⚠️ Titre manquant: ${url}`);
        errors++;
        continue;
      }

      articles.push(article);
      success++;

      // Sauvegarde intermédiaire toutes les 10 articles
      if (success % 10 === 0) {
        fs.writeFileSync(articlesCache, JSON.stringify(articles, null, 2));
      }

      if (success % 20 === 0) {
        console.log(`  ${progress} ✓ ${success} extraits | ${errors} erreurs`);
      }

      await sleep(600);
    } catch (err) {
      console.error(`  ${progress} ✗ Erreur ${url}: ${err.message}`);
      errors++;
      await sleep(1000);
    }
  }

  // Sauvegarde finale
  fs.writeFileSync(articlesCache, JSON.stringify(articles, null, 2));

  console.log(`\n[main] Extraction terminée: ${success} succès, ${errors} erreurs`);
  console.log(`[main] ${articles.length} articles au total\n`);

  if (articles.length === 0) {
    console.error('[main] AUCUN ARTICLE EXTRAIT. Arrêt.');
    process.exit(1);
  }

  // ─── PHASE 3: GÉNÉRATION DES SEEDS ───
  const report = await generateSeeds(articles);

  // ─── RÉSUMÉ ───
  console.log('\n═══════════════════════════════════════════════════════════════');
  console.log('  RÉSUMÉ');
  console.log('═══════════════════════════════════════════════════════════════');
  console.log(`  Articles extraits:     ${report.totalArticles}`);
  console.log(`  Auteurs identifiés:    ${report.totalAuthors}`);
  console.log(`  Rubriques:             ${report.totalRubrics}`);
  console.log(`  Images:                ${report.totalImages}`);
  console.log(`  Fichiers générés dans: ${path.relative(process.cwd(), path.join(__dirname, '../data'))}`);
  console.log('═══════════════════════════════════════════════════════════════');

  // ─── ALERTE PAYWALL ───
  console.log('\n⚠️  ATTENTION: Le site cameroon-tribune.cm a un PAYWALL.');
  console.log('    Seuls les teasers (débuts d\'articles) ont été extraits.');
  console.log('    Le body complet nécessite un accès abonné.\n');
}

main().catch(err => {
  console.error('[main] FATAL:', err);
  process.exit(1);
});
