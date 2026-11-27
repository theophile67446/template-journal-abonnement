/**
 * Générateur de fichiers de seed Strapi
 * Transforme les données extraites au format attendu par seed-ct.js
 */

const fs = require('fs');
const path = require('path');
const { normalizeSlug, BASE_URL } = require('./utils');

const OUTPUT_DIR = path.join(__dirname, '../data');
const UPLOADS_DIR = path.join(__dirname, '../data/uploads');

/**
 * Génère tous les fichiers de seed à partir des articles extraits
 */
async function generateSeeds(articles, options = {}) {
  console.log(`\n[generator] Génération des seeds pour ${articles.length} articles...`);

  // S'assure que les dossiers existent
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

  // ─── DÉDUP & FILTRE ───
  const bySlug = new Map();
  for (const a of articles) {
    if (!a.slug) continue;
    if (!bySlug.has(a.slug) || new Date(a.publishedDate) > new Date(bySlug.get(a.slug).publishedDate)) {
      bySlug.set(a.slug, a);
    }
  }
  const uniqueArticles = Array.from(bySlug.values());
  console.log(`  Articles uniques: ${uniqueArticles.length}`);

  // ─── AUTEURS ───
  const authorsMap = new Map();
  for (const a of uniqueArticles) {
    if (!a.author || a.author === 'Rédaction') continue;
    const slug = normalizeSlug(a.author);
    if (!authorsMap.has(slug)) {
      const cleanSlug = slug.replace(/[._~]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
      const initials = a.author.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 3);
      authorsMap.set(cleanSlug, {
        slug: cleanSlug,
        name: a.author,
        email: `${cleanSlug}@cameroon-tribune.cm`,
        bio: `Journaliste chez Cameroon Tribune.`,
        initials,
      });
    }
  }
  // Ajoute un auteur "Rédaction" par défaut
  authorsMap.set('redaction', {
    slug: 'redaction',
    name: 'La Rédaction',
    email: 'redaction@cameroon-tribune.cm',
    bio: 'La rédaction de Cameroon Tribune.',
    initials: 'CTR',
  });

  // ─── RUBRIQUES ───
  const rubricsMap = new Map();
  const rubricConfig = {
    politique: { title: 'Politique', desc: 'Actualité politique camerounaise et internationale.', color: '#1a56db' },
    economie: { title: 'Économie', desc: 'Économie, finances, entreprises et développement.', color: '#047857' },
    societe: { title: 'Société', desc: 'Faits divers, santé, éducation et vie sociale.', color: '#d97706' },
    sports: { title: 'Sports', desc: 'Football, athlétisme et sports camerounais.', color: '#dc2626' },
    culture: { title: 'Culture', desc: 'Arts, littérature, musique et patrimoine.', color: '#7c3aed' },
    international: { title: 'International', desc: 'Actualité internationale et diplomatique.', color: '#0891b2' },
    regions: { title: 'Régions', desc: 'Actualités des 10 régions du Cameroun.', color: '#ea580c' },
    presidentiel: { title: 'Présidentiel', desc: 'Actualité de la Présidence de la République.', color: '#be123c' },
    editorial: { title: 'Éditorial', desc: 'Éditoriaux et opinions.', color: '#4338ca' },
    actualite: { title: 'Actualité', desc: 'Actualités générales.', color: '#2563eb' },
  };

  for (const a of uniqueArticles) {
    const rubricSlug = a.rubric || 'actualite';
    if (!rubricsMap.has(rubricSlug)) {
      const config = rubricConfig[rubricSlug] || rubricConfig.actualite;
      rubricsMap.set(rubricSlug, {
        slug: rubricSlug,
        title: config.title,
        shortDescription: config.desc,
        longDescription: config.desc,
        primaryColor: config.color,
        secondaryColor: config.color,
        accentColor: config.color,
        heroStyle: 'institutional',
        isVisible: true,
        order: Array.from(rubricsMap.keys()).length + 1,
      });
    }
  }

  // ─── CATÉGORIES ───
  const categories = [
    { slug: 'actualite', name: 'Actualité', description: 'Actualités générales.' },
    { slug: 'dossier', name: 'Dossier', description: 'Dossiers thématiques.' },
    { slug: 'decryptage', name: 'Décryptage', description: 'Analyses et décryptages.' },
    { slug: 'opinion', name: 'Opinion', description: 'Opinions et tribunes.' },
    { slug: 'interview', name: 'Interview', description: 'Interviews exclusives.' },
    { slug: 'enquete', name: 'Enquête', description: 'Enquêtes de fond.' },
    { slug: 'communique', name: 'Communiqué', description: 'Communiqués officiels.' },
    { slug: 'tribune', name: 'Tribune', description: 'Tribunes libres.' },
  ];

  // ─── ARTICLES (format seed) ───
  const seedArticles = uniqueArticles.map(a => {
    const authorSlug = a.author && a.author !== 'Rédaction' ? normalizeSlug(a.author) : 'redaction';
    const categorySlug = 'actualite'; // Par défaut, à affiner si possible
    const rubricSlug = a.rubric || 'actualite';

    return {
      slug: a.slug,
      _rubricSlug: rubricSlug,
      _authorSlug: authorSlug,
      _categorySlug: categorySlug,
      title: a.title,
      subtitle: a.subtitle || '',
      description: a.description || a.subtitle || '',
      imageCaption: a.title,
      imageUrl: a.imageUrl || '',
      body: a.body,
      isPremium: a.isPremium,
      isSponsored: false,
      isBreaking: a.isBreaking,
      isFeatured: a.isFeatured,
      isArchived: false,
      readTime: a.readTime || 5,
      views: a.views || Math.floor(Math.random() * 5000) + 500,
      tags: a.tags || [],
      subRubric: a.rubricRaw || '',
      publishedDate: a.publishedDate,
      _coverFile: a.imageUrl ? a.imageUrl.split('/').pop() : null,
    };
  });

  // ─── ARTICLE IMAGES MAP ───
  const articleImages = {};
  for (const a of uniqueArticles) {
    if (a.imageUrl) {
      articleImages[a.slug] = a.imageUrl;
    }
  }

  // ─── GLOBAL ───
  const global = {
    siteName: 'Cameroon Tribune',
    siteUrl: 'https://cameroon-tribune.cm',
    siteDescription: 'Le journal national du Cameroun. Actualités, politique, économie, société, sports, culture.',
    publisherName: 'SOPECAM',
    publisherEmail: 'info@cameroon-tribune.cm',
    contactEmail: 'redaction@cameroon-tribune.cm',
    phone: '+237 222 23 40 11',
    address: 'Rue Onembele Nkou, BP 1215 Yaoundé, Cameroun',
    social: {
      facebook: 'https://facebook.com/cameroontribune',
      twitter: 'https://twitter.com/sopecam',
      youtube: 'https://youtube.com/cameroontribune',
    },
    seo: {
      title: 'Cameroon Tribune - Le journal national du Cameroun',
      description: 'Actualités, politique, économie, société, sports et culture au Cameroun.',
    },
  };

  // ─── ÉCRITURE DES FICHIERS ───

  // 1. articles.js
  writeJsModule(path.join(OUTPUT_DIR, 'articles.js'), seedArticles);
  console.log(`  ✓ articles.js (${seedArticles.length} articles)`);

  // 2. authors.js
  writeJsModule(path.join(OUTPUT_DIR, 'authors.js'), Array.from(authorsMap.values()));
  console.log(`  ✓ authors.js (${authorsMap.size} auteurs)`);

  // 3. rubrics.js
  writeJsModule(path.join(OUTPUT_DIR, 'rubrics.js'), Array.from(rubricsMap.values()));
  console.log(`  ✓ rubrics.js (${rubricsMap.size} rubriques)`);

  // 4. categories.js
  writeJsModule(path.join(OUTPUT_DIR, 'categories.js'), categories);
  console.log(`  ✓ categories.js (${categories.length} catégories)`);

  // 5. article-images.js — écrit manuellement pour préserver IMAGES et BY_SLUG
  const articleImagesJs = `'use strict';

/**
 * Images pour les seeds Cameroon Tribune.
 * Fusion : images réelles extraites du site + images de fallback Wikimedia Commons.
 */

function commons(fileName) {
  return \`https://commons.wikimedia.org/wiki/Special/FilePath/\${encodeURIComponent(fileName)}\`;
}

const IMAGES = {
  yaounde: commons('Vegetable Market Scene in Bafia - Cameroon.jpg'),
  yaoundeView: commons('Views of Yaounde Cameroon 02.jpg'),
  douala: commons('Vendeur de poulets Barbecue à Douala.jpg'),
  stadium: commons('Un joueur de football en joie après un but.jpg'),
  stadiumYaounde: commons('Jubilation des joueurs après un but.jpg'),
  bamileke: commons('Bamileke tribe.jpg'),
  ngondo: commons('Danse traditionnelle Malimba.jpg'),
  kapsiki: commons('The women during the year festival in Mogode. Kapsiki.jpg'),
  bayangi: commons('Bayangi from cameroon.jpg'),
  africanUnion: commons('African Union logo.png'),
  addisAbaba: commons('Addis Ababa, Ethiopia 2.jpg'),
};

const BY_SLUG = {
  'premium-vatican': IMAGES.yaoundeView,
  'prorogation-mandat': IMAGES.yaounde,
  'preparations-mc14': IMAGES.yaounde,
  'diplomatie-chef-etat-onu-representant': IMAGES.yaoundeView,
  'audience-sg-onu-palais': IMAGES.yaoundeView,
  'message-nation-perspectives-2026': IMAGES.yaoundeView,
  'president-lettres-creance-ambassadeurs': IMAGES.yaoundeView,
  'fete-nationale-discours-chef-etat': IMAGES.bamileke,
  'chef-etat-sommet-ua-addis-abeba': IMAGES.addisAbaba,
  'douala-pont-wouri-inauguration': IMAGES.douala,
  'yaounde-modernisation-reseau-routier': IMAGES.yaounde,
  'centre-smart-city-yaounde-projet': IMAGES.yaounde,
  'sud-tourisme-kribi': IMAGES.douala,
  'port-kribi-record-trafic': IMAGES.douala,
  'chine-cameroun-autoroute-yaoun-douala': IMAGES.douala,
  'guinness-super-league': IMAGES.stadium,
  'can-2025-liste-lions-preselectionnes': IMAGES.stadiumYaounde,
  'lions-u17-qualification-can-tanzanie': IMAGES.stadiumYaounde,
  'basketball-africa-league-final-four-yaounde': IMAGES.stadium,
  'athletisme-diamond-league-doha': IMAGES.stadiumYaounde,
  'president-decoration-athletes-jeux-africains': IMAGES.stadiumYaounde,
  'ouest-festival-bamileke': IMAGES.bamileke,
  'chefferies-bamileke-unesco': IMAGES.bamileke,
  'ngondo-festival-200e-edition': IMAGES.ngondo,
  'musique-festival-bikutsi-yaounde-2026': IMAGES.bayangi,
  'makossa-renaissance-genre': IMAGES.ngondo,
  'arts-visuels-biennale-douala-2026': IMAGES.bayangi,
  'biennale-arts-visuels-douala-2026': IMAGES.bayangi,
  'sommet-ua-2026-sahel': IMAGES.africanUnion,
  'cemac-sommet-integration-economique': IMAGES.africanUnion,
  'sahel-crise-humanitaire-2026': IMAGES.africanUnion,
  'onu-reforme-conseil-securite-debat': IMAGES.africanUnion,
  'cameroun-conseil-droits-homme-onu': IMAGES.africanUnion,
};

const RUBRIC_FALLBACKS = {
  politique: IMAGES.yaoundeView,
  presidentiel: IMAGES.yaoundeView,
  economie: IMAGES.douala,
  societe: IMAGES.yaounde,
  sports: IMAGES.stadium,
  culture: IMAGES.bamileke,
  international: IMAGES.africanUnion,
  regions: IMAGES.kapsiki,
  editorial: IMAGES.yaoundeView,
};

const REAL_IMAGES = ${JSON.stringify(articleImages, null, 2)};

function getArticleImageUrl(article) {
  if (REAL_IMAGES[article.slug]) return REAL_IMAGES[article.slug];
  if (BY_SLUG[article.slug]) return BY_SLUG[article.slug];
  const slug = article.slug || '';
  const title = (article.title || '').toLowerCase();
  if (slug.includes('douala') || slug.includes('kribi') || title.includes('port')) return IMAGES.douala;
  if (slug.includes('yaounde') || title.includes('yaoundé')) return IMAGES.yaounde;
  if (slug.includes('football') || slug.includes('lions') || slug.includes('basketball') || slug.includes('cyclisme') || slug.includes('boxe')) return IMAGES.stadiumYaounde;
  if (slug.includes('bamileke') || slug.includes('festival') || slug.includes('culture') || slug.includes('litterature')) return IMAGES.bamileke;
  if (slug.includes('nord') || slug.includes('adamaoua') || slug.includes('extreme-nord') || slug.includes('kapsiki')) return IMAGES.kapsiki;
  if (slug.includes('ua') || slug.includes('afrique') || slug.includes('sahel') || slug.includes('onu') || slug.includes('cemac')) return IMAGES.africanUnion;
  return RUBRIC_FALLBACKS[article._rubricSlug] || IMAGES.yaounde;
}

module.exports = {
  IMAGES,
  BY_SLUG,
  REAL_IMAGES,
  getArticleImageUrl,
};
`;
  fs.writeFileSync(path.join(OUTPUT_DIR, 'article-images.js'), articleImagesJs);
  console.log(`  ✓ article-images.js (${Object.keys(articleImages).length} images réelles + fallback Commons)`);

  // 6. global.js
  writeJsModule(path.join(OUTPUT_DIR, 'global.js'), global);
  console.log(`  ✓ global.js`);

  // 7. Sauvegarde JSON brute pour référence
  const jsonPath = path.join(__dirname, 'output/extracted-articles.json');
  fs.writeFileSync(jsonPath, JSON.stringify(uniqueArticles, null, 2));
  console.log(`  ✓ extracted-articles.json sauvegardé`);

  // 8. Rapport
  const report = {
    totalArticles: uniqueArticles.length,
    totalAuthors: authorsMap.size,
    totalRubrics: rubricsMap.size,
    totalImages: Object.keys(articleImages).length,
    rubrics: Array.from(rubricsMap.keys()),
    authors: Array.from(authorsMap.keys()),
    date: new Date().toISOString(),
  };
  fs.writeFileSync(path.join(__dirname, 'output/report.json'), JSON.stringify(report, null, 2));
  console.log(`  ✓ report.json sauvegardé`);

  console.log('\n[generator] Seeds générés avec succès !');
  return report;
}

