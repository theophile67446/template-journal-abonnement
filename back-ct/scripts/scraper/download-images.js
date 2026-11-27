#!/usr/bin/env node
/**
 * Télécharge les images des articles depuis le site Cameroon Tribune
 */

const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

const CACHE = path.join(__dirname, 'output/articles-raw.json');
const UPLOADS_DIR = path.join(__dirname, '../data/uploads');

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? https : http;
    const file = fs.createWriteStream(dest);
    const request = client.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (response) => {
      if (response.statusCode === 301 || response.statusCode === 302) {
        // Redirection
        file.close();
        fs.unlinkSync(dest);
        downloadFile(response.headers.location, dest).then(resolve).catch(reject);
        return;
      }
      if (response.statusCode !== 200) {
        file.close();
        fs.unlinkSync(dest);
        reject(new Error(`HTTP ${response.statusCode}`));
        return;
      }
      response.pipe(file);
      file.on('finish', () => {
        file.close();
        resolve(dest);
      });
    });
    request.on('error', (err) => {
      file.close();
      if (fs.existsSync(dest)) fs.unlinkSync(dest);
      reject(err);
    });
    request.setTimeout(15000, () => {
      request.destroy();
      reject(new Error('Timeout'));
    });
  });
}

async function main() {
  if (!fs.existsSync(CACHE)) {
    console.error('[download-images] Cache non trouvé:', CACHE);
    process.exit(1);
  }

  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  const articles = JSON.parse(fs.readFileSync(CACHE, 'utf8'));
  console.log(`[download-images] ${articles.length} articles à traiter`);

  const imageUrls = new Map(); // url -> filename

  for (const a of articles) {
    if (!a.imageUrl) continue;
    // Nettoie l'URL (double slash)
    let url = a.imageUrl.replace(/\/\/+/g, '/').replace('https:/', 'https://');
    const filename = url.split('/').pop() || `img-${a.slug}.jpg`;
    if (!imageUrls.has(url)) {
      imageUrls.set(url, filename);
    }
  }

  console.log(`[download-images] ${imageUrls.size} images uniques à télécharger`);

  let success = 0;
  let errors = 0;
  let skipped = 0;

  const entries = Array.from(imageUrls.entries());
  for (let i = 0; i < entries.length; i++) {
    const [url, filename] = entries[i];
    const dest = path.join(UPLOADS_DIR, filename);
    const progress = `[${i + 1}/${entries.length}]`;

    if (fs.existsSync(dest)) {
      skipped++;
      if ((i + 1) % 10 === 0) console.log(`  ${progress} ${success} OK | ${errors} err | ${skipped} skip`);
      continue;
    }

    try {
      await downloadFile(url, dest);
      success++;
      if (success % 10 === 0) {
        console.log(`  ${progress} ${success} téléchargées | ${errors} erreurs`);
      }
    } catch (err) {
      console.error(`  ${progress} ✗ ${filename}: ${err.message}`);
      errors++;
    }

    await sleep(300);
  }

  console.log(`\n[download-images] Terminé: ${success} succès, ${errors} erreurs, ${skipped} déjà présentes`);
}

main().catch(err => {
  console.error('[download-images] FATAL:', err);
  process.exit(1);
});
