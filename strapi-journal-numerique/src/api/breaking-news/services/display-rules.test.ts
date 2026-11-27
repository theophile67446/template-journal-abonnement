/**
 * Tests unitaires display-rules (PROMPT 3.4).
 * Exécution : npm run test:display-rules
 */
import assert from 'node:assert/strict';
import {
  allowedDisplayModes,
  sanitizeDisplayModes,
  priorityWeight,
  legacyLevelToPriority,
  priorityToLegacyLevel,
  type DisplayMode,
} from './display-rules';

function testAllowedDisplayModes() {
  const critical = allowedDisplayModes('critical');
  assert.ok(critical.includes('hero'), 'critique autorise hero');
  assert.ok(critical.includes('ticker'));
  assert.ok(critical.includes('mobile_push'));

  const normal = allowedDisplayModes('normal');
  assert.deepEqual(normal, ['ticker'], 'normale : ticker seulement');
  assert.ok(!normal.includes('hero'), 'normale n autorise pas hero');

  const elevated = allowedDisplayModes('elevated');
  assert.ok(elevated.includes('banner'));
  assert.ok(!elevated.includes('hero'), 'élevée n autorise pas hero');
}

function testSanitizeDisplayModes() {
  const input: DisplayMode[] = ['ticker', 'hero', 'banner', 'popup'];
  const normal = sanitizeDisplayModes('normal', input);
  assert.deepEqual(normal, ['ticker'], 'sanitize retire canaux interdits (normal)');

  const elevated = sanitizeDisplayModes('elevated', input);
  assert.deepEqual(elevated, ['ticker', 'banner', 'popup']);
  assert.ok(!elevated.includes('hero'));

  const critical = sanitizeDisplayModes('critical', input);
  assert.deepEqual(critical, input);

  const empty = sanitizeDisplayModes('normal', []);
  assert.deepEqual(empty, ['ticker'], 'fallback ticker si tout filtré');
}

function testPriorityWeight() {
  assert.ok(priorityWeight('critical') > priorityWeight('elevated'));
  assert.ok(priorityWeight('elevated') > priorityWeight('normal'));
}

function testLegacyMapping() {
  assert.equal(legacyLevelToPriority('urgent'), 'critical');
  assert.equal(legacyLevelToPriority('major'), 'elevated');
  assert.equal(legacyLevelToPriority('info'), 'normal');
  assert.equal(legacyLevelToPriority('minor'), 'normal');
  assert.equal(legacyLevelToPriority('unknown'), 'normal');

  assert.equal(priorityToLegacyLevel('critical'), 'urgent');
  assert.equal(priorityToLegacyLevel('elevated'), 'major');
  assert.equal(priorityToLegacyLevel('normal'), 'info');

  // bidirectionnel cohérent pour niveaux principaux
  assert.equal(priorityToLegacyLevel(legacyLevelToPriority('urgent')), 'urgent');
  assert.equal(priorityToLegacyLevel(legacyLevelToPriority('major')), 'major');
  assert.equal(priorityToLegacyLevel(legacyLevelToPriority('info')), 'info');
}

function run() {
  testAllowedDisplayModes();
  testSanitizeDisplayModes();
  testPriorityWeight();
  testLegacyMapping();
  console.log('[display-rules.test] all tests passed');
}

run();