/**
 * Écrit un fichier JS module (CommonJS)
 * @param {string} filePath
 * @param {any} data
 * @param {boolean} isObject - si true, exporte l'objet directement
 */
/**
 * Nettoie les entités HTML résiduelles dans une chaîne
 */
function cleanHtmlEntities(str) {
  if (typeof str !== 'string') return str;
  return str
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
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&ugrave;/g, 'ù')
    .replace(/&egrave;/g, 'è')
    .replace(/&euml;/g, 'ë')
    .replace(/&iuml;/g, 'ï')
    .replace(/&uuml;/g, 'ü')
    .replace(/&aelig;/g, 'æ')
    .replace(/&oelig;/g, 'œ')
    .replace(/&ntilde;/g, 'ñ')
    .replace(/&Ecirc;/g, 'Ê')
    .replace(/&Eacute;/g, 'É')
    .replace(/&Agrave;/g, 'À')
    .replace(/&Ugrave;/g, 'Ù')
    .replace(/&Ccedil;/g, 'Ç')
    .replace(/&Ocirc;/g, 'Ô')
    .replace(/&#\d+;/g, (m) => {
      try { return String.fromCharCode(parseInt(m.slice(2, -1), 10)); } catch (e) { return m; }
    })
    .replace(/&#x[0-9a-f]+;/gi, (m) => {
      try { return String.fromCharCode(parseInt(m.slice(3, -1), 16)); } catch (e) { return m; }
    });
}

