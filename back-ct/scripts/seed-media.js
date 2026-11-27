'use strict';

/**
 * Upload des images locales (data/uploads) vers Strapi et helpers pour lier cover / avatar.
 */

const path = require('path');
const fs = require('fs');
const mime = require('mime-types');

const UPLOADS_DIR = path.join(__dirname, '..', 'data', 'uploads');

/** Fichiers utilisables comme visuels seed (hors favicon). */
const SEED_IMAGE_FILES = [
  'beautiful-picture.jpg',
  'coffee-art.jpg',
  'coffee-beans.jpg',
  'coffee-shadow.jpg',
  'a-bug-is-becoming-a-meme-on-the-internet.jpg',
  'daviddoe@strapi.io.jpg',
  'sarahbaker@strapi.io.jpg',
  'default-image.png',
  'the-internet-s-own-boy.jpg',
  'this-shrimp-is-awesome.jpg',
  'we-love-pizza.jpg',
  'what-s-inside-a-black-hole.jpg',
];

/** Pool d'images par rubrique (rotation si plusieurs articles). */
const RUBRIC_IMAGES = {
  politique: ['beautiful-picture.jpg', 'coffee-shadow.jpg', 'a-bug-is-becoming-a-meme-on-the-internet.jpg'],
  presidentiel: ['beautiful-picture.jpg', 'coffee-art.jpg'],
  economie: ['coffee-beans.jpg', 'default-image.png', 'we-love-pizza.jpg'],
  societe: ['coffee-art.jpg', 'the-internet-s-own-boy.jpg'],
  regions: ['coffee-shadow.jpg', 'beautiful-picture.jpg'],
  international: ['what-s-inside-a-black-hole.jpg', 'beautiful-picture.jpg'],
  sports: ['this-shrimp-is-awesome.jpg', 'we-love-pizza.jpg'],
  culture: ['coffee-art.jpg', 'the-internet-s-own-boy.jpg'],
};

const PERSONALITY_AVATAR = {
  'paul-biya': 'sarahbaker@strapi.io.jpg',
  'ferdinand-ngoh-ngoh': 'daviddoe@strapi.io.jpg',
  'joseph-dion-ngute': 'beautiful-picture.jpg',
  'louis-paul-motaze': 'coffee-beans.jpg',
  'alamine-ousmane-mey': 'default-image.png',
  'samuel-eto-o': 'this-shrimp-is-awesome.jpg',
  'achille-mbembe': 'the-internet-s-own-boy.jpg',
  'francoise-mbango': 'we-love-pizza.jpg',
};

function log(msg) {
  console.log(`[seed-media] ${msg}`);
}

function getUploadService(strapi) {
  if (typeof strapi.plugin === 'function') {
    return strapi.plugin('upload').service('upload');
  }
  return strapi.plugins.upload.services.upload;
}

/** ID à passer au Document Service pour un champ media (Strapi 5 = id numérique upload). */
function mediaRelationId(file) {
  if (!file) return null;
  return file.id ?? null;
}

async function findExistingUpload(strapi, fileName) {
  try {
    return await strapi.db.query('plugin::upload.file').findOne({
      where: { name: fileName },
    });
  } catch {
    return null;
  }
}

async function ensureUploaded(strapi, fileName, cache) {
  if (cache.has(fileName)) return cache.get(fileName);

  const diskPath = path.join(UPLOADS_DIR, fileName);
  if (!fs.existsSync(diskPath)) {
    log(`WARN: fichier absent — ${fileName}`);
    return null;
  }

  let file = await findExistingUpload(strapi, fileName);
  if (!file) {
    const stat = fs.statSync(diskPath);
    const mimetype = mime.lookup(diskPath) || 'application/octet-stream';
    const uploadService = getUploadService(strapi);
    const result = await uploadService.upload({
      data: {
        fileInfo: {
          name: fileName,
          alternativeText: `Cameroon Tribune — ${fileName}`,
          caption: fileName,
        },
      },
      files: {
        filepath: diskPath,
        originalFilename: fileName,
        mimetype,
        type: mimetype,
        size: stat.size,
      },
    });
    file = Array.isArray(result) ? result[0] : result;
    log(`Uploaded ${fileName}`);
  }

  cache.set(fileName, file);
  return file;
}

/**
 * Prépare le cache média. Retourne des helpers pour lier cover / avatar aux entrées.
 * @param {import('@strapi/strapi').Core.Strapi} strapi
 */
async function initSeedMedia(strapi) {
  log(`Chargement des images depuis ${UPLOADS_DIR}`);
  const cache = new Map();
  let ready = 0;

  for (const fileName of SEED_IMAGE_FILES) {
    const file = await ensureUploaded(strapi, fileName, cache);
    if (file) ready += 1;
  }

  log(`${ready}/${SEED_IMAGE_FILES.length} fichier(s) prêt(s)`);

  function ref(fileName) {
    return mediaRelationId(cache.get(fileName));
  }

  function pickCoverForArticle(article, index) {
    if (article._coverFile) return ref(article._coverFile);
    const pool = RUBRIC_IMAGES[article._rubricSlug] || SEED_IMAGE_FILES;
    const fileName = pool[index % pool.length];
    return ref(fileName);
  }

  function pickAvatarForSlug(slug, index) {
    const fileName =
      PERSONALITY_AVATAR[slug] || SEED_IMAGE_FILES[index % SEED_IMAGE_FILES.length];
    return ref(fileName);
  }

  function pickByIndex(index) {
    const fileName = SEED_IMAGE_FILES[index % SEED_IMAGE_FILES.length];
    return ref(fileName);
  }

  return {
    ref,
    pickCoverForArticle,
    pickAvatarForSlug,
    pickByIndex,
  };
}

module.exports = {
  UPLOADS_DIR,
  SEED_IMAGE_FILES,
  initSeedMedia,
  mediaRelationId,
};
