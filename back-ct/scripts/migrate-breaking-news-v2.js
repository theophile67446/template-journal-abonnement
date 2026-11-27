/**
 * Migration breaking-news legacy → v2 (CT-DOC-BREAKING-001, PROMPT 3.2)
 *
 * Copie et synchronise les champs v2 sans supprimer les champs legacy (ticker).
 *
 * Usage:
 *   node scripts/migrate-breaking-news-v2.js --dry-run   # liste les changements
 *   node scripts/migrate-breaking-news-v2.js             # applique la migration
 *
 * Idempotent : relançable ; ne met à jour que les entrées dont les champs v2 diffèrent.
 */

'use strict';

const UID = 'api::breaking-news.breaking-news';

/** CDC §8.1 */
const LEGACY_TO_PRIORITY = {
  urgent: 'critical',
  major: 'elevated',
  info: 'normal',
  minor: 'normal',
};

const PRIORITY_TO_LEGACY = {
  critical: 'urgent',
  elevated: 'major',
  normal: 'info',
};

const DRY_RUN = process.argv.includes('--dry-run');

const log = (msg) => console.log(`[migrate-breaking-news-v2] ${msg}`);

function normalizeDisplayModes(value) {
  if (Array.isArray(value) && value.length > 0) {
    return value.filter((m) => typeof m === 'string');
  }
  return ['ticker'];
}

function toIso(value) {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function jsonEqual(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function strEqual(a, b) {
  const left = a == null ? '' : String(a).trim();
  const right = b == null ? '' : String(b).trim();
  return left === right;
}

/**
 * Calcule l'état cible v2 + legacy synced pour une entrée existante.
 */
function buildTargetState(entry, nowIso) {
  const text = String(entry.text || entry.title || '').trim();
  const link = String(entry.link || entry.externalUrl || '').trim();
  const level = entry.level || PRIORITY_TO_LEGACY[entry.priority] || 'info';
  const isActive = entry.isActive !== false;
  const order = typeof entry.order === 'number' ? entry.order : 0;

  const priority = entry.priority || LEGACY_TO_PRIORITY[level] || 'normal';
  const syncedLevel = PRIORITY_TO_LEGACY[priority] || level;

  let status = entry.status;
  if (!status) {
    status = isActive ? 'active' : 'disabled';
  }

  let startAt = toIso(entry.startAt) || toIso(entry.publishedDate);
  if (isActive && !startAt) {
    startAt = nowIso;
  }

  const displayModes = normalizeDisplayModes(entry.displayModes);
  const sortOrder = typeof entry.sortOrder === 'number' ? entry.sortOrder : order;

  return {
    text,
    title: String(entry.title || text).trim(),
    link: link || null,
    externalUrl: String(entry.externalUrl || link).trim() || null,
    level: syncedLevel,
    priority,
    isActive,
    status,
    order,
    sortOrder,
    displayModes,
    publishedDate: startAt,
    startAt,
  };
}

function diffTarget(current, target) {
  const patch = {};

  for (const [key, nextVal] of Object.entries(target)) {
    const curVal = current[key];

    if (key === 'displayModes') {
      if (!jsonEqual(normalizeDisplayModes(curVal), nextVal)) {
        patch[key] = nextVal;
      }
      continue;
    }

    if (key === 'startAt' || key === 'publishedDate') {
      if (toIso(curVal) !== toIso(nextVal)) {
        patch[key] = nextVal;
      }
      continue;
    }

    if (!strEqual(curVal, nextVal)) {
      patch[key] = nextVal;
    }
  }

  return patch;
}

function formatPatch(patch) {
  return Object.entries(patch)
    .map(([k, v]) => `  ${k}: ${JSON.stringify(v)}`)
    .join('\n');
}

async function migrateAll() {
  const nowIso = new Date().toISOString();
  let scanned = 0;
  let updated = 0;
  let skipped = 0;

  const entries = await strapi.db.query(UID).findMany({
    orderBy: { id: 'asc' },
  });

  log(`${DRY_RUN ? '[DRY-RUN] ' : ''}${entries.length} entrée(s) à analyser`);

  for (const entry of entries) {
    scanned += 1;
    const target = buildTargetState(entry, nowIso);
    const patch = diffTarget(entry, target);

    if (Object.keys(patch).length === 0) {
      skipped += 1;
      continue;
    }

    const label = entry.documentId || entry.id;
    const preview = (entry.text || entry.title || '').slice(0, 60);

    log(`→ ${label} "${preview}"`);
    log(formatPatch(patch));

    if (!DRY_RUN) {
      await strapi.documents(UID).update({
        documentId: entry.documentId,
        data: patch,
      });
      updated += 1;
      log(`  ✓ mis à jour`);
    } else {
      updated += 1;
    }
  }

  log('---');
  log(`Scannées: ${scanned} | ${DRY_RUN ? 'À migrer' : 'Migrées'}: ${updated} | Déjà OK: ${skipped}`);
}

async function main() {
  const { createStrapi, compileStrapi } = require('@strapi/strapi');
  const appContext = await compileStrapi();
  const app = await createStrapi(appContext).load();
  app.log.level = 'error';

  global.strapi = app;

  try {
    await migrateAll();
  } catch (error) {
    console.error('[migrate-breaking-news-v2] FAILED:', error);
    await app.destroy();
    process.exit(1);
  }

  await app.destroy();
  process.exit(0);
}

main();