/**
 * Nettoie une URL d'image (corrige le double slash)
 */
function cleanImageUrl(url) {
  if (!url) return '';
  return url.replace(/\/\/+/g, '/').replace('https:/', 'https://');
}

function writeJsModule(filePath, data, isObject = false) {
  const content = isObject
    ? `'use strict';\n\nmodule.exports = ${serialize(data)};\n`
    : `'use strict';\n\nmodule.exports = ${serialize(data)};\n`;
  fs.writeFileSync(filePath, content);
}

/**
 * Sérialise une valeur JS en string (safe pour fichiers .js)
 */
function serialize(value, indent = 0) {
  const pad = '  '.repeat(indent);
  if (value === null) return 'null';
  if (value === undefined) return 'undefined';
  if (typeof value === 'string') return JSON.stringify(value);
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]';
    const items = value.map(v => serialize(v, indent + 1)).join(',\n');
    return `[\n${items}\n${pad}]`;
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => `${pad}  ${JSON.stringify(k)}: ${serialize(v, indent + 1)}`)
      .join(',\n');
    return entries ? `{\n${entries}\n${pad}}` : '{}';
  }
  if (typeof value === 'function') {
    return value.toString();
  }
  return JSON.stringify(value);
}

module.exports = { generateSeeds, UPLOADS_DIR };
