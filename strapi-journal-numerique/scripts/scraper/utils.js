/**
 * Utilitaires pour le scraper Cameroon Tribune
 */

const BASE_URL = 'https://cameroon-tribune.cm';
const DELAY_MS = 800; // Délai entre requêtes pour ne pas surcharger le serveur

/**
 * Fetch avec retry et User-Agent
 */
async function fetchWithRetry(url, retries = 3) {
  const fullUrl = url.startsWith('http') ? url : `${BASE_URL}${url}`;
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(fullUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'fr-FR,fr;q=0.9,en;q=0.8',
        },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (err) {
      if (i === retries - 1) throw err;
      await sleep(DELAY_MS * (i + 1));
    }
  }
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

/**
 * Normalise un slug Strapi
 */
function normalizeSlug(value) {
  if (!value || typeof value !== 'string') return '';
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9-_.~]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Extrait un groupe regex du HTML
 */
function extract(html, regex, groupIndex = 1) {
  const m = html.match(regex);
  return m ? m[groupIndex].trim() : null;
}

/**
 * Extrait tous les groupes regex du HTML
 */
function extractAll(html, regex, groupIndex = 1) {
  const results = [];
  let m;
  while ((m = regex.exec(html)) !== null) {
    results.push(m[groupIndex].trim());
  }
  return results;
}

/**
 * Parse une date du format "01 Jun 2026 08:13" en ISO
 */
function parseDate(dateStr) {
  if (!dateStr) return new Date().toISOString();
  try {
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) return d.toISOString();
  } catch (e) {}
  return new Date().toISOString();
}

/**
 * Map rubrique du site vers slug Strapi
 */
const RUBRIC_MAP = {
  'politique': 'politique',
  'economie': 'economie',
  'société': 'societe',
  'societe': 'societe',
  'culture': 'culture',
  'sports': 'sports',
  'international': 'international',
  'editorial': 'editorial',
  'régions': 'regions',
  'regions': 'regions',
  'presidential': 'presidentiel',
};

function mapRubric(siteRubric) {
  const key = normalizeSlug(siteRubric || '');
  return RUBRIC_MAP[key] || key || 'actualite';
}

module.exports = {
  BASE_URL,
  DELAY_MS,
  fetchWithRetry,
  sleep,
  normalizeSlug,
  extract,
  extractAll,
  parseDate,
  mapRubric,
};
