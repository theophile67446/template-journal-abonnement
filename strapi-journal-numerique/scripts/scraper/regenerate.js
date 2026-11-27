#!/usr/bin/env node
/**
 * Régénère les seeds à partir du cache existant (pas de re-scraping)
 */

const fs = require('fs');
const path = require('path');
const { generateSeeds } = require('./generator');

const CACHE = path.join(__dirname, 'output/articles-raw.json');

async function main() {
  if (!fs.existsSync(CACHE)) {
    console.error('[regenerate] Cache non trouvé:', CACHE);
    process.exit(1);
  }

  console.log('[regenerate] Chargement du cache...');
  const articles = JSON.parse(fs.readFileSync(CACHE, 'utf8'));
  console.log(`[regenerate] ${articles.length} articles dans le cache`);

  const report = await generateSeeds(articles);

  console.log('\n[regenerate] Seeds régénérés avec succès !');
  console.log(`  Articles: ${report.totalArticles}`);
  console.log(`  Auteurs: ${report.totalAuthors}`);
  console.log(`  Rubriques: ${report.totalRubrics}`);
}

main().catch(err => {
  console.error('[regenerate] FATAL:', err);
  process.exit(1);
});
